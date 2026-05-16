const express = require('express');
const {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} = require('@simplewebauthn/server');
const db = require('../config/database');
const { auth } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Helper to get dynamic RP ID and Origin (for ngrok support)
const getWebAuthnConfig = (req) => {
  const host = req.get('host');
  const origin = `${req.protocol}://${host}`;
  const rpID = host.split(':')[0]; // Remove port if present
  return { rpID, origin, rpName: 'Smart Attendance Guard' };
};

// --- REGISTRATION ---

// GET /api/webauthn/register-options
router.get('/register-options', auth, async (req, res) => {
  try {
    const user = req.user;
    const { rpID } = getWebAuthnConfig(req);

    const userCredentials = db.prepare('SELECT credential_id FROM webauthn_credentials WHERE user_id = ?').all(user.id);

    const options = await generateRegistrationOptions({
      rpName: 'Smart Attendance Guard',
      rpID,
      userID: user.id,
      userName: user.username,
      userDisplayName: user.name,
      attestationType: 'none',
      excludeCredentials: userCredentials.map((cred) => ({
        id: cred.credential_id,
        type: 'public-key',
      })),
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'preferred',
        authenticatorAttachment: 'platform', // Enforce FaceID/TouchID
      },
    });

    // Store challenge in session (using cookie-parser/express-session or simple memory for demo)
    // For this simple demo, we'll send it to the client and expect it back, 
    // but in production, this MUST be stored server-side.
    // We'll use a temporary table or just the users table for the challenge.
    db.prepare('UPDATE users SET current_challenge = ? WHERE id = ?').run(options.challenge, user.id);

    res.json(options);
  } catch (error) {
    console.error('WebAuthn register options error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/webauthn/register-verify
router.post('/register-verify', auth, async (req, res) => {
  try {
    const { body } = req;
    const user = req.user;
    const { rpID, origin } = getWebAuthnConfig(req);

    const dbUser = db.prepare('SELECT current_challenge FROM users WHERE id = ?').get(user.id);

    const verification = await verifyRegistrationResponse({
      response: body,
      expectedChallenge: dbUser.current_challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
    });

    if (verification.verified) {
      const { registrationInfo } = verification;
      const { credentialPublicKey, credentialID, counter } = registrationInfo;

      db.prepare(`
        INSERT INTO webauthn_credentials (id, user_id, credential_id, public_key, counter, transports)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        uuidv4(),
        user.id,
        Buffer.from(credentialID).toString('base64'),
        Buffer.from(credentialPublicKey),
        counter,
        JSON.stringify(body.response.transports || [])
      );

      db.prepare('UPDATE users SET current_challenge = NULL WHERE id = ?').run(user.id);
      res.json({ verified: true });
    } else {
      res.status(400).json({ verified: false, message: 'Verification failed' });
    }
  } catch (error) {
    console.error('WebAuthn register verify error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// --- AUTHENTICATION ---

// GET /api/webauthn/auth-options
router.get('/auth-options', async (req, res) => {
  try {
    const { username } = req.query;
    const { rpID } = getWebAuthnConfig(req);

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const userCredentials = db.prepare('SELECT credential_id FROM webauthn_credentials WHERE user_id = ?').all(user.id);

    const options = await generateAuthenticationOptions({
      rpID,
      allowCredentials: userCredentials.map((cred) => ({
        id: cred.credential_id,
        type: 'public-key',
        transports: JSON.parse(cred.transports),
      })),
      userVerification: 'preferred',
    });

    db.prepare('UPDATE users SET current_challenge = ? WHERE id = ?').run(options.challenge, user.id);

    res.json(options);
  } catch (error) {
    console.error('WebAuthn auth options error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/webauthn/auth-verify
router.post('/auth-verify', async (req, res) => {
  try {
    const { body, username } = req.body;
    const { rpID, origin } = getWebAuthnConfig(req);

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    const credential = db.prepare('SELECT * FROM webauthn_credentials WHERE credential_id = ?').get(body.id);

    if (!user || !credential) return res.status(400).json({ verified: false, message: 'User or credential not found' });

    const verification = await verifyAuthenticationResponse({
      response: body,
      expectedChallenge: user.current_challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      authenticator: {
        credentialID: Buffer.from(credential.credential_id, 'base64'),
        credentialPublicKey: credential.public_key,
        counter: credential.counter,
      },
    });

    if (verification.verified) {
      db.prepare('UPDATE webauthn_credentials SET counter = ? WHERE id = ?').run(verification.authenticationInfo.newCounter, credential.id);
      db.prepare('UPDATE users SET current_challenge = NULL WHERE id = ?').run(user.id);
      res.json({ verified: true });
    } else {
      res.status(400).json({ verified: false });
    }
  } catch (error) {
    console.error('WebAuthn auth verify error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
