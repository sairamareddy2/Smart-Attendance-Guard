const express = require('express');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { auth, authorize } = require('../middleware/auth');
const db = require('../config/database');

const router = express.Router();

// All routes require teacher auth
router.use(auth, authorize('teacher'));

// GET /api/teacher/timetable/today
router.get('/timetable/today', async (req, res) => {
  try {
    const today = new Date().getDay();
    console.log(`[DEBUG] Teacher Dashboard Request - User: ${req.user.username}, Day: ${today}`);
    
    if (today === 0) return res.json({ classes: [], dayOfWeek: 0, message: 'Sunday Holiday' });

    console.log(`[DEBUG] Teacher Dashboard Query - TeacherID: ${req.user.id}, Day: ${today}`);
    const classes = db.prepare('SELECT * FROM timetable WHERE teacher_id = ? AND dayOfWeek = ? ORDER BY startTime ASC').all(req.user.id, today);
    console.log(`[DEBUG] Found ${classes.length} classes for this teacher today.`);

    // Check which classes already have sessions today
    const todayStr = new Date().toISOString().split('T')[0];
    const classesWithStatus = classes.map((cls) => {
      const session = db.prepare('SELECT * FROM attendance_sessions WHERE timetable_id = ? AND date = ?').get(cls.id, todayStr);
      return {
        ...cls,
        sessionStatus: session ? session.status : null,
        cancellationReason: session ? session.cancellation_reason : null,
        sessionId: session ? session.id : null,
        sessionCreatedAt: session ? session.createdAt : null
      };
    });

    res.json({ classes: classesWithStatus, dayOfWeek: today });
  } catch (error) {
    console.error('Timetable error:', error);
    res.status(500).json({ message: `Server error: ${error.message}` });
  }
});

