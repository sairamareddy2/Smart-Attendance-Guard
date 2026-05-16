const Database = require('better-sqlite3');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

const dbPath = path.resolve(__dirname, 'attendance.db');
const db = new Database(dbPath);

const branches = ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL'];
const slots = [
  { start: '10:00', end: '11:00' },
  { start: '11:00', end: '12:00' },
  { start: '12:00', end: '13:00' },
  { start: '13:40', end: '14:40' },
  { start: '14:40', end: '15:40' },
  { start: '15:40', end: '16:40' }
];

const OFFICIAL_DATA = {
  CSE: {
    teachers: [
      { name: 'Rajesh Nair', subjects: ['Data Structures', 'DBMS', 'Operating Systems'] },
      { name: 'Jyoti Gupta', subjects: ['Computer Networks', 'Java Programming', 'Software Engineering'] },
      { name: 'Divya Patel', subjects: ['Artificial Intelligence', 'Web Technologies', 'Python Programming'] }
    ],
    schedule: {
      1: [0, 0, 0, 1, 1, 1], // Mon: Rajesh (P1-P3), Jyoti (P4-P6)
      2: [2, 2, 2, 0, 0, 0], // Tue: Divya, Rajesh
      3: [1, 1, 1, 2, 2, 2], // Wed: Jyoti, Divya
      4: [0, 0, 0, 1, 1, 1], // Thu: Rajesh, Jyoti
      5: [2, 2, 2, 0, 0, 0], // Fri: Divya, Rajesh
      6: [1, 1, 1, 2, 2, 2]  // Sat: Jyoti, Divya
    }
  },
  ECE: {
    teachers: [
      { name: 'Preeti Mishra', subjects: ['Analog Circuits', 'Digital Electronics', 'Signals and Systems'] },
      { name: 'Pooja Jain', subjects: ['Microprocessors', 'VLSI Design', 'Communication Systems'] },
      { name: 'Kavita Rao', subjects: ['Embedded Systems', 'Antenna Theory', 'Optical Communication'] }
    ],
    schedule: {
      1: [0, 0, 0, 1, 1, 1],
      2: [2, 2, 2, 0, 0, 0],
      3: [1, 1, 1, 2, 2, 2],
      4: [0, 0, 0, 1, 1, 1],
      5: [2, 2, 2, 0, 0, 0],
      6: [1, 1, 1, 2, 2, 2]
    }
  },
  EEE: {
    teachers: [
      { name: 'Meena Nair', subjects: ['Electrical Machines', 'Power Systems', 'Circuit Theory'] },
      { name: 'Sunil Reddy', subjects: ['Control Systems', 'Power Electronics', 'Measurements'] },
      { name: 'Pankaj Goud', subjects: ['Renewable Energy', 'High Voltage Engineering', 'PLC & SCADA'] }
    ],
    schedule: {
      1: [0, 0, 0, 1, 1, 1],
      2: [2, 2, 2, 0, 0, 0],
      3: [1, 1, 1, 2, 2, 2],
      4: [0, 0, 0, 1, 1, 1],
      5: [2, 2, 2, 0, 0, 0],
      6: [1, 1, 1, 2, 2, 2]
    }
  },
  MECH: {
    teachers: [
      { name: 'Kavita Shrivastav', subjects: ['Thermodynamics', 'Fluid Mechanics', 'Engineering Mechanics'] },
      { name: 'Komal Iyer', subjects: ['Manufacturing Technology', 'Heat Transfer', 'CAD/CAM'] },
      { name: 'Sanjay Deshmukh', subjects: ['Automobile Engineering', 'Robotics', 'Industrial Engineering'] }
    ],
    schedule: {
      1: [0, 0, 0, 1, 1, 1],
      2: [2, 2, 2, 0, 0, 0],
      3: [1, 1, 1, 2, 2, 2],
      4: [0, 0, 0, 1, 1, 1],
      5: [2, 2, 2, 0, 0, 0],
      6: [1, 1, 1, 2, 2, 2]
    }
  },
  CIVIL: {
    teachers: [
      { name: 'Nisha Sharma', subjects: ['Structural Analysis', 'Surveying', 'Concrete Technology'] },
      { name: 'Priya Goud', subjects: ['Geotechnical Engineering', 'Environmental Engineering', 'Transportation Engineering'] },
      { name: 'Preeti Nair', subjects: ['Hydraulics', 'Construction Management', 'Estimation & Costing'] }
    ],
    schedule: {
      1: [0, 0, 0, 1, 1, 1],
      2: [2, 2, 2, 0, 0, 0],
      3: [1, 1, 1, 2, 2, 2],
      4: [0, 0, 0, 1, 1, 1],
      5: [2, 2, 2, 0, 0, 0],
      6: [1, 1, 1, 2, 2, 2]
    }
  }
};

