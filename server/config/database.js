const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = path.resolve(__dirname, '../attendance.db');
const db = new Database(dbPath);

// Create tables
const initDb = () => {
  // Users Table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT CHECK(role IN ('student', 'teacher', 'admin')) NOT NULL,
      branch TEXT CHECK(branch IN ('CSE', 'ECE', 'EEE', 'MECH', 'CIVIL')),
      rollNo TEXT,
      email TEXT,
      current_challenge TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  // WebAuthn Credentials Table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS webauthn_credentials (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      credential_id TEXT NOT NULL UNIQUE,
      public_key BLOB NOT NULL,
      counter INTEGER DEFAULT 0,
      transports TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `).run();

  // Timetable Table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS timetable (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL,
      subject TEXT NOT NULL,
      branch TEXT NOT NULL,
      room TEXT NOT NULL,
      dayOfWeek INTEGER NOT NULL,
      startTime TEXT NOT NULL,
      endTime TEXT NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(teacher_id) REFERENCES users(id)
    )
  `).run();

  // Attendance Sessions Table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS attendance_sessions (
      id TEXT PRIMARY KEY,
      timetable_id TEXT NOT NULL,
      teacher_id TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT CHECK(status IN ('active', 'completed', 'cancelled')) DEFAULT 'active',
      cancellation_reason TEXT,
      currentToken TEXT,
      tokenExpiresAt DATETIME,
      latitude REAL,
      longitude REAL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(timetable_id) REFERENCES timetable(id),
      FOREIGN KEY(teacher_id) REFERENCES users(id)
    )
  `).run();

  // Attendance Records Table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      timetable_id TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT CHECK(status IN ('present', 'absent', 'event')) NOT NULL,
      markedBy TEXT CHECK(markedBy IN ('scan', 'manual', 'event')) NOT NULL,
      scannedAt DATETIME,
      latitude REAL,
      longitude REAL,
      eventReason TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(session_id) REFERENCES attendance_sessions(id),
      FOREIGN KEY(student_id) REFERENCES users(id),
      FOREIGN KEY(timetable_id) REFERENCES timetable(id),
      UNIQUE(session_id, student_id)
    )
  `).run();

  // Real-time Scans Table (temporary until session is submitted)
  db.prepare(`
    CREATE TABLE IF NOT EXISTS scans (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      scannedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      latitude REAL,
      longitude REAL,
      FOREIGN KEY(session_id) REFERENCES attendance_sessions(id),
      FOREIGN KEY(student_id) REFERENCES users(id),
      UNIQUE(session_id, student_id)
    )
  `).run();

  // Audit Logs
  db.prepare(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      action TEXT,
      target_id TEXT,
      details TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `).run();

  console.log('✅ SQLite Database & Tables Initialized');
};

initDb();

module.exports = db;
