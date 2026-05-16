import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { HiOutlineCalendar, HiOutlineClock, HiOutlineUserGroup } from 'react-icons/hi';

const TeacherSchedule = () => {
  const [timetable, setTimetable] = useState([]);
  const [loading, setLoading] = useState(true);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const slots = [
    '10:00 - 11:00', '11:00 - 12:00', '12:00 - 13:00',
    '13:40 - 14:40', '14:40 - 15:40', '15:40 - 16:40'
  ];

  useEffect(() => {
    fetchSchedule();
  }, []);

  const fetchSchedule = async () => {
    try {
      const res = await api.get('/teacher/timetable/weekly');
      setTimetable(res.data);
    } catch (error) {
      toast.error('Failed to load schedule');
    } finally {
      setLoading(false);
    }
  };

  const grid = {};
  timetable.forEach(entry => {
    if (!grid[entry.dayOfWeek]) grid[entry.dayOfWeek] = {};
    grid[entry.dayOfWeek][entry.startTime] = entry;
  });

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="page-title">My Teaching Schedule</h1>
        <p className="text-dark-400 mt-1">Your weekly classes and session distribution</p>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-dark-800/50">
                <th className="px-6 py-4 text-left text-xs font-bold text-dark-400 uppercase tracking-widest border-b border-dark-700">Slot</th>
                {days.map((day) => (
                  <th key={day} className="px-6 py-4 text-center text-xs font-bold text-primary-400 uppercase tracking-widest border-b border-dark-700 border-l border-dark-700/50">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slots.map((time) => {
                const startTime = time.split(' - ')[0];
                return (
                  <tr key={time} className="hover:bg-dark-700/5 transition-colors">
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
                            <div className="p-4 rounded-xl bg-primary-500/10 border border-primary-500/20">
                              <p className="text-sm font-bold text-white leading-tight mb-1">
                                {entry.subject}
                              </p>
                              <div className="flex items-center gap-2 mb-2">
                                <span className="px-2 py-0.5 rounded bg-primary-500/20 text-[9px] text-primary-400 font-bold uppercase tracking-widest">
                                  {entry.branch}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-dark-800 text-[9px] text-dark-400 font-mono">
                                  {entry.room}
                                </span>
                                {entry.sessionStatus === 'cancelled' && (
                                  <span className="px-2 py-0.5 rounded bg-red-500/20 text-[9px] text-red-400 font-bold uppercase tracking-widest animate-pulse">
                                    Cancelled
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1 text-[10px] text-dark-400">
                                <HiOutlineUserGroup className="w-3 h-3" />
                                Branch: {entry.branch}
                              </div>
                            </div>
                          ) : (
                            <div className="h-full flex items-center justify-center text-dark-600 italic text-[10px]">
                              -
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
    </div>
  );
};

export default TeacherSchedule;
