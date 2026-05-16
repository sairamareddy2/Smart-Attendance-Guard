const crypto = require('crypto');
const db = require('../config/database');

const setupAttendanceSocket = (io) => {
  // Store active session intervals
  const activeIntervals = new Map();

  io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    // Teacher joins a session room
    socket.on('join-session', async ({ sessionId, role }) => {
      socket.join(`session-${sessionId}`);
      console.log(`👤 ${role} joined session ${sessionId}`);

      // If teacher, start QR rotation
      if (role === 'teacher') {
        startQRRotation(io, sessionId);
      }
    });

    // Teacher stops the session
    socket.on('stop-session', async ({ sessionId }) => {
      stopQRRotation(sessionId);
      io.to(`session-${sessionId}`).emit('session-stopped', { sessionId });
      console.log(`🛑 Session ${sessionId} stopped`);
    });

    // Student joins to listen for attendance result
    socket.on('join-student-session', ({ sessionId, studentId }) => {
      socket.join(`session-${sessionId}`);
      socket.join(`student-${studentId}`);
      console.log(`🎓 Student ${studentId} joined session ${sessionId}`);
    });

    socket.on('disconnect', () => {
      console.log(`❌ Client disconnected: ${socket.id}`);
    });
  });

  // QR rotation function
  const startQRRotation = (io, sessionId) => {
    // Clear existing interval if any
    stopQRRotation(sessionId);

    const refreshInterval = parseInt(process.env.QR_REFRESH_INTERVAL) || 7000;

    const generateAndEmit = async () => {
      try {
        const session = db.prepare('SELECT * FROM attendance_sessions WHERE id = ?').get(sessionId);
        if (!session || session.status !== 'active') {
          stopQRRotation(sessionId);
          return;
        }

        const newToken = crypto.randomBytes(32).toString('hex');
        const tokenExpiresAt = new Date(Date.now() + refreshInterval).toISOString();
        
        db.prepare('UPDATE attendance_sessions SET currentToken = ?, tokenExpiresAt = ? WHERE id = ?')
          .run(newToken, tokenExpiresAt, sessionId);

        io.to(`session-${sessionId}`).emit('qr-update', {
          sessionId,
          token: newToken,
          expiresAt: tokenExpiresAt,
          refreshInterval,
        });
      } catch (error) {
        console.error('QR rotation error:', error);
      }
    };

    // Emit immediately
    generateAndEmit();

    // Then rotate every 7 seconds
    const interval = setInterval(generateAndEmit, refreshInterval);
    activeIntervals.set(sessionId, interval);
  };

  const stopQRRotation = (sessionId) => {
    const interval = activeIntervals.get(sessionId);
    if (interval) {
      clearInterval(interval);
      activeIntervals.delete(sessionId);
    }
  };
};

module.exports = setupAttendanceSocket;
