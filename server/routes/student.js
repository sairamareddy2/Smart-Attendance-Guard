const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { auth, authorize } = require('../middleware/auth');
const db = require('../config/database');
const { calculateDistance } = require('../utils/geo');

const router = express.Router();

// All routes require student auth
router.use(auth, authorize('student'));

// GET /api/student/timetable/today
router.get('/timetable/today', async (req, res) => {
  try {
    const today = new Date().getDay();
    const branch = req.user.branch;
    
    console.log(`[DEBUG] Dashboard Request - User: ${req.user.username}, Branch: ${branch}, Day: ${today}`);
    
    if (today === 0) return res.json({ classes: [], dayOfWeek: 0, message: 'Sunday Holiday' });

    const classes = db.prepare(`
      SELECT t.*, u.name as teacherName 
      FROM timetable t 
      JOIN users u ON t.teacher_id = u.id 
      WHERE UPPER(t.branch) = UPPER(?) AND t.dayOfWeek = ? 
      ORDER BY t.startTime ASC
    `).all(branch, today);

    console.log(`[DEBUG] Query Result: ${classes.length} classes found for Day ${today}`);
    
    const todayStr = new Date().toISOString().split('T')[0];
    const classesWithAttendance = classes.map((cls) => {
      const session = db.prepare('SELECT * FROM attendance_sessions WHERE timetable_id = ? AND date = ?').get(cls.id, todayStr);

      let attendanceStatus = 'no-session';
      if (session) {
        const attendance = db.prepare('SELECT * FROM attendance WHERE session_id = ? AND student_id = ?').get(session.id, req.user.id);
        const scan = db.prepare('SELECT * FROM scans WHERE session_id = ? AND student_id = ?').get(session.id, req.user.id);

        if (session.status === 'active') {
          attendanceStatus = scan ? 'scanned' : 'ongoing';
        } else if (session.status === 'completed') {
          if (attendance) {
            attendanceStatus = attendance.status === 'present' || attendance.status === 'event' 
              ? 'present' : 'absent';
          } else {
            attendanceStatus = 'absent';
          }
        }
      }

      return {
        ...cls,
        teacher: { name: cls.teacherName },
        attendanceStatus,
        sessionStatus: session?.status || 'active',
        cancellationReason: session?.cancellation_reason || null,
        sessionId: session?.id || null,
      };
    });

    res.json({ classes: classesWithAttendance, dayOfWeek: today });
  } catch (error) {
    console.error('Student timetable error:', error);
    res.status(500).json({ message: `Server error: ${error.message}` });
  }
});

// POST /api/student/scan
router.post('/scan', async (req, res) => {
  try {
    const { sessionId, token, latitude, longitude } = req.body;

    const session = db.prepare(`
      SELECT s.*, t.branch 
      FROM attendance_sessions s 
      JOIN timetable t ON s.timetable_id = t.id 
      WHERE s.id = ?
    `).get(sessionId);
    
    if (!session) {
      return res.status(404).json({ message: 'Session not found', success: false });
    }

    if (session.status !== 'active') {
      return res.status(400).json({ message: 'Session is no longer active', success: false });
    }

    // GEOLOCATION CHECK
    let distance = null;
    if (session.latitude && session.longitude && latitude && longitude) {
      distance = calculateDistance(session.latitude, session.longitude, latitude, longitude);
      console.log(`📍 Distance check: ${distance.toFixed(2)} meters`);
      
      if (distance > 50) { // 50 meters limit
        // Notify teacher of proxy attempt
        const io = req.app.get('io');
        io.to(`session-${session.id}`).emit('proxy-attempt', {
          studentId: req.user.id,
          name: req.user.name,
          rollNo: req.user.rollNo,
          distance: Math.round(distance),
          timestamp: new Date().toISOString()
        });

        return res.status(403).json({ 
          message: `Location verification failed. You are ${Math.round(distance)}m away from the classroom.`, 
          success: false,
          distance: Math.round(distance)
        });
      }
    }

    if (req.user.branch !== session.branch) {
      return res.status(403).json({ message: 'You are not in this class branch', success: false });
    }

    if (session.currentToken !== token) {
      return res.status(400).json({ message: 'QR code expired. Please scan the latest QR code.', success: false });
    }

    const alreadyScanned = db.prepare('SELECT * FROM scans WHERE session_id = ? AND student_id = ?').get(session.id, req.user.id);

    if (alreadyScanned) {
      return res.json({ message: 'Already scanned!', success: true, alreadyScanned: true });
    }

    db.prepare('INSERT INTO scans (id, session_id, student_id, latitude, longitude) VALUES (?, ?, ?, ?, ?)').run(uuidv4(), session.id, req.user.id, latitude, longitude);

    // Notify teacher via Socket.io
    const io = req.app.get('io');
    io.to(`session-${session.id}`).emit('student-scanned', {
      studentId: req.user.id,
      name: req.user.name,
      rollNo: req.user.rollNo,
      scannedAt: new Date().toISOString(),
      latitude,
      longitude,
      distance: distance ? Math.round(distance) : null
    });

    res.json({ 
      message: 'Scan successful! Waiting for teacher to confirm.', 
      success: true,
      distance: distance ? Math.round(distance) : null 
    });
  } catch (error) {
    console.error('Scan error:', error);
    res.status(500).json({ message: 'Server error', success: false });
  }
});

