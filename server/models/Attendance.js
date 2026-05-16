const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  session: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AttendanceSession',
    required: true,
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  timetable: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Timetable',
    required: true,
  },
  date: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['present', 'absent', 'event'],
    default: 'absent',
  },
  eventReason: {
    type: String,
    default: null,
    trim: true,
  },
  scannedAt: {
    type: Date,
    default: null,
  },
  markedBy: {
    type: String,
    enum: ['scan', 'manual', 'event'],
    default: 'scan',
  },
}, { timestamps: true });

// Ensure one record per student per session
attendanceSchema.index({ session: 1, student: 1 }, { unique: true });
// For analytics queries
attendanceSchema.index({ student: 1, date: 1 });
attendanceSchema.index({ timetable: 1, date: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
