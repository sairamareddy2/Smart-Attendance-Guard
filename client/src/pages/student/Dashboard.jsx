import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { HiOutlineClock, HiOutlineLocationMarker, HiOutlineAcademicCap, HiOutlineCheckCircle, HiOutlineXCircle, HiOutlineFingerPrint } from 'react-icons/hi';
import { startRegistration } from '@simplewebauthn/browser';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const StudentDashboard = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [dayOfWeek, setDayOfWeek] = useState(0);

  useEffect(() => {
    fetchTimetable();
    const timer = setInterval(() => setCurrentTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const fetchTimetable = async () => {
    try {
      const res = await api.get('/student/timetable/today');
      setClasses(res.data.classes);
      setDayOfWeek(res.data.dayOfWeek);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load timetable');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterBiometrics = async () => {
    try {
      // 1. Get options from server
      const optionsRes = await api.get('/webauthn/register-options');
      const options = optionsRes.data;

      // 2. Start registration with browser
      const attResp = await startRegistration({ optionsJSON: options });

      // 3. Verify with server
      const verifyRes = await api.post('/webauthn/register-verify', attResp);

      if (verifyRes.data.verified) {
        toast.success('Biometrics registered successfully! 🛡️');
      } else {
        toast.error('Biometric verification failed');
      }
    } catch (error) {
      console.error(error);
      if (error.name === 'NotAllowedError') {
        toast.error('Biometric prompt cancelled or timed out');
      } else {
        toast.error(error.response?.data?.message || 'Failed to register biometrics');
      }
    }
  };

  const getClassStatus = (cls) => {
    const now = currentTime;
    const [startH, startM] = cls.startTime.split(':').map(Number);
    const [endH, endM] = cls.endTime.split(':').map(Number);
    const start = new Date(); start.setHours(startH, startM, 0, 0);
    const end = new Date(); end.setHours(endH, endM, 0, 0);
    if (now >= start && now <= end) return 'current';
    if (now > end) return 'past';
    return 'upcoming';
  };

  const getAttendanceBadge = (status) => {
    switch (status) {
      case 'present':
        return (
          <span className="flex items-center gap-1 badge-safe">
            <HiOutlineCheckCircle className="w-3.5 h-3.5" /> Present
          </span>
        );
      case 'absent':
        return (
          <span className="flex items-center gap-1 badge-danger">
            <HiOutlineXCircle className="w-3.5 h-3.5" /> Absent
          </span>
        );
      case 'scanned':
        return (
          <span className="flex items-center gap-1 bg-primary-500/20 text-primary-400 border border-primary-500/30 px-3 py-1 rounded-full text-xs font-semibold">
            ✓ Scanned — Pending
          </span>
        );
      case 'ongoing':
        return (
          <span className="flex items-center gap-1.5 bg-blue-500/20 text-blue-400 border border-blue-500/30 px-3 py-1 rounded-full text-xs font-semibold">
            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full live-pulse" />
            Ongoing
          </span>
        );
      case 'cancelled':
        return (
          <span className="flex items-center gap-1 badge-danger">
            <HiOutlineXCircle className="w-3.5 h-3.5" /> Cancelled
          </span>
        );
      case 'no-session':
      default:
        return <span className="text-xs text-dark-500">—</span>;
    }
  };

  const formatTime = (time) => {
    const [h, m] = time.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 || 12;
    return `${displayH}:${String(m).padStart(2, '0')} ${ampm}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const todayName = DAYS[dayOfWeek] || 'Weekend';
  const isWeekend = dayOfWeek === 0;

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="page-title">Welcome, {user.name.split(' ')[0]}! 👋</h1>
          <p className="text-dark-400 mt-1">
            {todayName}, {currentTime.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            <span className="mx-2">•</span>
            <span className="text-emerald-400">{user.branch}</span>
            <span className="mx-2">•</span>
            <span className="text-dark-300">{user.rollNo}</span>
          </p>
          <div className="mt-2 flex gap-4 text-[10px] font-bold uppercase tracking-widest text-dark-500">
             <span className="bg-dark-800 px-2 py-1 rounded border border-dark-700">Branch: {user?.branch}</span>
             <span className="bg-dark-800 px-2 py-1 rounded border border-dark-700">Today: {todayName}</span>
          </div>
        </div>
        <button 
          onClick={handleRegisterBiometrics}
          className="flex items-center gap-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-emerald-500/20 transition-all"
        >
          <HiOutlineFingerPrint className="w-5 h-5" />
          Setup FaceID / TouchID
        </button>
      </div>

      {/* Info Card */}
      <div className="glass-card p-6 mb-8 bg-gradient-to-r from-emerald-500/5 to-teal-500/5 border-emerald-500/20">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
            <HiOutlineAcademicCap className="w-7 h-7 text-white" />
          </div>
          <div>
            <p className="text-sm text-dark-300">Today you have</p>
            <p className="text-xl font-bold text-white">{classes.length} Classes</p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-sm text-dark-300">Current Time</p>
            <p className="text-xl font-bold text-emerald-400">
              {currentTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        </div>
      </div>

      {/* Timetable */}
      <h2 className="section-title flex items-center gap-2 mb-4">
        <HiOutlineClock className="w-5 h-5 text-emerald-400" />
        Today's Schedule
      </h2>

      {isWeekend ? (
        <div className="glass-card p-12 text-center">
          <p className="text-4xl mb-4">🎉</p>
          <p className="text-xl font-semibold text-white mb-2">No classes today!</p>
          <p className="text-dark-400">Enjoy your weekend!</p>
        </div>
      ) : classes.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-4xl mb-4">📚</p>
          <p className="text-xl font-semibold text-white mb-2">No Classes Today</p>
          <p className="text-dark-400">You don't have any classes scheduled for today.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {classes.map((cls, index) => {
            const status = getClassStatus(cls);
            return (
              <div
                key={cls.id}
                className={`glass-card p-5 border-l-4 transition-all duration-500 ${
                  status === 'current' ? 'class-current border-l-emerald-500' :
                  status === 'past' ? 'class-completed border-l-dark-500' :
                  'class-upcoming border-l-dark-600'
                }`}
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-5">
                    <div className="text-center min-w-[90px]">
                      <p className="text-sm font-semibold text-white">{formatTime(cls.startTime)}</p>
                      <p className="text-xs text-dark-400">to {formatTime(cls.endTime)}</p>
                    </div>

                    <div className="w-px h-10 bg-dark-600" />

                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="font-semibold text-white">{cls.subject}</h3>
                        {status === 'current' && (
                          <span className="flex items-center gap-1.5 bg-emerald-500/20 text-emerald-400 text-xs font-semibold px-2.5 py-1 rounded-full">
                            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full live-pulse" /> NOW
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-sm text-dark-400">
                        <span className="flex items-center gap-1">
                          <HiOutlineAcademicCap className="w-3.5 h-3.5" />
                          {cls.teacherName || 'Teacher'}
                        </span>
                        <span className="flex items-center gap-1">
                          <HiOutlineLocationMarker className="w-3.5 h-3.5" />
                          {cls.room}
                        </span>
                      </div>
                      {cls.sessionStatus === 'cancelled' && (
                        <div className="mt-2 text-[11px] bg-red-500/10 text-red-400 px-3 py-1.5 rounded-lg border border-red-500/20 inline-block">
                          <span className="font-bold uppercase mr-2">Reason:</span>
                          {cls.cancellationReason || 'Class suspended by administrator'}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Attendance Status */}
                  <div>{getAttendanceBadge(cls.attendanceStatus)}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
