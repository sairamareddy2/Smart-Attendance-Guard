import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { HiOutlineChartBar, HiOutlineFilter, HiOutlineUserGroup, HiOutlineDownload } from 'react-icons/hi';

const TeacherAnalytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [sortBy, setSortBy] = useState('rollNo');
  const [sortDir, setSortDir] = useState('asc');

  useEffect(() => {
    fetchAnalytics();
  }, [selectedBranch]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedBranch) params.branch = selectedBranch;
      const res = await api.get('/teacher/analytics', { params });
      setData(res.data);
    } catch (error) {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get('/teacher/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Branch_Attendance_Report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Report downloaded successfully');
    } catch (error) {
      toast.error('Failed to export report');
    }
  };

  const getZoneBadge = (zone) => {
    switch (zone) {
      case 'safe': return <span className="badge-safe">Safe ≥75%</span>;
      case 'warning': return <span className="badge-warning">Warning 60-74%</span>;
      case 'danger': return <span className="badge-danger">Danger &lt;60%</span>;
      default: return null;
    }
  };

  const getBarColor = (percentage) => {
    if (percentage >= 75) return '#22c55e';
    if (percentage >= 60) return '#f59e0b';
    return '#ef4444';
  };

  const sortedStudents = data?.students?.slice().sort((a, b) => {
    let valA, valB;
    switch (sortBy) {
      case 'name': valA = a.name; valB = b.name; break;
      case 'percentage': valA = a.percentage; valB = b.percentage; break;
      case 'rollNo': default: valA = a.rollNo; valB = b.rollNo; break;
    }
    if (typeof valA === 'string') {
      return sortDir === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    return sortDir === 'asc' ? valA - valB : valB - valA;
  }) || [];

  const zoneStats = {
    safe: sortedStudents.filter(s => s.zone === 'safe').length,
    warning: sortedStudents.filter(s => s.zone === 'warning').length,
    danger: sortedStudents.filter(s => s.zone === 'danger').length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="page-title">Attendance Analytics</h1>
          <p className="text-dark-400 mt-1">Track student attendance across your classes</p>
        </div>
        <button 
          onClick={handleExport}
          className="btn-primary bg-emerald-600 hover:bg-emerald-500 flex items-center gap-2 shadow-lg shadow-emerald-500/20"
        >
          <HiOutlineDownload className="w-5 h-5" />
          Download Branch Report
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 mb-6">
        <div className="flex items-center gap-2">
          <HiOutlineFilter className="w-4 h-4 text-dark-400" />
          <span className="text-sm text-dark-400">Branch:</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setSelectedBranch('')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              !selectedBranch ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30' : 'bg-dark-800 text-dark-300 hover:bg-dark-700'
            }`}
          >
            All
          </button>
          {data?.branches?.map(branch => (
            <button
              key={branch}
              onClick={() => setSelectedBranch(branch)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                selectedBranch === branch ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30' : 'bg-dark-800 text-dark-300 hover:bg-dark-700'
              }`}
            >
              {branch}
            </button>
          ))}
        </div>
      </div>

      {/* Zone Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="stat-card">
          <p className="text-dark-400 text-sm">Total Students</p>
          <p className="text-2xl font-bold text-white">{sortedStudents.length}</p>
        </div>
        <div className="stat-card border-l-4 border-l-emerald-500">
          <p className="text-dark-400 text-sm">Safe Zone</p>
          <p className="text-2xl font-bold text-emerald-400">{zoneStats.safe}</p>
        </div>
        <div className="stat-card border-l-4 border-l-amber-500">
          <p className="text-dark-400 text-sm">Warning Zone</p>
          <p className="text-2xl font-bold text-amber-400">{zoneStats.warning}</p>
        </div>
        <div className="stat-card border-l-4 border-l-red-500">
          <p className="text-dark-400 text-sm">Danger Zone</p>
          <p className="text-2xl font-bold text-red-400">{zoneStats.danger}</p>
        </div>
      </div>

      {/* Chart */}
      {sortedStudents.length > 0 && (
        <div className="glass-card p-6 mb-8">
          <h2 className="section-title flex items-center gap-2 mb-6">
            <HiOutlineChartBar className="w-5 h-5 text-primary-400" />
            Attendance Distribution
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={sortedStudents} margin={{ top: 5, right: 20, bottom: 60, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis
                dataKey="rollNo"
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                angle={-45}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  color: '#e2e8f0',
                }}
                formatter={(value) => [`${value}%`, 'Attendance']}
                labelFormatter={(label) => {
                  const student = sortedStudents.find(s => s.rollNo === label);
                  return student ? `${student.name} (${label})` : label;
                }}
              />
              <Bar dataKey="percentage" radius={[4, 4, 0, 0]}>
                {sortedStudents.map((entry, index) => (
                  <Cell key={index} fill={getBarColor(entry.percentage)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Student Table */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-dark-700/50 flex items-center justify-between">
          <h2 className="section-title flex items-center gap-2">
            <HiOutlineUserGroup className="w-5 h-5 text-primary-400" />
            Student Details
          </h2>
          <div className="flex gap-2 text-xs">
            <span className="text-dark-400">Sort:</span>
            {['rollNo', 'name', 'percentage'].map(field => (
              <button
                key={field}
                onClick={() => { setSortBy(field); setSortDir(prev => sortBy === field ? (prev === 'asc' ? 'desc' : 'asc') : 'asc'); }}
                className={`px-3 py-1 rounded-lg transition-all ${
                  sortBy === field ? 'bg-primary-500/20 text-primary-400' : 'text-dark-400 hover:text-dark-200'
                }`}
              >
                {field === 'rollNo' ? 'Roll No' : field === 'name' ? 'Name' : 'Attendance'}
                {sortBy === field && (sortDir === 'asc' ? ' ↑' : ' ↓')}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="table-header">
                <th className="text-left px-6 py-3">Roll No</th>
                <th className="text-left px-6 py-3">Name</th>
                <th className="text-left px-6 py-3">Branch</th>
                <th className="text-center px-6 py-3">Present</th>
                <th className="text-center px-6 py-3">Absent</th>
                <th className="text-center px-6 py-3">Total</th>
                <th className="text-center px-6 py-3">Percentage</th>
                <th className="text-center px-6 py-3">Zone</th>
              </tr>
            </thead>
            <tbody>
              {sortedStudents.map(student => (
                <tr key={student.id} className="table-row">
                  <td className="px-6 py-4 text-sm font-mono text-dark-200">{student.rollNo}</td>
                  <td className="px-6 py-4 text-sm text-white font-medium">{student.name}</td>
                  <td className="px-6 py-4 text-sm text-dark-300">{student.branch}</td>
                  <td className="px-6 py-4 text-sm text-center text-emerald-400">{student.presentCount}</td>
                  <td className="px-6 py-4 text-sm text-center text-red-400">{student.absentCount}</td>
                  <td className="px-6 py-4 text-sm text-center text-dark-300">{student.totalClasses}</td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-20 h-2 bg-dark-700 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${student.percentage}%`,
                            backgroundColor: getBarColor(student.percentage),
                          }}
                        />
                      </div>
                      <span className="text-sm font-semibold" style={{ color: getBarColor(student.percentage) }}>
                        {student.percentage}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">{getZoneBadge(student.zone)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TeacherAnalytics;
