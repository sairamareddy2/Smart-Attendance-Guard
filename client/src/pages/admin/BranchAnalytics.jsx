import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { HiOutlineUserGroup, HiOutlineChartBar, HiOutlineArrowLeft, HiOutlineEye } from 'react-icons/hi';

const BRANCHES = ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL'];

const BranchAnalytics = () => {
  const { branchName } = useParams();
  const navigate = useNavigate();
  const [selectedBranch, setSelectedBranch] = useState(branchName || 'CSE');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('rollNo');
  const [sortDir, setSortDir] = useState('asc');
  const [filterZone, setFilterZone] = useState('all');

  useEffect(() => {
    if (branchName) setSelectedBranch(branchName);
  }, [branchName]);

  useEffect(() => {
    fetchBranchData();
  }, [selectedBranch]);

  const fetchBranchData = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/branch/${selectedBranch}`);
      setData(res.data);
    } catch (error) {
      toast.error('Failed to load branch data');
    } finally {
      setLoading(false);
    }
  };

  const getBarColor = (pct) => {
    if (pct >= 75) return '#22c55e';
    if (pct >= 60) return '#f59e0b';
    return '#ef4444';
  };

  const getZoneBadge = (zone) => {
    switch (zone) {
      case 'safe': return <span className="badge-safe">Safe</span>;
      case 'warning': return <span className="badge-warning">Warning</span>;
      case 'danger': return <span className="badge-danger">Danger</span>;
      default: return null;
    }
  };

  const sortedStudents = data?.students
    ?.filter(s => filterZone === 'all' || s.zone === filterZone)
    ?.sort((a, b) => {
      let valA, valB;
      switch (sortBy) {
        case 'name': valA = a.name; valB = b.name; break;
        case 'percentage': valA = a.percentage; valB = b.percentage; break;
        default: valA = a.rollNo; valB = b.rollNo;
      }
      if (typeof valA === 'string') return sortDir === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      return sortDir === 'asc' ? valA - valB : valB - valA;
    }) || [];

  const zoneStats = {
    safe: data?.students?.filter(s => s.zone === 'safe').length || 0,
    warning: data?.students?.filter(s => s.zone === 'warning').length || 0,
    danger: data?.students?.filter(s => s.zone === 'danger').length || 0,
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
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => navigate('/admin/dashboard')} className="text-dark-400 hover:text-white transition-colors">
          <HiOutlineArrowLeft className="w-6 h-6" />
        </button>
        <div>
          <h1 className="page-title">Branch Analytics</h1>
          <p className="text-dark-400 mt-1">Detailed attendance analysis per branch</p>
        </div>
      </div>

      {/* Branch Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {BRANCHES.map(branch => (
          <button
            key={branch}
            onClick={() => { setSelectedBranch(branch); navigate(`/admin/branch/${branch}`, { replace: true }); }}
            className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
              selectedBranch === branch
                ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30 shadow-lg shadow-primary-500/10'
                : 'bg-dark-800 text-dark-300 hover:bg-dark-700 border border-transparent'
            }`}
          >
            {branch}
          </button>
        ))}
      </div>

      {/* Zone Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="stat-card cursor-pointer hover:border-dark-500 transition-all" onClick={() => setFilterZone('all')}>
          <p className="text-dark-400 text-sm">Total Students</p>
          <p className="text-2xl font-bold text-white">{data?.students?.length || 0}</p>
        </div>
        <div className="stat-card border-l-4 border-l-emerald-500 cursor-pointer hover:border-emerald-400 transition-all" onClick={() => setFilterZone('safe')}>
          <p className="text-dark-400 text-sm">Safe Zone</p>
          <p className="text-2xl font-bold text-emerald-400">{zoneStats.safe}</p>
        </div>
        <div className="stat-card border-l-4 border-l-amber-500 cursor-pointer hover:border-amber-400 transition-all" onClick={() => setFilterZone('warning')}>
          <p className="text-dark-400 text-sm">Warning Zone</p>
          <p className="text-2xl font-bold text-amber-400">{zoneStats.warning}</p>
        </div>
        <div className="stat-card border-l-4 border-l-red-500 cursor-pointer hover:border-red-400 transition-all" onClick={() => setFilterZone('danger')}>
          <p className="text-dark-400 text-sm">Danger Zone</p>
          <p className="text-2xl font-bold text-red-400">{zoneStats.danger}</p>
        </div>
      </div>

      {filterZone !== 'all' && (
        <div className="mb-4 flex items-center gap-2">
          <span className="text-sm text-dark-400">Filtering:</span>
          <span className={filterZone === 'safe' ? 'badge-safe' : filterZone === 'warning' ? 'badge-warning' : 'badge-danger'}>
            {filterZone} zone
          </span>
          <button onClick={() => setFilterZone('all')} className="text-xs text-dark-400 hover:text-white ml-2">
            Clear ×
          </button>
        </div>
      )}

      {/* Chart */}
      {sortedStudents.length > 0 && (
        <div className="glass-card p-6 mb-6">
          <h2 className="section-title flex items-center gap-2 mb-4">
            <HiOutlineChartBar className="w-5 h-5 text-primary-400" />
            Attendance Distribution — {selectedBranch}
          </h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={sortedStudents} margin={{ top: 5, right: 20, bottom: 60, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="rollNo" tick={{ fill: '#94a3b8', fontSize: 10 }} angle={-45} textAnchor="end" interval={0} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} domain={[0, 100]} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px', color: '#e2e8f0' }}
                formatter={(value) => [`${value}%`, 'Attendance']}
                labelFormatter={(label) => {
                  const s = sortedStudents.find(x => x.rollNo === label);
                  return s ? `${s.name} (${label})` : label;
                }}
              />
              <Bar dataKey="percentage" radius={[4, 4, 0, 0]}>
                {sortedStudents.map((entry, i) => (
                  <Cell key={i} fill={getBarColor(entry.percentage)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Student Table */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-dark-700/50 flex items-center justify-between flex-wrap gap-3">
          <h2 className="section-title flex items-center gap-2">
            <HiOutlineUserGroup className="w-5 h-5 text-primary-400" />
            Students — {selectedBranch} ({sortedStudents.length})
          </h2>
          <div className="flex gap-2 text-xs">
            {['rollNo', 'name', 'percentage'].map(f => (
              <button
                key={f}
                onClick={() => { setSortBy(f); setSortDir(prev => sortBy === f ? (prev === 'asc' ? 'desc' : 'asc') : 'asc'); }}
                className={`px-3 py-1 rounded-lg transition-all ${sortBy === f ? 'bg-primary-500/20 text-primary-400' : 'text-dark-400 hover:text-dark-200'}`}
              >
                {f === 'rollNo' ? 'Roll' : f === 'name' ? 'Name' : 'Att%'}
                {sortBy === f && (sortDir === 'asc' ? ' ↑' : ' ↓')}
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
                <th className="text-center px-6 py-3">Present</th>
                <th className="text-center px-6 py-3">Absent</th>
                <th className="text-center px-6 py-3">Total</th>
                <th className="text-center px-6 py-3">Percentage</th>
                <th className="text-center px-6 py-3">Zone</th>
                <th className="text-center px-6 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {sortedStudents.map(student => (
                <tr key={student._id} className="table-row">
                  <td className="px-6 py-3 text-sm font-mono text-dark-200">{student.rollNo}</td>
                  <td className="px-6 py-3 text-sm text-white font-medium">{student.name}</td>
                  <td className="px-6 py-3 text-sm text-center text-emerald-400">{student.presentCount}</td>
                  <td className="px-6 py-3 text-sm text-center text-red-400">{student.absentCount}</td>
                  <td className="px-6 py-3 text-sm text-center text-dark-300">{student.totalClasses}</td>
                  <td className="px-6 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-16 h-2 bg-dark-700 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${student.percentage}%`, backgroundColor: getBarColor(student.percentage) }} />
                      </div>
                      <span className="text-sm font-semibold" style={{ color: getBarColor(student.percentage) }}>{student.percentage}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-3 text-center">{getZoneBadge(student.zone)}</td>
                  <td className="px-6 py-3 text-center">
                    <button
                      onClick={() => navigate(`/admin/student/${student._id}`)}
                      className="text-primary-400 hover:text-primary-300 transition-colors"
                    >
                      <HiOutlineEye className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default BranchAnalytics;