// POST /api/teacher/session/start
router.post('/session/start', async (req, res) => {
  try {
    const { timetableId, latitude, longitude } = req.body;
    
    // Ensure latitude and longitude are null if not provided
    const lat = latitude !== undefined ? latitude : null;
    const lon = longitude !== undefined ? longitude : null;

    const timetable = db.prepare('SELECT * FROM timetable WHERE id = ?').get(timetableId);
    if (!timetable) {
      return res.status(404).json({ message: 'Class not found' });
    }

    if (timetable.teacher_id !== req.user.id) {
      return res.status(403).json({ message: 'Not your class' });
    }

    const todayStr = new Date().toISOString().split('T')[0];

    // Check if session already exists
    let session = db.prepare('SELECT * FROM attendance_sessions WHERE timetable_id = ? AND date = ?').get(timetableId, todayStr);

    if (session && session.status === 'active') {
      return res.json({ session, message: 'Session already active' });
    }

    if (session && session.status === 'completed') {
      return res.json({ session, message: 'Loading completed session for modification' });
    }

    // Create new session
    const token = crypto.randomBytes(32).toString('hex');
    const sessionId = uuidv4();
    const tokenExpiresAt = new Date(Date.now() + 7000).toISOString();
    
    db.prepare(`
      INSERT INTO attendance_sessions (id, timetable_id, teacher_id, date, status, currentToken, tokenExpiresAt, latitude, longitude)
      VALUES (?, ?, ?, ?, 'active', ?, ?, ?, ?)
    `).run(sessionId, timetableId, req.user.id, todayStr, token, tokenExpiresAt, lat, lon);

    session = db.prepare('SELECT * FROM attendance_sessions WHERE id = ?').get(sessionId);

    res.json({ session });
  } catch (error) {
    console.error('Start session error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET /api/teacher/session/:sessionId
router.get('/session/:sessionId', async (req, res) => {
  try {
    const session = db.prepare(`
      SELECT s.*, t.subject, t.branch, t.room, t.startTime, t.endTime 
      FROM attendance_sessions s 
      JOIN timetable t ON s.timetable_id = t.id 
      WHERE s.id = ?
    `).get(req.params.sessionId);

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Format for frontend consistency (session.timetable object)
    const formattedSession = {
      ...session,
      timetable: {
        id: session.timetable_id,
        subject: session.subject,
        branch: session.branch,
        room: session.room,
        startTime: session.startTime,
        endTime: session.endTime
      }
    };

    // Get all students in this branch
    const students = db.prepare("SELECT id, name, rollNo, branch FROM users WHERE role = 'student' AND branch = ? ORDER BY rollNo ASC").all(session.branch);

    // Get existing attendance records for this session
    const attendanceRecords = db.prepare('SELECT * FROM attendance WHERE session_id = ?').all(session.id);

    // Get real-time scans
    const scannedStudents = db.prepare(`
      SELECT s.*, u.name, u.rollNo 
      FROM scans s 
      JOIN users u ON s.student_id = u.id 
      WHERE s.session_id = ?
    `).all(session.id);

    res.json({ 
      session: { ...formattedSession, scannedStudents }, 
      students, 
      attendanceRecords 
    });
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST /api/teacher/session/:sessionId/submit
router.post('/session/:sessionId/submit', async (req, res) => {
  try {
    const { attendanceData } = req.body;

    const session = db.prepare(`
      SELECT s.*, t.branch 
      FROM attendance_sessions s 
      JOIN timetable t ON s.timetable_id = t.id 
      WHERE s.id = ?
    `).get(req.params.sessionId);
    
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Time-lock check (5:40 PM)
    // 24-hour window check (as requested)
    const sessionStart = new Date(session.createdAt).getTime();
    const now = Date.now();
    const isWithin24h = (now - sessionStart) < (24 * 60 * 60 * 1000);

    if (!isWithin24h) {
      return res.status(403).json({ message: 'Attendance window closed. Modifications are only allowed within 24 hours of session creation.' });
    }

    const allStudents = db.prepare("SELECT id FROM users WHERE role = 'student' AND branch = ?").all(session.branch);

    // Create/update attendance records using transaction
    const transaction = db.transaction((data) => {
      const upsertAttendance = db.prepare(`
        INSERT INTO attendance (id, session_id, student_id, timetable_id, date, status, markedBy, scannedAt, eventReason)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(session_id, student_id) DO UPDATE SET
          status = excluded.status,
          markedBy = excluded.markedBy,
          eventReason = excluded.eventReason,
          scannedAt = excluded.scannedAt
      `);

      for (const student of allStudents) {
        const d = data.find(item => item.studentId === student.id);
        let status = d?.status || 'absent';
        const eventReason = d?.eventReason || null;
        
        // Check if student exists in current scans (this will be implemented fully when we add the scan table)
        // For now we check if an existing record has 'scan' markedBy
        const existing = db.prepare('SELECT markedBy, scannedAt FROM attendance WHERE session_id = ? AND student_id = ?').get(session.id, student.id);
        const hasScanned = existing?.markedBy === 'scan';
        
        if (hasScanned && status === 'absent' && (!d || !d.manualOverride)) {
           status = 'present'; 
        }

        const markedBy = status === 'event' ? 'event' : (hasScanned ? 'scan' : 'manual');
        const scannedAt = (status === 'present' && hasScanned) ? (existing?.scannedAt || new Date().toISOString()) : null;
        const recordId = existing?.id || uuidv4();

        upsertAttendance.run(recordId, session.id, student.id, session.timetable_id, session.date, status, markedBy, scannedAt, eventReason);

        // Audit Logging for manual overrides or edits
        if (d?.manualOverride || (existing && existing.status !== status)) {
          db.prepare(`
            INSERT INTO audit_logs (id, user_id, action, target_id, details)
            VALUES (?, ?, ?, ?, ?)
          `).run(
            uuidv4(), 
            req.user.id, 
            'MANUAL_ATTENDANCE_EDIT', 
            student.id, 
            `Status of ${student.id} set to ${status} for session ${session.id}`
          );
        }
      }

      db.prepare("UPDATE attendance_sessions SET status = 'completed' WHERE id = ?").run(session.id);
    });

    transaction(attendanceData);

    // Notify students via Socket.io
    const io = req.app.get('io');
    io.to(`session-${session.id}`).emit('attendance-submitted', {
      sessionId: session.id,
      attendanceData,
    });

    res.json({ message: 'Attendance saved successfully' });
  } catch (error) {
    console.error('Submit attendance error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/teacher/timetable/weekly
router.get('/timetable/weekly', async (req, res) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];
    const timetable = db.prepare(`
      SELECT t.*, s.status as sessionStatus, s.cancellation_reason as cancellationReason
      FROM timetable t 
      LEFT JOIN attendance_sessions s ON t.id = s.timetable_id AND s.date = ?
      WHERE t.teacher_id = ? 
      ORDER BY t.dayOfWeek ASC, t.startTime ASC
    `).all(todayStr, req.user.id);
    res.json(timetable);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/teacher/analytics
router.get('/analytics', async (req, res) => {
  try {
    const { branch: filterBranch } = req.query;

    const timetableEntries = db.prepare('SELECT * FROM timetable WHERE teacher_id = ?').all(req.user.id);
    const timetableIds = timetableEntries.map(t => t.id);

    const branches = [...new Set(timetableEntries.map(t => t.branch))];
    const subjects = [...new Set(timetableEntries.map(t => t.subject))];

    let students;
    if (filterBranch) {
      students = db.prepare("SELECT id, name, rollNo, branch FROM users WHERE role = 'student' AND branch = ? ORDER BY rollNo ASC").all(filterBranch);
    } else {
      const placeholders = branches.map(() => '?').join(',');
      students = db.prepare(`SELECT id, name, rollNo, branch FROM users WHERE role = 'student' AND branch IN (${placeholders}) ORDER BY rollNo ASC`).all(...branches);
    }

    const placeholders = timetableIds.map(() => '?').join(',');
    const attendanceRecords = db.prepare(`SELECT * FROM attendance WHERE timetable_id IN (${placeholders})`).all(...timetableIds);
    const completedSessions = db.prepare(`SELECT * FROM attendance_sessions WHERE timetable_id IN (${placeholders}) AND status = 'completed'`).all(...timetableIds);

    const studentStats = students.map(student => {
      const studentRecords = attendanceRecords.filter(r => r.student_id === student.id);
      const totalClasses = completedSessions.length;
      const presentCount = studentRecords.filter(r => r.status === 'present' || r.status === 'event').length;
      const percentage = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 0;

      let zone = 'safe';
      if (percentage < 60) zone = 'danger';
      else if (percentage < 75) zone = 'warning';

      return {
        ...student,
        totalClasses,
        presentCount,
        absentCount: totalClasses - presentCount,
        percentage,
        zone,
      };
    });

    res.json({
      students: studentStats,
      branches,
      subjects,
      totalSessions: completedSessions.length,
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/teacher/export
router.get('/export', async (req, res) => {
  try {
    const branch = req.user.branch;
    
    // Get all students in the branch
    const students = db.prepare("SELECT id, name, rollNo FROM users WHERE role = 'student' AND branch = ? ORDER BY rollNo ASC").all(branch);
    
    // Get all attendance for these students
    const studentIds = students.map(s => s.id);
    const placeholders = studentIds.map(() => '?').join(',');
    
    const todayStr = new Date().toISOString().split('T')[0];
    const records = db.prepare(`
      SELECT a.*, t.subject, u.name as studentName, u.rollNo 
      FROM attendance a 
      JOIN timetable t ON a.timetable_id = t.id 
      JOIN users u ON a.student_id = u.id
      WHERE a.student_id IN (${placeholders}) 
      AND a.date = ? 
      AND a.status = 'present'
      ORDER BY t.startTime ASC
    `).all(...studentIds, todayStr);

    // Convert to CSV
    let csv = 'Student Name,Roll No,Date,Subject,Status,Marked By\n';
    records.forEach(r => {
      csv += `"${r.studentName}","${r.rollNo}","${r.date}","${r.subject}","${r.status}","${r.markedBy}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${branch}_Attendance_Report.csv`);
    res.status(200).send(csv);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