// GET /api/student/attendance
router.get('/attendance', async (req, res) => {
  try {
    const timetableEntries = db.prepare('SELECT * FROM timetable WHERE branch = ?').all(req.user.branch);
    const timetableIds = timetableEntries.map(t => t.id);

    const placeholders = timetableIds.map(() => '?').join(',');
    const sessions = db.prepare(`SELECT * FROM attendance_sessions WHERE timetable_id IN (${placeholders}) AND status = 'completed'`).all(...timetableIds);
    const records = db.prepare(`
      SELECT a.*, t.subject 
      FROM attendance a 
      JOIN timetable t ON a.timetable_id = t.id 
      WHERE a.student_id = ?
    `).all(req.user.id);

    const totalClasses = sessions.length;
    const presentCount = records.filter(r => r.status === 'present' || r.status === 'event').length;
    const percentage = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 0;

    const subjectMap = {};
    timetableEntries.forEach(t => {
      if (!subjectMap[t.subject]) {
        subjectMap[t.subject] = { total: 0, present: 0 };
      }
    });

    sessions.forEach(session => {
      const entry = timetableEntries.find(t => t.id === session.timetable_id);
      if (entry) {
        subjectMap[entry.subject].total++;
      }
    });

    records.forEach(record => {
      if (subjectMap[record.subject] && (record.status === 'present' || record.status === 'event')) {
        subjectMap[record.subject].present++;
      }
    });

    const subjectWise = Object.entries(subjectMap).map(([subject, data]) => ({
      subject,
      total: data.total,
      present: data.present,
      absent: data.total - data.present,
      percentage: data.total > 0 ? Math.round((data.present / data.total) * 100) : 0,
    }));

    let zone = 'safe';
    if (percentage < 60) zone = 'danger';
    else if (percentage < 75) zone = 'warning';

    const last30Days = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const dayRecords = records.filter(r => r.date === dateStr);
      const dayTotal = sessions.filter(s => s.date === dateStr).length;
      const dayPresent = dayRecords.filter(r => r.status === 'present' || r.status === 'event').length;
      
      last30Days.push({
        date: dateStr,
        total: dayTotal,
        present: dayPresent,
        day: date.getDay(),
      });
    }

    res.json({
      overall: { totalClasses, presentCount, absentCount: totalClasses - presentCount, percentage, zone },
      subjectWise,
      last30Days,
    });
  } catch (error) {
    console.error('Student attendance error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/student/attendance/subject/:subjectName
router.get('/attendance/subject/:subjectName', async (req, res) => {
  try {
    const { subjectName } = req.params;
    const branch = req.user.branch;

    const timetableEntries = db.prepare('SELECT id FROM timetable WHERE subject = ? AND branch = ?').all(subjectName, branch);
    const timetableIds = timetableEntries.map(t => t.id);

    if (timetableIds.length === 0) {
      return res.json({ total: 0, present: 0, percentage: 0, records: [] });
    }

    const placeholders = timetableIds.map(() => '?').join(',');
    const totalSessions = db.prepare(`SELECT COUNT(*) as count FROM attendance_sessions WHERE timetable_id IN (${placeholders}) AND status = 'completed'`).get(...timetableIds).count;
    
    const records = db.prepare(`
      SELECT a.*, t.startTime, t.endTime
      FROM attendance a
      JOIN timetable t ON a.timetable_id = t.id
      WHERE a.student_id = ? AND t.subject = ?
      ORDER BY a.date DESC
      LIMIT 10
    `).all(req.user.id, subjectName);

    const presentCount = db.prepare(`
      SELECT COUNT(*) as count 
      FROM attendance a
      JOIN timetable t ON a.timetable_id = t.id
      WHERE a.student_id = ? AND t.subject = ? AND a.status IN ('present', 'event')
    `).get(req.user.id, subjectName).count;

    res.json({
      total: totalSessions,
      present: presentCount,
      percentage: totalSessions > 0 ? Math.round((presentCount / totalSessions) * 100) : 100,
      records
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/student/timetable/weekly
router.get('/timetable/weekly', async (req, res) => {
  try {
    const branch = req.user.branch;
    const todayStr = new Date().toISOString().split('T')[0];
    const timetable = db.prepare(`
      SELECT t.*, u.name as teacherName, s.status as sessionStatus, s.cancellation_reason as cancellationReason
      FROM timetable t
      JOIN users u ON t.teacher_id = u.id
      LEFT JOIN attendance_sessions s ON t.id = s.timetable_id AND s.date = ?
      WHERE t.branch = ?
      ORDER BY t.dayOfWeek ASC, t.startTime ASC
    `).all(todayStr, branch);

    res.json(timetable);
  } catch (error) {
    console.error('Weekly timetable error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
