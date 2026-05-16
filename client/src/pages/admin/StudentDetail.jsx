import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { HiOutlineArrowLeft, HiOutlineSearch, HiOutlineUser, HiOutlineAcademicCap } from 'react-icons/hi';

const StudentDetail = () => {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [studentData, setStudentData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (studentId) {
      fetchStudentDetail(studentId);
    }
  }, [studentId]);

  const fetchStudentDetail = async (id) => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/student/${id}`);
      setStudentData(res.data);
    } catch (error) {
      toast.error('Failed to load student details');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    try {
      setSearching(true);
      const res = await api.get(`/admin/students/search?q=${searchQuery}`);
      setSearchResults(res.data.students);
    } catch (error) {
      toast.error('Search failed');
    } finally {
      setSearching(false);
    }
  };

  const getBarColor = (pct) => {
    if (pct >= 75) return '#22c55e';
    if (pct >= 60) return '#f59e0b';
    return '#ef4444';
  };

  const getZoneConfig = (zone) => {
    switch (zone) {
      case 'safe': return { color: '#22c55e', label: 'SAFE', emoji: '✅', bg: 'from-emerald-500/10', border: 'border-emerald-500/30' };
      case 'warning': return { color: '#f59e0b', label: 'WARNING', emoji: '⚠️', bg: 'from-amber-500/10', border: 'border-amber-500/30' };
      case 'danger': return { color: '#ef4444', label: 'DANGER', emoji: '🚨', bg: 'from-red-500/10', border: 'border-red-500/30' };
      default: return { color: '#94a3b8', label: 'N/A', emoji: '📊', bg: 'from-dark-500/10', border: 'border-dark-500/30' };
    }
  };

  // If no studentId, show search interface
  if (!studentId) {
    return (
      <div className="animate-fade-in max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="page-title">Student Search</h1>
          <p className="text-dark-400 mt-1">Search for a student by name, roll number, or username</p>
        </div>

        {/* Search Bar */}
        <div className="glass-card p-6 mb-6">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <HiOutlineSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="input-field pl-12"
                placeholder="Search by name, roll no, or username..."
              />
            </div>
            <button onClick={handleSearch} disabled={searching} className="btn-primary">
              {searching ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : 'Search'}
            </button>
          </div>
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="space-y-3">
            {searchResults.map(student => (
              <div
                key={student._id}
                className="glass-card-hover p-4 cursor-pointer flex items-center justify-between"
                onClick={() => navigate(`/admin/student/${student._id}`)}
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary-500/20 flex items-center justify-center">
                    <HiOutlineUser className="w-5 h-5 text-primary-400" />
                  </div>
                  <div>
                    <p className="font-medium text-white">{student.name}</p>
                    <p className="text-sm text-dark-400">{student.rollNo} • {student.branch}</p>
                  </div>
                </div>
                <span className="text-primary-400 text-sm">View →</span>
              </div>
            ))}
          </div>
        )}

        {searchResults.length === 0 && searchQuery && !searching && (
          <div className="glass-card p-8 text-center">
            <p className="text-dark-400">No students found for "{searchQuery}"</p>
          </div>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!studentData) return null;

  const { student, overall, subjectWise, recentRecords } = studentData;
  const zone = getZoneConfig(overall.zone);

  return (
    <div className="animate-fade-in">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => navigate(-1)} className="text-dark-400 hover:text-white transition-colors">
          <HiOutlineArrowLeft className="w-6 h-6" />
        </button>
        <div>
          <h1 className="page-title">Student Profile</h1>
          <p className="text-dark-400 mt-1">Detailed attendance analysis</p>
        </div>
      </div>

      {/* Student Info Card */}
      <div className={`glass-card p-6 mb-6 bg-gradient-to-r ${zone.bg} to-transparent border ${zone.border}`}>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500/30 to-purple-500/30 flex items-center justify-center text-2xl">
              🎓
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{student.name}</h2>
              <div className="flex items-center gap-3 text-sm text-dark-400 mt-1">
                <span>{student.rollNo}</span>
                <span>•</span>
                <span>{student.branch}</span>
                <span>•</span>
                <span>{student.email}</span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <p className="text-4xl font-bold" style={{ color: zone.color }}>{overall.percentage}%</p>
            <p className="text-xs font-semibold uppercase tracking-wider mt-1" style={{ color: zone.color }}>
              {zone.emoji} {zone.label} ZONE
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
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

      {/* Subject Chart */}
      <div className="glass-card p-6 mb-6">
        <h2 className="section-title flex items-center gap-2 mb-4">
          <HiOutlineAcademicCap className="w-5 h-5 text-primary-400" />
          Subject-wise Attendance
        </h2>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={subjectWise} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
            <XAxis type="number" domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 12 }} />
            <YAxis type="category" dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 11 }} width={120} />
            <Tooltip
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px', color: '#e2e8f0' }}
              formatter={(value) => [`${value}%`]}
            />
            <Bar dataKey="percentage" radius={[0, 6, 6, 0]} barSize={20}>
              {subjectWise.map((entry, i) => (
                <Cell key={i} fill={getBarColor(entry.percentage)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Recent Records */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-dark-700/50">
          <h2 className="section-title">Recent Attendance Records</h2>
        </div>
        <div className="overflow-x-auto max-h-96">
          <table className="w-full">
            <thead className="sticky top-0">
              <tr className="table-header">
                <th className="text-left px-6 py-3">Date</th>
                <th className="text-left px-6 py-3">Subject</th>
                <th className="text-center px-6 py-3">Status</th>
                <th className="text-left px-6 py-3">Reason</th>
              </tr>
            </thead>
            <tbody>
              {recentRecords.map((record, i) => (
                <tr key={i} className="table-row">
                  <td className="px-6 py-3 text-sm text-dark-200">{record.date}</td>
                  <td className="px-6 py-3 text-sm text-white">{record.subject}</td>
                  <td className="px-6 py-3 text-center">
                    {record.status === 'present' && <span className="badge-safe">Present</span>}
                    {record.status === 'absent' && <span className="badge-danger">Absent</span>}
                    {record.status === 'event' && <span className="badge-warning">Event</span>}
                  </td>
                  <td className="px-6 py-3 text-sm text-dark-400">{record.eventReason || '—'}</td>
                </tr>
              ))}
              {recentRecords.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-dark-400">No records found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StudentDetail;
