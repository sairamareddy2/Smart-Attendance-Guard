const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.resolve(__dirname, 'attendance.db');
const db = new Database(dbPath);

const info = db.prepare('PRAGMA table_info(attendance_sessions)').all();
console.log(JSON.stringify(info, null, 2));
db.close();
