require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Timetable = require('./models/Timetable');
const AttendanceSession = require('./models/AttendanceSession');
const Attendance = require('./models/Attendance');

const BRANCHES = ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL'];

const SUBJECTS = {
  CSE: ['Data Structures', 'DBMS', 'Operating Systems', 'Computer Networks', 'AI & ML'],
  ECE: ['Signals & Systems', 'Digital Electronics', 'VLSI Design', 'Communication Systems', 'Embedded Systems'],
  EEE: ['Power Systems', 'Control Systems', 'Electrical Machines', 'Power Electronics', 'Measurements'],
  MECH: ['Thermodynamics', 'Fluid Mechanics', 'Manufacturing', 'Machine Design', 'Heat Transfer'],
  CIVIL: ['Structural Analysis', 'Surveying', 'Geotechnical Engg', 'Transportation Engg', 'Hydraulics'],
};

const TEACHER_NAMES = {
  CSE: 'Dr. Priya Sharma',
  ECE: 'Prof. Rajesh Kumar',
  EEE: 'Dr. Anita Desai',
  MECH: 'Prof. Vikram Singh',
  CIVIL: 'Dr. Meera Patel',
};

const STUDENT_FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun',
  'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan',
  'Ananya', 'Diya', 'Myra', 'Sara', 'Aadhya',
];

const STUDENT_LAST_NAMES = [
  'Reddy', 'Patel', 'Kumar', 'Singh', 'Rao',
  'Gupta', 'Sharma', 'Verma', 'Joshi', 'Nair',
  'Iyer', 'Das', 'Mehta', 'Agarwal', 'Mishra',
];

const TIME_SLOTS = [
  { start: '09:00', end: '09:50' },
  { start: '10:00', end: '10:50' },
  { start: '11:00', end: '11:50' },
  { start: '12:00', end: '12:50' },
];

