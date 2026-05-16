import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { HiOutlineChartBar, HiOutlineAcademicCap, HiOutlineShieldCheck } from 'react-icons/hi';

const MyAttendance = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAttendance();
  }, []);

  const fetchAttendance = async () => {
    try {
      const res = await api.get('/student/attendance');
      setData(res.data);
    } catch (error) {
      toast.error('Failed to load attendance data');
    } finally {
      setLoading(false);
    }
  };

  const getZoneConfig = (zone) => {
    switch (zone) {
      case 'safe':
        return { color: '#22c55e', bg: 'from-emerald-500/10 to-emerald-600/5', border: 'border-emerald-500/30', label: 'SAFE ZONE', emoji: '✅', desc: 'You are maintaining good attendance. Keep it up!' };
      case 'warning':
        return { color: '#f59e0b', bg: 'from-amber-500/10 to-amber-600/5', border: 'border-amber-500/30', label: 'WARNING ZONE', emoji: '⚠️', desc: 'Your attendance is below 75%. Try to attend more classes.' };
      case 'danger':
        return { color: '#ef4444', bg: 'from-red-500/10 to-red-600/5', border: 'border-red-500/30', label: 'DANGER ZONE', emoji: '🚨', desc: 'Your attendance is critically low. Immediate improvement needed!' };
      default:
        return { color: '#94a3b8', bg: 'from-dark-700/50 to-dark-800/50', border: 'border-dark-600', label: 'N/A', emoji: '📊', desc: '' };
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  const { overall, subjectWise, last30Days } = data;
  const zoneConfig = getZoneConfig(overall.zone);

  const pieData = [
    { name: 'Present', value: overall.presentCount, color: '#22c55e' },
    { name: 'Absent', value: overall.absentCount, color: '#ef4444' },
  ];

  const subjectChartData = subjectWise.map(s => ({
    ...s,
    fill: s.percentage >= 75 ? '#22c55e' : s.percentage >= 60 ? '#f59e0b' : '#ef4444',
  }));

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="page-title">My Attendance</h1>
        <p className="text-dark-400 mt-1">{user.name} • {user.rollNo} • {user.branch}</p>
      </div>

      {/* Zone Status Banner */}
      <div className={`glass-card p-6 mb-8 bg-gradient-to-r ${zoneConfig.bg} border ${zoneConfig.border} animate-fade-in`}>
        <div className="flex items-center gap-4">
          <div className="text-4xl">{zoneConfig.emoji}</div>
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: zoneConfig.color }}>{zoneConfig.label}</p>
            <p className="text-sm text-dark-300 mt-1">{zoneConfig.desc}</p>
          </div>
          <div className="text-right">
            <p className="text-4xl font-bold" style={{ color: zoneConfig.color }}>{overall.percentage}%</p>
            <p className="text-xs text-dark-400">Overall Attendance</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="stat-card">
          <p className="text-dark-400 text-sm">Total Classes</p>
          <p className="text-3xl font-bold text-white">{overall.totalClasses}</p>
        </div>
        <div className="stat-card border-l-4 border-l-emerald-500">
          <p className="text-dark-400 text-sm">Present</p>
          <p className="text-3xl font-bold text-emerald-400">{overall.presentCount}</p>
        </div>
        <div className="stat-card border-l-4 border-l-red-500">
          <p className="text-dark-400 text-sm">Absent</p>
          <p className="text-3xl font-bold text-red-400">{overall.absentCount}</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Pie Chart */}
        <div className="glass-card p-6">
          <h2 className="section-title mb-4">Overall Distribution</h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={95}
                paddingAngle={5}
                stroke="none"
              >
                {pieData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  color: '#e2e8f0',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-6 mt-2">
            {pieData.map((entry) => (
              <div key={entry.name} className="flex items-center gap-2 text-sm">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                <span className="text-dark-300">{entry.name}: {entry.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Subject Bar Chart */}
        <div className="glass-card p-6">
          <h2 className="section-title mb-4">Subject-wise Attendance</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={subjectChartData} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis
                type="category"
                dataKey="subject"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                width={120}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  color: '#e2e8f0',
                }}
                formatter={(value) => [`${value}%`]}
              />
              <Bar dataKey="percentage" radius={[0, 6, 6, 0]} barSize={20}>
                {subjectChartData.map((entry, index) => (
                  <Cell key={index} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Subject Table */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-dark-700/50">
          <h2 className="section-title flex items-center gap-2">
            <HiOutlineAcademicCap className="w-5 h-5 text-emerald-400" />
            Subject-wise Breakdown
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="table-header">
                <th className="text-left px-6 py-3">Subject</th>
                <th className="text-center px-6 py-3">Total</th>
                <th className="text-center px-6 py-3">Present</th>
                <th className="text-center px-6 py-3">Absent</th>
                <th className="text-center px-6 py-3">Percentage</th>
                <th className="text-center px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {subjectWise.map(subject => {
                const zone = subject.percentage >= 75 ? 'safe' : subject.percentage >= 60 ? 'warning' : 'danger';
                const color = zone === 'safe' ? '#22c55e' : zone === 'warning' ? '#f59e0b' : '#ef4444';
                return (
                  <tr key={subject.subject} className="table-row">
                    <td className="px-6 py-4 text-sm font-medium text-white">{subject.subject}</td>
                    <td className="px-6 py-4 text-sm text-center text-dark-300">{subject.total}</td>
                    <td className="px-6 py-4 text-sm text-center text-emerald-400">{subject.present}</td>
                    <td className="px-6 py-4 text-sm text-center text-red-400">{subject.absent}</td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-16 h-2 bg-dark-700 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${subject.percentage}%`, backgroundColor: color }}
                          />
                        </div>
                        <span className="text-sm font-semibold" style={{ color }}>{subject.percentage}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={zone === 'safe' ? 'badge-safe' : zone === 'warning' ? 'badge-warning' : 'badge-danger'}>
                        {zone === 'safe' ? 'Safe' : zone === 'warning' ? 'Warning' : 'Danger'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Calendar Heatmap (last 30 days) */}
      <div className="glass-card p-6 mt-6">
        <h2 className="section-title flex items-center gap-2 mb-4">
          <HiOutlineChartBar className="w-5 h-5 text-emerald-400" />
          Last 30 Days Activity
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {last30Days.map((day, index) => {
            const isWeekend = day.day === 0 || day.day === 6;
            let color = 'bg-dark-700/30'; // No classes
            if (!isWeekend && day.total > 0) {
              const ratio = day.present / day.total;
              if (ratio >= 0.75) color = 'bg-emerald-500';
              else if (ratio >= 0.5) color = 'bg-amber-500';
              else if (ratio > 0) color = 'bg-red-500';
              else color = 'bg-red-500/30';
            }
            return (
              <div
                key={index}
                className={`w-8 h-8 rounded-md ${color} transition-all hover:scale-110 cursor-default`}
                title={`${day.date}: ${day.present}/${day.total} classes attended`}
              />
            );
          })}
        </div>
        <div className="flex items-center gap-4 mt-3 text-xs text-dark-400">
          <span className="flex items-center gap-1"><span className="w-3 h-3 bg-emerald-500 rounded" /> All Present</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 bg-amber-500 rounded" /> Partial</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 bg-red-500 rounded" /> Mostly Absent</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 bg-dark-700/30 rounded" /> No Class / Weekend</span>
        </div>
      </div>
    </div>
  );
};

export default MyAttendance;
