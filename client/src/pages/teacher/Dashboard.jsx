import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { 
  HiOutlineClock, HiOutlineLocationMarker, HiOutlineAcademicCap, 
  HiOutlineUserGroup, HiOutlinePlay, HiOutlineCheckCircle, 
  HiOutlineXCircle 
} from 'react-icons/hi';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const TeacherDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [classes, setClasses] = useState([]);
  const [dayOfWeek, setDayOfWeek] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    fetchTimetable();
    const timer = setInterval(() => setCurrentTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const fetchTimetable = async () => {
    try {
      const res = await api.get('/teacher/timetable/today');
      setClasses(res.data.classes);
      setDayOfWeek(res.data.dayOfWeek);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load timetable');
    } finally {
      setLoading(false);
    }
  };

  const getClassStatus = (cls) => {
    const now = currentTime;
    const [startH, startM] = cls.startTime.split(':').map(Number);
    const [endH, endM] = cls.endTime.split(':').map(Number);

    const start = new Date();
    start.setHours(startH, startM, 0, 0);
    const end = new Date();
    end.setHours(endH, endM, 0, 0);

    if (cls.sessionStatus === 'cancelled') return 'cancelled';
    if (cls.sessionStatus === 'completed') return 'completed';
    if (now >= start && now <= end) return 'current';
    if (now > end) return 'past';
    return 'upcoming';
  };

  const isEditWindowOpen = (createdAt) => {
    if (!createdAt) return false;
    const start = new Date(createdAt).getTime();
    const now = Date.now();
    return (now - start) < (24 * 60 * 60 * 1000); // 24 hours
  };

  const handleTakeAttendance = (cls) => {
    navigate(`/teacher/session/${cls.id}`);
  };

  const formatTime = (time) => {
    const [h, m] = time.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 || 12;
    return `${displayH}:${String(m).padStart(2, '0')} ${ampm}`;
  };

  const getDayName = (day) => DAYS[day] || 'Weekend';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const isWeekend = dayOfWeek === 0;

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="page-title text-2xl font-bold">Good {currentTime.getHours() < 12 ? 'Morning' : currentTime.getHours() < 17 ? 'Afternoon' : 'Evening'}, {user?.name?.split(' ').pop()}!</h1>
          <p className="text-dark-400 mt-1">Class Management & Real-time Attendance Control</p>
          <div className="mt-2 flex gap-4 text-[10px] font-bold uppercase tracking-widest text-dark-500">
             <span className="bg-dark-800 px-2 py-1 rounded border border-dark-700">Role: Teacher</span>
             <span className="bg-dark-800 px-2 py-1 rounded border border-dark-700">Today: {getDayName(dayOfWeek)}</span>
             <span className="bg-dark-800 px-2 py-1 rounded border border-dark-700">Branch: {user?.branch}</span>
          </div>
        </div>
        <div className="glass-card px-4 py-2 flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Server Active</span>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="stat-card">
          <p className="text-dark-400 text-sm">Today's Classes</p>
          <p className="text-2xl font-bold text-white">{classes.length}</p>
        </div>
        <div className="stat-card">
          <p className="text-dark-400 text-sm">Completed</p>
          <p className="text-2xl font-bold text-emerald-400">
            {classes.filter(c => c.sessionStatus === 'completed').length}
          </p>
        </div>
        <div className="stat-card">
          <p className="text-dark-400 text-sm">Current Time</p>
          <p className="text-2xl font-bold text-primary-400">
            {currentTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>

      {/* Today's Timetable */}
      <div className="mb-4">
        <h2 className="section-title flex items-center gap-2">
          <HiOutlineClock className="w-5 h-5 text-primary-400" />
          Today's Schedule
        </h2>
      </div>

      {isWeekend ? (
        <div className="glass-card p-12 text-center">
          <p className="text-4xl mb-4">🎉</p>
          <p className="text-xl font-semibold text-white mb-2">It's the Weekend!</p>
          <p className="text-dark-400">No classes scheduled today. Enjoy your day off!</p>
        </div>
      ) : classes.length === 0 ? (
        <div className="glass-card p-12 text-center border-2 border-dashed border-dark-700">
          <p className="text-4xl mb-4">📚</p>
          <p className="text-xl font-semibold text-white mb-2">No Classes Today</p>
          <p className="text-dark-400">You don't have any classes scheduled for {getDayName(dayOfWeek)}.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {classes.map((cls, index) => {
            const status = getClassStatus(cls);
            return (
              <div
                key={cls.id}
                className={`glass-card p-6 border-l-4 transition-all duration-500 ${
                  cls.sessionStatus === 'cancelled' ? 'border-l-red-500 opacity-80' :
                  cls.sessionStatus === 'active' ? 'border-l-primary-500 shadow-lg shadow-primary-500/10' :
                  status === 'current' ? 'class-current border-l-primary-500' :
                  cls.sessionStatus === 'completed' ? 'class-completed border-l-emerald-500' :
                  status === 'past' ? 'class-completed border-l-dark-500' :
                  'class-upcoming border-l-dark-600'
                }`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-6">
                    <div className="text-center min-w-[100px]">
                      <p className="text-sm font-semibold text-white">{formatTime(cls.startTime)}</p>
                      <p className="text-xs text-dark-400">to {formatTime(cls.endTime)}</p>
                    </div>

                    <div className="w-px h-12 bg-dark-600" />

                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="font-semibold text-white text-lg">{cls.subject}</h3>
                        {cls.sessionStatus === 'active' && (
                          <span className="flex items-center gap-1.5 bg-primary-500/20 text-primary-400 text-xs font-semibold px-2.5 py-1 rounded-full">
                            <span className="w-1.5 h-1.5 bg-primary-400 rounded-full animate-pulse" />
                            SESSION ACTIVE
                          </span>
                        )}
                        {cls.sessionStatus === 'completed' && (
                          <span className="flex items-center gap-1 text-emerald-400 text-xs font-semibold">
                            <HiOutlineCheckCircle className="w-4 h-4" />
                            Done
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-sm text-dark-400">
                        <span className="flex items-center gap-1">
                          <HiOutlineLocationMarker className="w-3.5 h-3.5" />
                          {cls.room}
                        </span>
                        <span className="flex items-center gap-1">
                           <HiOutlineUserGroup className="w-3.5 h-3.5" />
                           {cls.branch} Dept
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    {cls.sessionStatus === 'active' ? (
                      <button
                        onClick={() => navigate(`/teacher/session/${cls.id}`)}
                        className="btn-success flex items-center gap-2 border-2 border-primary-500 shadow-xl"
                      >
                        <HiOutlinePlay className="w-5 h-5" />
                        Resume Session
                      </button>
                    ) : cls.sessionStatus === 'completed' ? (
                      <div className="flex flex-col items-end gap-2">
                        <span className="badge-safe">✓ Attendance Taken</span>
                        {isEditWindowOpen(cls.sessionCreatedAt) ? (
                          <button
                            onClick={() => handleTakeAttendance(cls)}
                            className="text-xs bg-primary-500/10 text-primary-400 px-3 py-1.5 rounded-lg border border-primary-500/20 hover:bg-primary-500/20 transition-all flex items-center gap-1.5"
                          >
                            <HiOutlineClock className="w-3.5 h-3.5" />
                            Modify (24h left)
                          </button>
                        ) : (
                          <span className="text-[10px] text-dark-500 italic uppercase">Records Locked</span>
                        )}
                      </div>
                    ) : cls.sessionStatus === 'cancelled' ? (
                      <div className="flex flex-col items-end gap-1">
                        <span className="badge-danger flex items-center gap-1.5">
                          <HiOutlineXCircle className="w-4 h-4" /> Cancelled
                        </span>
                        {cls.cancellationReason && (
                          <span className="text-[10px] text-red-400/60 max-w-[120px] text-right italic leading-tight">
                            Reason: {cls.cancellationReason}
                          </span>
                        )}
                      </div>
                    ) : (
                      <button
                        onClick={() => handleTakeAttendance(cls)}
                        className={`flex items-center gap-2 ${status === 'current' ? 'btn-primary' : 'btn-secondary'}`}
                      >
                        <HiOutlinePlay className="w-5 h-5" />
                        {status === 'current' ? 'Start Session' : 'Take Attendance'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TeacherDashboard;
