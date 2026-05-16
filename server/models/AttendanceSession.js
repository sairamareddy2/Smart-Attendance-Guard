const mongoose = require('mongoose');

const attendanceSessionSchema = new mongoose.Schema({
  timetable: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Timetable',
    required: true,
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  date: {
    type: String,
    required: true, // Format: "2024-03-15"
  },
  status: {
    type: String,
    enum: ['active', 'completed'],
    default: 'active',
  },
  currentToken: {
    type: String,
    default: null,
  },
  tokenExpiresAt: {
    type: Date,
    default: null,
  },
  scannedStudents: [{
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    scannedAt: {
      type: Date,
      default: Date.now,
    },
  }],
}, { timestamps: true });

// Ensure one session per timetable entry per date
attendanceSessionSchema.index({ timetable: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('AttendanceSession', attendanceSessionSchema);