const ROOMS = {
  CSE: ['CS-101', 'CS-102', 'CS-Lab1', 'CS-201'],
  ECE: ['EC-101', 'EC-102', 'EC-Lab1', 'EC-201'],
  EEE: ['EE-101', 'EE-102', 'EE-Lab1', 'EE-201'],
  MECH: ['ME-101', 'ME-102', 'ME-Lab1', 'ME-201'],
  CIVIL: ['CE-101', 'CE-102', 'CE-Lab1', 'CE-201'],
};

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Timetable.deleteMany({});
    await AttendanceSession.deleteMany({});
    await Attendance.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Create Admins
    const admins = [];
    const adminData = [
      { username: 'admin1', name: 'Dr. Ramesh Babu (HOD)', email: 'admin1@college.edu' },
      { username: 'admin2', name: 'Prof. Lakshmi Devi (Dean)', email: 'admin2@college.edu' },
    ];
    for (const data of adminData) {
      const admin = await User.create({
        ...data,
        password: 'admin123',
        role: 'admin',
      });
      admins.push(admin);
    }
    console.log(`👑 Created ${admins.length} admins`);

    // Create Teachers
    const teachers = {};
    for (const branch of BRANCHES) {
      const teacher = await User.create({
        username: `teacher.${branch.toLowerCase()}`,
        password: 'teacher123',
        name: TEACHER_NAMES[branch],
        role: 'teacher',
        branch,
        email: `teacher.${branch.toLowerCase()}@college.edu`,
      });
      teachers[branch] = teacher;
    }
    console.log(`👩‍🏫 Created ${Object.keys(teachers).length} teachers`);

    // Create Students
    const students = {};
    for (const branch of BRANCHES) {
      students[branch] = [];
      for (let i = 1; i <= 15; i++) {
        const rollNo = `${branch}${String(i).padStart(3, '0')}`;
        const firstName = STUDENT_FIRST_NAMES[(i - 1) % STUDENT_FIRST_NAMES.length];
        const lastName = STUDENT_LAST_NAMES[(i - 1) % STUDENT_LAST_NAMES.length];

        const student = await User.create({
          username: rollNo.toLowerCase(),
          password: 'student123',
          name: `${firstName} ${lastName}`,
          role: 'student',
          branch,
          rollNo,
          email: `${rollNo.toLowerCase()}@college.edu`,
        });
        students[branch].push(student);
      }
    }
    console.log(`🎓 Created ${BRANCHES.length * 15} students`);

    // Create Timetable (Monday to Friday)
    const timetableEntries = [];
    for (const branch of BRANCHES) {
      const subjects = SUBJECTS[branch];
      const rooms = ROOMS[branch];

      for (let day = 0; day < 5; day++) { // Mon-Fri
        for (let slot = 0; slot < 4; slot++) {
          const subjectIdx = (day * 4 + slot) % subjects.length;
          const entry = await Timetable.create({
            teacher: teachers[branch]._id,
            branch,
            subject: subjects[subjectIdx],
            dayOfWeek: day,
            startTime: TIME_SLOTS[slot].start,
            endTime: TIME_SLOTS[slot].end,
            room: rooms[slot % rooms.length],
          });
          timetableEntries.push(entry);
        }
      }
    }
    console.log(`📅 Created ${timetableEntries.length} timetable entries`);

    // Generate attendance history for the past 30 days
    console.log('📊 Generating attendance history...');
    let sessionCount = 0;
    let attendanceCount = 0;

    for (let daysAgo = 30; daysAgo >= 1; daysAgo--) {
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);
      const dateStr = date.toISOString().split('T')[0];
      const dayOfWeek = date.getDay();

      // Skip weekends
      if (dayOfWeek === 0 || dayOfWeek === 6) continue;

      const adjustedDay = dayOfWeek - 1; // Mon=0

      for (const branch of BRANCHES) {
        const branchEntries = timetableEntries.filter(
          t => t.branch === branch && t.dayOfWeek === adjustedDay
        );

        for (const entry of branchEntries) {
          // Create a completed session
          const session = await AttendanceSession.create({
            timetable: entry._id,
            teacher: teachers[branch]._id,
            date: dateStr,
            status: 'completed',
          });
          sessionCount++;

          // Generate attendance for each student
          for (const student of students[branch]) {
            // Vary attendance rates to create interesting analytics
            // Students 1-5: high attendance (85-95%)
            // Students 6-10: medium attendance (65-80%)
            // Students 11-13: low attendance (40-55%)
            // Students 14-15: very low (25-35%)
            const studentIdx = students[branch].indexOf(student);
            let probability;
            if (studentIdx < 5) probability = 0.85 + Math.random() * 0.1;
            else if (studentIdx < 10) probability = 0.65 + Math.random() * 0.15;
            else if (studentIdx < 13) probability = 0.40 + Math.random() * 0.15;
            else probability = 0.25 + Math.random() * 0.1;

            const isPresent = Math.random() < probability;
            const isEvent = !isPresent && Math.random() < 0.05; // 5% chance of event

            await Attendance.create({
              session: session._id,
              student: student._id,
              timetable: entry._id,
              date: dateStr,
              status: isEvent ? 'event' : (isPresent ? 'present' : 'absent'),
              eventReason: isEvent ? 'College Technical Fest' : null,
              markedBy: isPresent ? 'scan' : (isEvent ? 'event' : 'manual'),
              scannedAt: isPresent ? date : null,
            });
            attendanceCount++;
          }
        }
      }
    }

    console.log(`✅ Created ${sessionCount} sessions and ${attendanceCount} attendance records`);

    // Print login credentials
    console.log('\n' + '='.repeat(60));
    console.log('🔑 LOGIN CREDENTIALS');
    console.log('='.repeat(60));
    console.log('\n📌 ADMINS:');
    console.log('   admin1 / admin123  →  Dr. Ramesh Babu (HOD)');
    console.log('   admin2 / admin123  →  Prof. Lakshmi Devi (Dean)');
    console.log('\n📌 TEACHERS:');
    for (const branch of BRANCHES) {
      console.log(`   teacher.${branch.toLowerCase()} / teacher123  →  ${TEACHER_NAMES[branch]} (${branch})`);
    }
    console.log('\n📌 STUDENTS (sample - all use password: student123):');
    for (const branch of BRANCHES) {
      console.log(`   ${branch}: ${branch.toLowerCase()}001 to ${branch.toLowerCase()}015`);
    }
    console.log('\n' + '='.repeat(60));

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
}

seed();
