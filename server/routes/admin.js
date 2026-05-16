const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const db = require('../config/database');

const router = express.Router();

// All routes require admin auth
router.use(auth, authorize('admin'));

// GET /api/admin/overview
router.get('/overview', async (req, res) => {
  try {
    const totalStudents = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'student'").get().count;
    const totalTeachers = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'teacher'").get().count;
    const branches = ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL'];

    // Branch-wise stats
    const branchStats = branches.map((branch) => {
      const studentCount = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'student' AND branch = ?").get(branch).count;
      const timetableEntries = db.prepare('SELECT id FROM timetable WHERE branch = ?').all(branch);
      const timetableIds = timetableEntries.map(t => t.id);

      let totalSessions = 0;
      let presentCount = 0;

      if (timetableIds.length > 0) {
        const placeholders = timetableIds.map(() => '?').join(',');
        totalSessions = db.prepare(`SELECT COUNT(*) as count FROM attendance_sessions WHERE timetable_id IN (${placeholders}) AND status = 'completed'`).get(...timetableIds).count;

        const students = db.prepare("SELECT id FROM users WHERE role = 'student' AND branch = ?").all(branch);
        const studentIds = students.map(s => s.id);

        if (studentIds.length > 0) {
          const sPlaceholders = studentIds.map(() => '?').join(',');
          presentCount = db.prepare(`SELECT COUNT(*) as count FROM attendance WHERE student_id IN (${sPlaceholders}) AND status IN ('present', 'event')`).get(...studentIds).count;
        }
      }

      const totalPossible = totalSessions * studentCount;
      const avgPercentage = totalPossible > 0
        ? Math.round((presentCount / totalPossible) * 100)
        : 0;

      // Stats for individual students in branch
      let dangerCount = 0;
      let warningCount = 0;
      let safeCount = 0;

      const branchStudents = db.prepare("SELECT id FROM users WHERE role = 'student' AND branch = ?").all(branch);
      for (const student of branchStudents) {
        const studentPresent = db.prepare("SELECT COUNT(*) as count FROM attendance WHERE student_id = ? AND status IN ('present', 'event')").get(student.id).count;
        const pct = totalSessions > 0 ? Math.round((studentPresent / totalSessions) * 100) : 100;
        if (pct < 60) dangerCount++;
        else if (pct < 75) warningCount++;
        else safeCount++;
      }

      return {
        branch,
        studentCount,
        totalSessions,
        avgPercentage,
        dangerCount,
        warningCount,
        safeCount,
      };
    });

    const overallAvg = branchStats.length > 0
      ? Math.round(branchStats.reduce((a, b) => a + b.avgPercentage, 0) / branchStats.length)
      : 0;

    res.json({
      totalStudents,
      totalTeachers,
      overallAvg,
      branchStats,
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/branch/:branch
router.get('/branch/:branch', async (req, res) => {
  try {
    const { branch } = req.params;
    const students = db.prepare("SELECT id, name, rollNo, branch FROM users WHERE role = 'student' AND branch = ? ORDER BY rollNo ASC").all(branch);

    const timetableEntries = db.prepare('SELECT id, subject FROM timetable WHERE branch = ?').all(branch);
    const timetableIds = timetableEntries.map(t => t.id);
    
    let totalSessions = 0;
    if (timetableIds.length > 0) {
      const placeholders = timetableIds.map(() => '?').join(',');
      totalSessions = db.prepare(`SELECT COUNT(*) as count FROM attendance_sessions WHERE timetable_id IN (${placeholders}) AND status = 'completed'`).get(...timetableIds).count;
    }

    const studentStats = students.map((student) => {
      const presentCount = db.prepare("SELECT COUNT(*) as count FROM attendance WHERE student_id = ? AND status IN ('present', 'event')").get(student.id).count;
      const percentage = totalSessions > 0
        ? Math.round((presentCount / totalSessions) * 100) : 0;

      let zone = 'safe';
      if (percentage < 60) zone = 'danger';
      else if (percentage < 75) zone = 'warning';

      return {
        ...student,
        totalClasses: totalSessions,
        presentCount,
        absentCount: totalSessions - presentCount,
        percentage,
        zone,
      };
    });

    const subjects = [...new Set(timetableEntries.map(t => t.subject))];

    res.json({ students: studentStats, totalSessions, subjects, branch });
  } catch (error) {
    console.error('Branch analytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/student/:studentId
router.get('/student/:studentId', async (req, res) => {
  try {
    const student = db.prepare('SELECT id, username, name, role, branch, rollNo, email FROM users WHERE id = ?').get(req.params.studentId);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student not found' });
    }

    const timetableEntries = db.prepare('SELECT id, subject FROM timetable WHERE branch = ?').all(student.branch);
    const timetableIds = timetableEntries.map(t => t.id);

    if (timetableIds.length === 0) {
       return res.json({ student, overall: { percentage: 0 }, subjectWise: [], recentRecords: [] });
    }

    const placeholders = timetableIds.map(() => '?').join(',');
    const sessions = db.prepare(`SELECT id, timetable_id, date FROM attendance_sessions WHERE timetable_id IN (${placeholders}) AND status = 'completed' ORDER BY date DESC`).all(...timetableIds);
    const records = db.prepare(`
      SELECT a.*, t.subject 
      FROM attendance a 
      JOIN timetable t ON a.timetable_id = t.id 
      WHERE a.student_id = ? 
      ORDER BY a.date DESC
    `).all(student.id);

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
      if (entry && subjectMap[entry.subject]) {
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

    const recentRecords = records.slice(0, 50).map(r => ({
      date: r.date,
      subject: r.subject,
      status: r.status,
      eventReason: r.eventReason,
    }));

    res.json({
      student,
      overall: { totalClasses, presentCount, absentCount: totalClasses - presentCount, percentage, zone },
      subjectWise,
      recentRecords,
    });
  } catch (error) {
    console.error('Student detail error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/students/search?q=
router.get('/students/search', async (req, res) => {
  try {
    const { q = '' } = req.query;
    const searchTerm = `%${q}%`;
    const students = db.prepare(`
      SELECT id, name, rollNo, branch, username 
      FROM users 
      WHERE role = 'student' AND (name LIKE ? OR rollNo LIKE ? OR username LIKE ?)
      LIMIT 20
    `).all(searchTerm, searchTerm, searchTerm);

    res.json({ students });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/admin/db/:table/:id
router.put('/db/:table/:id', async (req, res) => {
  try {
    const { table, id } = req.params;
    const allowedTables = ['users', 'timetable'];
    if (!allowedTables.includes(table)) return res.status(400).json({ message: 'Table not modifiable' });

    const updates = req.body;
    delete updates.id; // Prevent ID change
    delete updates.password; // Don't allow password change here

    const keys = Object.keys(updates);
    if (keys.length === 0) return res.status(400).json({ message: 'No updates provided' });

    const setClause = keys.map(k => `${k} = ?`).join(', ');
    const values = Object.values(updates);

    db.prepare(`UPDATE ${table} SET ${setClause}, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`).run(...values, id);
    
    res.json({ message: 'Record updated successfully' });
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/admin/db/:table/:id
router.delete('/db/:table/:id', async (req, res) => {
  try {
    const { table, id } = req.params;
    const allowedTables = ['users', 'timetable', 'attendance_sessions', 'attendance'];
    if (!allowedTables.includes(table)) return res.status(400).json({ message: 'Table not modifiable' });

    if (table === 'timetable') {
      // Cascade delete sessions and attendance first
      const transaction = db.transaction(() => {
        const sessions = db.prepare('SELECT id FROM attendance_sessions WHERE timetable_id = ?').all(id);
        const sessionIds = sessions.map(s => s.id);
        
        if (sessionIds.length > 0) {
          const placeholders = sessionIds.map(() => '?').join(',');
          db.prepare(`DELETE FROM attendance WHERE session_id IN (${placeholders})`).run(...sessionIds);
          db.prepare(`DELETE FROM attendance_sessions WHERE timetable_id = ?`).run(id);
        }
        db.prepare('DELETE FROM timetable WHERE id = ?').run(id);
      });
      transaction();
    } else {
      db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
    }
    
    res.json({ message: 'Record deleted successfully' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ message: error.message });
  }
});

// GET /api/admin/analytics/global
router.get('/analytics/global', async (req, res) => {
  try {
    const branches = ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL'];
    const analytics = [];

    for (const branch of branches) {
      const timetableIds = db.prepare('SELECT id FROM timetable WHERE branch = ?').all(branch).map(t => t.id);
      if (timetableIds.length === 0) {
        analytics.push({ branch, percentage: 0 });
        continue;
      }

      const placeholders = timetableIds.map(() => '?').join(',');
      const totalSessions = db.prepare(`SELECT COUNT(*) as count FROM attendance_sessions WHERE timetable_id IN (${placeholders}) AND status = 'completed'`).get(...timetableIds).count;
      
      if (totalSessions === 0) {
        analytics.push({ branch, percentage: 100 });
        continue;
      }

      const studentsInBranch = db.prepare("SELECT id FROM users WHERE role = 'student' AND branch = ?").all(branch);
      const expectedTotal = totalSessions * studentsInBranch.length;

      const presentCount = db.prepare(`
        SELECT COUNT(*) as count 
        FROM attendance 
        WHERE status IN ('present', 'event') AND session_id IN (
          SELECT id FROM attendance_sessions WHERE timetable_id IN (${placeholders}) AND status = 'completed'
        )
      `).get(...timetableIds).count;

      analytics.push({
        branch,
        percentage: expectedTotal > 0 ? Math.round((presentCount / expectedTotal) * 100) : 100,
        studentCount: studentsInBranch.length,
        sessionCount: totalSessions
      });
    }

    res.json(analytics);
  } catch (error) {
    console.error('Global analytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/management-summary
router.get('/management-summary', async (req, res) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];
    
    const usersByBranch = db.prepare("SELECT branch, role, COUNT(*) as count FROM users WHERE branch IS NOT NULL GROUP BY branch, role").all();
    const sessionStatus = db.prepare("SELECT status, COUNT(*) as count FROM attendance_sessions GROUP BY status").all();
    const todayAttendance = db.prepare("SELECT status, COUNT(*) as count FROM attendance WHERE date = ? GROUP BY status").get(todayStr) || { present: 0, absent: 0 };
    
    res.json({
      usersByBranch,
      sessionStatus,
      todayAttendance
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];
    
    const students = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'student'").get().count;
    const teachers = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'teacher'").get().count;
    const sessionsToday = db.prepare('SELECT COUNT(*) as count FROM attendance_sessions WHERE date = ?').get(todayStr).count;
    const attendanceToday = db.prepare('SELECT COUNT(*) as count FROM attendance WHERE date = ?').get(todayStr).count;
    const recentLogs = db.prepare(`
      SELECT l.*, u.name as userName 
      FROM audit_logs l 
      JOIN users u ON l.user_id = u.id 
      ORDER BY l.created_at DESC 
      LIMIT 5
    `).all();

    res.json({
      counts: { students, teachers, sessionsToday, attendanceToday },
      recentLogs
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/logs
router.get('/logs', async (req, res) => {
  try {
    const logs = db.prepare(`
      SELECT l.*, u.name as userName, u.role as userRole
      FROM audit_logs l
      JOIN users u ON l.user_id = u.id
      ORDER BY l.created_at DESC
      LIMIT 100
    `).all();

    res.json({ logs });
  } catch (error) {
    console.error('Audit logs error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/admin/classes/cancel
router.post('/classes/cancel', async (req, res) => {
  try {
    const { date, branch, reason } = req.body;
    
    // Calculate dayOfWeek (1=Mon, 2=Tue... 6=Sat)
    const dayDate = new Date(date);
    let dayOfWeek = dayDate.getDay(); 
    if (dayOfWeek === 0) dayOfWeek = 7; // Sunday handle if needed

    const timetable = db.prepare('SELECT id, teacher_id FROM timetable WHERE branch = ? AND dayOfWeek = ?').all(branch, dayOfWeek);
    
    const transaction = db.transaction(() => {
      for (const cls of timetable) {
        const existing = db.prepare('SELECT id FROM attendance_sessions WHERE timetable_id = ? AND date = ?').get(cls.id, date);
        if (existing) {
          db.prepare('UPDATE attendance_sessions SET status = \'cancelled\', cancellation_reason = ? WHERE id = ?').run(reason, existing.id);
        } else {
          db.prepare(`
            INSERT INTO attendance_sessions (id, timetable_id, teacher_id, date, status, cancellation_reason)
            VALUES (?, ?, ?, ?, 'cancelled', ?)
          `).run(require('uuid').v4(), cls.id, cls.teacher_id, date, reason);
        }
      }
    });
    transaction();
    res.json({ message: `All classes for ${branch} on ${date} (Day ${dayOfWeek}) have been cancelled.` });
  } catch (error) {
    console.error('Cancellation Error:', error);
    res.status(500).json({ message: 'Cancellation failed: ' + error.message });
  }
});

// POST /api/admin/classes/restore
router.post('/classes/restore', async (req, res) => {
  try {
    const { date, branch } = req.body;
    
    // Calculate dayOfWeek (1=Mon, 2=Tue... 6=Sat)
    const dayDate = new Date(date);
    let dayOfWeek = dayDate.getDay();
    if (dayOfWeek === 0) dayOfWeek = 7;

    const timetable = db.prepare('SELECT id FROM timetable WHERE branch = ? AND dayOfWeek = ?').all(branch, dayOfWeek);
    
    const transaction = db.transaction(() => {
      for (const cls of timetable) {
        // Find the cancelled session ID first
        const session = db.prepare('SELECT id FROM attendance_sessions WHERE timetable_id = ? AND date = ? AND status = \'cancelled\'').get(cls.id, date);
        
        if (session) {
          // Clean up any dependent records that might exist (Safety First)
          db.prepare('DELETE FROM attendance WHERE session_id = ?').run(session.id);
          db.prepare('DELETE FROM scans WHERE session_id = ?').run(session.id);
          db.prepare('DELETE FROM attendance_sessions WHERE id = ?').run(session.id);
        }
      }
    });
    transaction();
    res.json({ message: `Cancelled classes for ${branch} on ${date} (Day ${dayOfWeek}) have been restored.` });
  } catch (error) {
    console.error('Restoration Error:', error);
    res.status(500).json({ message: 'Restoration failed: ' + error.message });
  }
});

// GET /api/admin/db/:table
router.get('/db/:table', async (req, res) => {
  try {
    const { table } = req.params;
    const allowedTables = ['users', 'timetable', 'attendance_sessions', 'attendance', 'audit_logs'];
    if (!allowedTables.includes(table)) {
      return res.status(400).json({ message: 'Invalid table' });
    }

    let data;
    if (table === 'timetable') {
      data = db.prepare(`
        SELECT t.*, u.name as teacherName 
        FROM timetable t 
        LEFT JOIN users u ON t.teacher_id = u.id 
        LIMIT 1000
      `).all();
    } else {
      data = db.prepare(`SELECT * FROM ${table} LIMIT 1000`).all();
    }
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