const commonNames = ['Amit Sharma', 'Pooja Singh', 'Rohan Patel', 'Suresh Kumar', 'Anjali Rao', 'Vikram Verma', 'Neha Gupta', 'Deepak Jain', 'Meera Nair', 'Arjun Kapoor', 'Sonia Reddy', 'Vijay Mallya', 'Anjali Bhat', 'Rohit Sharma', 'Virat Kohli'];

async function seed() {
  console.log('🚀 INITIALIZING OFFICIAL ACADEMIC DATABASE...');
  
  db.exec('PRAGMA foreign_keys = OFF');
  db.exec('DELETE FROM users');
  db.exec('DELETE FROM timetable');
  db.exec('DELETE FROM attendance_sessions');
  db.exec('DELETE FROM attendance');
  db.exec('DELETE FROM scans');
  db.exec('DELETE FROM audit_logs');
  db.exec('PRAGMA foreign_keys = ON');

  const adminPwd = bcrypt.hashSync('admin123', 10);
  const teacherPwd = bcrypt.hashSync('teacher123', 10);
  const studentPwd = bcrypt.hashSync('student123', 10);

  db.prepare('INSERT INTO users (id, username, password, name, role) VALUES (?, ?, ?, ?, ?)').run(
    uuidv4(), 'admin1', adminPwd, 'Head Registrar', 'admin'
  );

  for (const branch of branches) {
    console.log(`  Processing ${branch} Department...`);
    const data = OFFICIAL_DATA[branch];
    
    // 1. Create Official Teachers
    const teachers = [];
    data.teachers.forEach((t, i) => {
      const tId = uuidv4();
      const username = `teacher.${branch.toLowerCase()}.${i + 1}`;
      db.prepare('INSERT INTO users (id, username, password, name, role, branch) VALUES (?, ?, ?, ?, ?, ?)').run(
        tId, username, teacherPwd, t.name, 'teacher', branch
      );
      teachers.push({ id: tId, name: t.name, subjects: t.subjects });
    });

    // 2. Create 15 Generic Students
    for (let i = 0; i < 15; i++) {
      const rollNo = `${branch}${ (i + 1).toString().padStart(3, '0')}`;
      const name = commonNames[i] || `Student ${i+1}`;
      db.prepare('INSERT INTO users (id, username, password, name, role, branch, rollNo) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
        uuidv4(), rollNo.toLowerCase(), studentPwd, name, 'student', branch, rollNo
      );
    }

    // 3. Populate Timetable per Official Schedule
    for (let day = 1; day <= 6; day++) {
      const daySchedule = data.schedule[day];
      daySchedule.forEach((teacherIdx, slotIdx) => {
        const teacher = teachers[teacherIdx];
        // For P1-P3, use teacher's sub 0,1,2. For P4-P6, use teacher's sub 0,1,2.
        const subjectIdx = slotIdx % 3;
        const subject = teacher.subjects[subjectIdx];
        
        db.prepare(`
          INSERT INTO timetable (id, teacher_id, subject, branch, room, dayOfWeek, startTime, endTime)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(uuidv4(), teacher.id, subject, branch, `${branch}-${100 + slotIdx + 1}`, day, slots[slotIdx].start, slots[slotIdx].end);
      });
    }
  }

  // 4. Generate Realistic History (7 Days)
  const seedHistory = () => {
    console.log('⏳ Generating Audit History (7 Days)...');
    const today = new Date();
    const allTimetable = db.prepare('SELECT * FROM timetable').all();
    const allStudents = db.prepare('SELECT * FROM users WHERE role = \'student\'').all();
    const branchTrend = { 'CSE': 0.92, 'ECE': 0.88, 'EEE': 0.82, 'MECH': 0.65, 'CIVIL': 0.70 };

    for (let i = 7; i >= 1; i--) {
      const date = new Date();
      date.setDate(today.getDate() - i);
      const dayOfWeek = date.getDay();
      const dateStr = date.toISOString().split('T')[0];
      if (dayOfWeek === 0) continue;

      const dayTimetable = allTimetable.filter(t => t.dayOfWeek === dayOfWeek);
      dayTimetable.forEach(slot => {
        const sId = uuidv4();
        db.prepare('INSERT INTO attendance_sessions (id, timetable_id, teacher_id, date, status, createdAt) VALUES (?, ?, ?, ?, \'completed\', ?)').run(sId, slot.id, slot.teacher_id, dateStr, date.toISOString());
        const bStudents = allStudents.filter(s => s.branch === slot.branch);
        bStudents.forEach(student => {
          const rand = Math.random();
          const limit = branchTrend[slot.branch] || 0.8;
          let status = rand > limit ? 'absent' : 'present';
          let markedBy = status === 'present' ? 'scan' : 'manual';
          db.prepare('INSERT INTO attendance (id, session_id, student_id, timetable_id, date, status, markedBy, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(uuidv4(), sId, student.id, slot.id, dateStr, status, markedBy, date.toISOString());
        });
      });
    }
  };

  seedHistory();
  console.log('✨ SYSTEM FULLY SYNCHRONIZED WITH OFFICIAL TIMETABLE.');
  db.close();
}

seed();
