import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { HiOutlineCalendar, HiOutlineClock, HiOutlineX } from 'react-icons/hi';

const WeeklyTimetable = () => {
  const [timetable, setTimetable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [subjectDetails, setSubjectDetails] = useState(null);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const slots = [
    '10:00 - 11:00', '11:00 - 12:00', '12:00 - 13:00',
    '13:40 - 14:40', '14:40 - 15:40', '15:40 - 16:40'
  ];

  useEffect(() => {
    fetchTimetable();
  }, []);

  const fetchTimetable = async () => {
    try {
      const res = await api.get('/student/timetable/weekly');
      setTimetable(res.data);
    } catch (error) {
      toast.error('Failed to load weekly schedule');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjectAttendance = async (subjectName) => {
    try {
      setSelectedSubject(subjectName);
      const res = await api.get(`/student/attendance/subject/${encodeURIComponent(subjectName)}`);
      setSubjectDetails(res.data);
    } catch (error) {
      toast.error('Failed to load subject analytics');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Group timetable by day and startTime
  const grid = {};
  timetable.forEach(entry => {
    if (!grid[entry.dayOfWeek]) grid[entry.dayOfWeek] = {};
    grid[entry.dayOfWeek][entry.startTime] = entry;
  });

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="page-title">Weekly Schedule</h1>
        <p className="text-dark-400 mt-1">Full academic grid for your branch</p>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-dark-800/50">
                <th className="px-6 py-4 text-left text-xs font-bold text-dark-400 uppercase tracking-widest border-b border-dark-700">Slot</th>
                {days.map((day, idx) => (
                  <th key={day} className="px-6 py-4 text-center text-xs font-bold text-primary-400 uppercase tracking-widest border-b border-dark-700 border-l border-dark-700/50">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slots.map((time, sIdx) => {
                const startTime = time.split(' - ')[0];
                return (
                  <tr key={time} className="hover:bg-dark-700/10 transition-colors">
                    <td className="px-6 py-8 border-b border-dark-700 text-sm font-mono text-dark-300">
                      <div className="flex items-center gap-2">
                        <HiOutlineClock className="w-4 h-4" />
                        {time}
                      </div>
                    </td>
                    {days.map((_, dIdx) => {
                      const entry = grid[dIdx + 1]?.[startTime];
                      return (
                        <td key={dIdx} className="p-2 border-b border-dark-700 border-l border-dark-700/50 min-w-[160px]">
                          {entry ? (
                            <button
                              onClick={() => fetchSubjectAttendance(entry.subject)}
                              className="w-full h-full p-4 rounded-xl bg-primary-500/5 border border-primary-500/10 hover:bg-primary-500/10 hover:border-primary-500/30 transition-all text-left group"
                            >
                              <p className="text-sm font-bold text-white group-hover:text-primary-400 transition-colors leading-tight mb-1">
                                {entry.subject}
                              </p>
                              <p className="text-[10px] text-dark-400 uppercase tracking-wider mb-2">
                                {entry.teacherName}
                              </p>
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded bg-dark-800 text-[9px] text-dark-300 font-mono">
                                  {entry.room}
                                </span>
                                {entry.sessionStatus === 'cancelled' && (
                                  <span className="px-2 py-0.5 rounded bg-red-500/20 text-[9px] text-red-400 font-bold uppercase tracking-widest animate-pulse">
                                    Cancelled
                                  </span>
                                )}
                              </div>
                            </button>
                          ) : (
                            <div className="h-full flex items-center justify-center text-dark-600 italic text-[10px]">
                              Free Slot
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Subject Details Modal */}
      {selectedSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-950/80 backdrop-blur-sm">
          <div className="glass-card w-full max-w-lg p-8 animate-scale-in">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white mb-1">{selectedSubject}</h2>
                <p className="text-dark-400">Personal Attendance Performance</p>
              </div>
              <button 
                onClick={() => setSelectedSubject(null)}
                className="p-2 hover:bg-dark-700 rounded-lg transition-colors"
              >
                <HiOutlineX className="w-6 h-6 text-dark-400" />
              </button>
            </div>

            {subjectDetails ? (
              <div className="space-y-8">
                <div className="grid grid-cols-3 gap-4">
                   <div className="stat-card">
                      <p className="text-dark-400 text-[10px] uppercase">Total</p>
                      <p className="text-xl font-bold text-white">{subjectDetails.total}</p>
                   </div>
                   <div className="stat-card">
                      <p className="text-dark-400 text-[10px] uppercase">Present</p>
                      <p className="text-xl font-bold text-emerald-400">{subjectDetails.present}</p>
                   </div>
                   <div className="stat-card">
                      <p className="text-dark-400 text-[10px] uppercase">Attendance</p>
                      <p className={`text-xl font-bold ${
                        subjectDetails.percentage >= 75 ? 'text-emerald-400' : 
                        subjectDetails.percentage >= 60 ? 'text-amber-400' : 'text-red-400'
                      }`}>
                        {subjectDetails.percentage}%
                      </p>
                   </div>
                </div>

                <div>
                   <h3 className="text-sm font-semibold text-white mb-4">Recent Session History</h3>
                   <div className="space-y-2">
                      {subjectDetails.records.length > 0 ? subjectDetails.records.map((r, i) => (
                        <div key={i} className="flex items-center justify-between p-3 bg-dark-800/50 rounded-xl border border-dark-700/50">
                           <div className="flex flex-col">
                              <span className="text-xs font-medium text-white">{new Date(r.date).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' })}</span>
                              <span className="text-[10px] text-dark-400 font-mono">{r.startTime} - {r.endTime}</span>
                           </div>
                           <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                              r.status === 'present' ? 'bg-emerald-500/10 text-emerald-400' :
                              r.status === 'event' ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'
                           }`}>
                              {r.status}
                           </span>
                        </div>
                      )) : (
                        <p className="text-center text-dark-500 text-sm italic py-4">No completed sessions yet</p>
                      )}
                   </div>
                </div>
              </div>
            ) : (
              <div className="p-12 text-center">Loading...</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default WeeklyTimetable;
