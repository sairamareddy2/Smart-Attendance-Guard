const mongoose = require('mongoose');

const timetableSchema = new mongoose.Schema({
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  branch: {
    type: String,
    enum: ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL'],
    required: true,
  },
  subject: {
    type: String,
    required: true,
    trim: true,
  },
  dayOfWeek: {
    type: Number,
    required: true,
    min: 0, // Monday
    max: 6, // Sunday
  },
  startTime: {
    type: String,
    required: true, // Format: "09:00"
  },
  endTime: {
    type: String,
    required: true, // Format: "10:00"
  },
  room: {
    type: String,
    required: true,
    trim: true,
  },
}, { timestamps: true });

// Index for efficient timetable queries
timetableSchema.index({ teacher: 1, dayOfWeek: 1 });
timetableSchema.index({ branch: 1, dayOfWeek: 1 });

module.exports = mongoose.model('Timetable', timetableSchema);
