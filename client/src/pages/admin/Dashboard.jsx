import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import {
  HiOutlineUserGroup, HiOutlineAcademicCap, HiOutlineChartBar,
  HiOutlineExclamationCircle, HiOutlineArrowRight, HiOutlineShieldCheck,
  HiOutlineClipboardList, HiOutlineSearch
} from 'react-icons/hi';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchOverview();
  }, []);

  const fetchOverview = async () => {
    try {
      const [overviewRes, logsRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/logs')
      ]);
      setData(overviewRes.data);
      setLogs(logsRes.data.logs);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getBranchColor = (branch) => {
    const colors = {
      CSE: '#6366f1', ECE: '#8b5cf6', EEE: '#f59e0b',
      MECH: '#ef4444', CIVIL: '#22c55e',
    };
    return colors[branch] || '#94a3b8';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  const totalDanger = data.branchStats.reduce((a, b) => a + b.dangerCount, 0);
  const totalWarning = data.branchStats.reduce((a, b) => a + b.warningCount, 0);

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="page-title">Admin Dashboard</h1>
        <p className="text-dark-400 mt-1">Overview of attendance across all branches</p>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="stat-card bg-gradient-to-br from-primary-500/10 to-primary-600/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-500/20 flex items-center justify-center">
              <HiOutlineUserGroup className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <p className="text-dark-400 text-xs">Total Students</p>
              <p className="text-2xl font-bold text-white">{data.totalStudents}</p>
            </div>
          </div>
        </div>
        <div className="stat-card bg-gradient-to-br from-blue-500/10 to-blue-600/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
              <HiOutlineAcademicCap className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <p className="text-dark-400 text-xs">Total Teachers</p>
              <p className="text-2xl font-bold text-white">{data.totalTeachers}</p>
            </div>
          </div>
        </div>
        <div className="stat-card bg-gradient-to-br from-emerald-500/10 to-emerald-600/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
              <HiOutlineChartBar className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-dark-400 text-xs">Avg Attendance</p>
              <p className="text-2xl font-bold text-emerald-400">{data.overallAvg}%</p>
            </div>
          </div>
        </div>
        <div className="stat-card bg-gradient-to-br from-red-500/10 to-red-600/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center">
              <HiOutlineExclamationCircle className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <p className="text-dark-400 text-xs">Danger Zone</p>
              <p className="text-2xl font-bold text-red-400">{totalDanger}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Branch-wise Chart */}
      <div className="glass-card p-6 mb-8">
        <h2 className="section-title flex items-center gap-2 mb-6">
          <HiOutlineChartBar className="w-5 h-5 text-primary-400" />
          Branch-wise Average Attendance
        </h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data.branchStats} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="branch" tick={{ fill: '#94a3b8', fontSize: 14, fontWeight: 600 }} />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} domain={[0, 100]} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '12px',
                color: '#e2e8f0',
              }}
              formatter={(value) => [`${value}%`, 'Avg Attendance']}
            />
            <Bar dataKey="avgPercentage" radius={[8, 8, 0, 0]} barSize={50}>
              {data.branchStats.map((entry, index) => (
                <Cell key={index} fill={getBranchColor(entry.branch)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Branch Cards */}
      <h2 className="section-title flex items-center gap-2 mb-4">
        <HiOutlineShieldCheck className="w-5 h-5 text-primary-400" />
        Branch Details
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.branchStats.map((branch) => (
          <div
            key={branch.branch}
            className="glass-card-hover p-6 cursor-pointer group"
            onClick={() => navigate(`/admin/branch/${branch.branch}`)}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${getBranchColor(branch.branch)}20` }}
                >
                  <span className="text-lg font-bold" style={{ color: getBranchColor(branch.branch) }}>
                    {branch.branch.charAt(0)}
                  </span>
                </div>
                <div>
                  <h3 className="font-semibold text-white">{branch.branch}</h3>
                  <p className="text-xs text-dark-400">{branch.studentCount} students</p>
                </div>
              </div>
              <HiOutlineArrowRight className="w-5 h-5 text-dark-500 group-hover:text-primary-400 transition-colors" />
            </div>

            {/* Attendance bar */}
            <div className="mb-4">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-dark-400">Avg Attendance</span>
                <span className="font-semibold" style={{ color: getBranchColor(branch.branch) }}>
                  {branch.avgPercentage}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-dark-700 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${branch.avgPercentage}%`, backgroundColor: getBranchColor(branch.branch) }}
                />
              </div>
            </div>

            {/* Zone breakdown */}
            <div className="flex gap-3 text-xs">
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-2 h-2 bg-emerald-500 rounded-full" /> {branch.safeCount} Safe
              </span>
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-2 h-2 bg-amber-500 rounded-full" /> {branch.warningCount} Warning
              </span>
              <span className="flex items-center gap-1 text-red-400">
                <span className="w-2 h-2 bg-red-500 rounded-full" /> {branch.dangerCount} Danger
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Alert: Danger Zone Students */}
      {totalDanger > 0 && (
        <div className="mt-8 glass-card p-6 border border-red-500/20 bg-gradient-to-r from-red-500/5 to-transparent">
          <div className="flex items-center gap-3 mb-2">
            <HiOutlineExclamationCircle className="w-6 h-6 text-red-400" />
            <h2 className="text-lg font-semibold text-red-400">Attention Required</h2>
          </div>
          <p className="text-dark-300 text-sm">
            <strong className="text-red-400">{totalDanger} students</strong> are in the danger zone (&lt;60% attendance) and{' '}
            <strong className="text-amber-400">{totalWarning} students</strong> are in the warning zone (60-74%).
            Click on a branch above to see the detailed breakdown.
          </p>
        </div>
      )}
      {/* Audit Logs Section */}
      <div className="mt-8">
        <h2 className="section-title flex items-center gap-2 mb-4">
          <HiOutlineClipboardList className="w-5 h-5 text-primary-400" />
          Live System Audit Log
        </h2>
        <div className="glass-card overflow-hidden">
          <div className="max-h-[400px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-dark-800/80 sticky top-0 backdrop-blur-md">
                <tr>
                  <th className="text-left px-6 py-3 text-dark-400 font-medium">Time</th>
                  <th className="text-left px-6 py-3 text-dark-400 font-medium">User</th>
                  <th className="text-left px-6 py-3 text-dark-400 font-medium">Action</th>
                  <th className="text-left px-6 py-3 text-dark-400 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-700/30">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-dark-700/20 transition-colors">
                    <td className="px-6 py-4 text-dark-300 font-mono text-[11px]">
                      {new Date(log.created_at).toLocaleString('en-IN', {
                        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                      })}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-white font-medium">{log.userName}</span>
                        <span className="text-[10px] text-primary-400 uppercase tracking-wider font-bold">{log.userRole}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.action === 'MANUAL_ATTENDANCE_EDIT' 
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' 
                          : 'bg-primary-500/10 text-primary-400 border border-primary-500/20'
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-dark-300 text-[11px]">
                      {log.details}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan="4" className="px-6 py-12 text-center text-dark-500 italic">
                      No system logs available yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
