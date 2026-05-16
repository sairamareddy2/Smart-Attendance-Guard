import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { 
  HiOutlineUserGroup, HiOutlineCalendar, HiOutlineClipboardList, 
  HiOutlineRefresh, HiOutlineChartBar, HiOutlineTable, HiOutlineSearch,
  HiOutlineShieldCheck, HiOutlinePencilAlt, HiOutlineTrash, HiOutlineX,
  HiOutlineFilter
} from 'react-icons/hi';

const DatabaseViewer = () => {
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState(null);
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Timetable Filter State
  const [selectedBranch, setSelectedBranch] = useState('CSE');
  
  // Edit Modal State
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({});

  useEffect(() => {
    loadTabData();
  }, [tab]);

  const loadTabData = async () => {
    try {
      setLoading(true);
      if (tab === 'overview') {
        const res = await api.get('/admin/management-summary');
        setStats(res.data);
      } else if (tab === 'attendance') {
        const res = await api.get('/admin/analytics/global');
        setAnalytics(res.data);
      } else {
        const res = await api.get(`/admin/db/${tab}`);
        setData(res.data);
      }
    } catch (error) {
      toast.error(`Failed to load ${tab}`);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setEditForm({ ...item });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await api.delete(`/admin/db/${tab}/${id}`);
      toast.success('Deleted successfully');
      loadTabData();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/admin/db/${tab}/${editingItem.id}`, editForm);
      toast.success('Updated successfully');
      setEditingItem(null);
      loadTabData();
    } catch (error) {
      toast.error('Failed to update');
    }
  };

  const renderOverview = () => (
    <div className="space-y-8 animate-fade-in">
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="stat-card">
             <p className="text-dark-400 text-xs uppercase tracking-widest mb-1">Total Users</p>
             <p className="text-3xl font-bold text-white">{stats?.usersByBranch.reduce((acc, curr) => acc + curr.count, 0) || 0}</p>
          </div>
          <div className="stat-card border-l-4 border-l-emerald-500">
             <p className="text-dark-400 text-xs uppercase tracking-widest mb-1">Students</p>
             <p className="text-3xl font-bold text-emerald-400">{stats?.usersByBranch.filter(u => u.role === 'student').reduce((acc, curr) => acc + curr.count, 0) || 0}</p>
          </div>
          <div className="stat-card border-l-4 border-l-primary-500">
             <p className="text-dark-400 text-xs uppercase tracking-widest mb-1">Teachers</p>
             <p className="text-3xl font-bold text-primary-400">{stats?.usersByBranch.filter(u => u.role === 'teacher').reduce((acc, curr) => acc + curr.count, 0) || 0}</p>
          </div>
          <div className="stat-card border-l-4 border-l-amber-500">
             <p className="text-dark-400 text-xs uppercase tracking-widest mb-1">Sessions</p>
             <p className="text-3xl font-bold text-amber-400">{stats?.sessionStatus.reduce((acc, curr) => acc + curr.count, 0) || 0}</p>
          </div>
       </div>

       <div className="glass-card p-6">
          <h3 className="section-title mb-6 flex items-center gap-2">
             <HiOutlineShieldCheck className="w-5 h-5 text-emerald-400" />
             Branch Distribution
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
             {['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL'].map(branch => {
                const count = stats?.usersByBranch.filter(u => u.branch === branch).reduce((acc, curr) => acc + curr.count, 0) || 0;
                return (
                  <div key={branch} className="p-4 bg-dark-800/50 rounded-2xl border border-dark-700/30 text-center">
                     <p className="text-sm font-bold text-white mb-1">{branch}</p>
                     <p className="text-xs text-dark-400">{count} Members</p>
                  </div>
                );
             })}
          </div>
       </div>
    </div>
  );

  const renderUsersTable = () => (
    <div className="glass-card overflow-hidden border border-dark-700/50 shadow-2xl">
       <div className="overflow-x-auto">
          <table className="w-full text-left">
             <thead className="bg-dark-800 border-b border-dark-700">
                <tr>
                   <th className="px-6 py-5 text-[10px] font-bold text-primary-400 uppercase tracking-widest">Name</th>
                   <th className="px-6 py-5 text-[10px] font-bold text-primary-400 uppercase tracking-widest">Login ID</th>
                   <th className="px-6 py-5 text-[10px] font-bold text-primary-400 uppercase tracking-widest">Role</th>
                   <th className="px-6 py-5 text-[10px] font-bold text-primary-400 uppercase tracking-widest">Branch</th>
                   <th className="px-6 py-5 text-[10px] font-bold text-primary-400 uppercase tracking-widest text-right">Actions</th>
                </tr>
             </thead>
             <tbody className="divide-y divide-dark-700/30">
                {data?.map(user => (
                   <tr key={user.id} className="hover:bg-primary-500/5 transition-all">
                      <td className="px-6 py-4 text-sm font-semibold text-white">{user.name}</td>
                      <td className="px-6 py-4 text-sm font-mono text-dark-400">{user.username}</td>
                      <td className="px-6 py-4">
                         <span className={`px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-tighter ${
                            user.role === 'admin' ? 'bg-purple-500/20 text-purple-400' :
                            user.role === 'teacher' ? 'bg-blue-500/20 text-blue-400' : 'bg-emerald-500/20 text-emerald-400'
                         }`}>{user.role}</span>
                      </td>
                      <td className="px-6 py-4 text-sm text-dark-300 font-medium">{user.branch || 'N/A'}</td>
                      <td className="px-6 py-4 text-right">
                         <div className="flex justify-end gap-2">
                            <button onClick={() => handleEdit(user)} className="p-2 hover:bg-primary-500/10 text-primary-400 rounded-lg transition-all">
                               <HiOutlinePencilAlt className="w-4 h-4" />
                            </button>
                            {user.role !== 'admin' && (
                              <button onClick={() => handleDelete(user.id)} className="p-2 hover:bg-red-500/10 text-red-400 rounded-lg transition-all">
                                 <HiOutlineTrash className="w-4 h-4" />
                              </button>
                            )}
                         </div>
                      </td>
                   </tr>
                ))}
             </tbody>
          </table>
       </div>
    </div>
  );

  const renderTimetableTable = () => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const slots = [
      '10:00', '11:00', '12:00', '13:40', '14:40', '15:40'
    ];

    // Filter by branch and group by day/time
    const grid = {};
    data?.filter(item => item.branch === selectedBranch).forEach(item => {
      if (!grid[item.dayOfWeek]) grid[item.dayOfWeek] = {};
      grid[item.dayOfWeek][item.startTime] = item;
    });

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex justify-between items-center bg-dark-800/50 p-4 rounded-2xl border border-dark-700/30">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-primary-500/10 rounded-lg">
              <HiOutlineFilter className="w-5 h-5 text-primary-400" />
            </div>
            <h3 className="font-bold text-white">Filter by Branch</h3>
          </div>
          <div className="flex gap-2">
            {['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL'].map(branch => (
              <button
                key={branch}
                onClick={() => setSelectedBranch(branch)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  selectedBranch === branch ? 'bg-primary-500 text-white shadow-lg' : 'bg-dark-700 text-dark-400 hover:text-white'
                }`}
              >
                {branch}
              </button>
            ))}
          </div>
        </div>

        <div className="glass-card overflow-hidden border border-dark-700/50 shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-dark-800 border-b border-dark-700">
                <tr>
                  <th className="px-4 py-4 text-[10px] font-bold text-dark-400 uppercase tracking-widest border-r border-dark-700/50">Slot</th>
                  {days.map(day => (
                    <th key={day} className="px-4 py-4 text-center text-[10px] font-bold text-primary-400 uppercase tracking-widest border-l border-dark-700/50">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-700/30">
                {slots.map(time => (
                  <tr key={time} className="hover:bg-primary-500/5 transition-all">
                    <td className="px-4 py-8 text-xs font-mono text-dark-400 font-bold border-r border-dark-700/50 bg-dark-800/20">{time}</td>
                    {days.map((_, dIdx) => {
                      const item = grid[dIdx + 1]?.[time];
                      return (
                        <td key={dIdx} className="p-2 border-l border-dark-700/50 min-w-[140px]">
                          {item ? (
                            <div className="p-3 bg-dark-700/40 rounded-xl border border-dark-600/50 group relative">
                              <p className="text-xs font-bold text-white mb-1 leading-tight">{item.subject}</p>
                              <p className="text-[9px] text-dark-400 uppercase font-medium">{item.teacherName || 'Assigned'}</p>
                              <p className="text-[9px] text-primary-400 font-mono mt-1">Rm: {item.room}</p>
                              
                              <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => handleEdit(item)} className="p-1 hover:bg-primary-500/20 text-primary-400 rounded transition-all">
                                  <HiOutlinePencilAlt className="w-3 h-3" />
                                </button>
                                <button onClick={() => handleDelete(item.id)} className="p-1 hover:bg-red-500/20 text-red-400 rounded transition-all">
                                  <HiOutlineTrash className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center text-[9px] text-dark-600 italic">Free</div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderAttendanceAnalytics = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
       {analytics?.map(stat => (
          <div key={stat.branch} className="glass-card p-6">
             <div className="flex justify-between items-start mb-6">
                <div>
                   <h3 className="text-xl font-bold text-white tracking-widest">{stat.branch}</h3>
                   <p className="text-[10px] text-dark-400 uppercase">{stat.studentCount} Students • {stat.sessionCount} Sessions</p>
                </div>
                <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center font-bold text-sm ${
                   stat.percentage >= 75 ? 'border-emerald-500 text-emerald-400' : 
                   stat.percentage >= 60 ? 'border-amber-500 text-amber-400' : 'border-red-500 text-red-400'
                }`}>
                   {stat.percentage}%
                </div>
             </div>
             
             <div className="w-full bg-dark-800 h-2 rounded-full overflow-hidden">
                <div 
                   className={`h-full transition-all duration-1000 ${
                      stat.percentage >= 75 ? 'bg-emerald-500' : 
                      stat.percentage >= 60 ? 'bg-amber-500' : 'bg-red-500'
                   }`}
                   style={{ width: `${stat.percentage}%` }}
                />
             </div>
          </div>
       ))}
    </div>
  );

  const renderEditModal = () => {
    if (!editingItem) return null;
    const fields = tab === 'users' ? ['name', 'branch', 'rollNo'] : ['subject', 'room', 'startTime', 'endTime'];
    
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="glass-card p-6 w-full max-w-md animate-bounce-in shadow-2xl border-primary-500/30">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Edit {tab === 'users' ? 'User' : 'Timetable'}</h3>
            <button onClick={() => setEditingItem(null)} className="text-dark-400 hover:text-white">
              <HiOutlineX className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={submitEdit} className="space-y-4">
            {fields.map(field => (
              <div key={field}>
                <label className="block text-xs font-bold text-dark-400 uppercase mb-2 tracking-widest">{field}</label>
                <input
                  type="text"
                  value={editForm[field] || ''}
                  onChange={(e) => setEditForm({ ...editForm, [field]: e.target.value })}
                  className="input-field w-full"
                  placeholder={`Enter ${field}`}
                />
              </div>
            ))}
            <div className="pt-4 flex gap-3">
              <button type="button" onClick={() => setEditingItem(null)} className="flex-1 px-4 py-3 bg-dark-700 text-white rounded-xl font-bold hover:bg-dark-600 transition-all">Cancel</button>
              <button type="submit" className="flex-1 px-4 py-3 bg-primary-500 text-white rounded-xl font-bold hover:bg-primary-600 shadow-lg shadow-primary-500/20 transition-all">Save Changes</button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  return (
    <div className="animate-fade-in relative">
      <div className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="page-title">Management Dashboard</h1>
          <p className="text-dark-400 mt-1">Professional auditing and record management portal</p>
        </div>
        <button onClick={loadTabData} className="p-2 hover:bg-dark-700 rounded-xl transition-all">
          <HiOutlineRefresh className={`w-5 h-5 text-dark-400 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="flex gap-2 mb-8 p-1 bg-dark-800/50 rounded-2xl w-fit overflow-x-auto max-w-full border border-dark-700/30">
        {[
          { id: 'overview', label: 'Overview', icon: HiOutlineTable },
          { id: 'users', label: 'Users', icon: HiOutlineUserGroup },
          { id: 'timetable', label: 'Timetable', icon: HiOutlineCalendar },
          { id: 'attendance', label: 'Analytics', icon: HiOutlineChartBar }
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 whitespace-nowrap ${
              tab === t.id ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20' : 'text-dark-400 hover:text-dark-200'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center p-24">
           <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="animate-slide-up">
           {tab === 'overview' && renderOverview()}
           {tab === 'users' && renderUsersTable()}
           {tab === 'timetable' && renderTimetableTable()}
           {tab === 'attendance' && renderAttendanceAnalytics()}
        </div>
      )}

      {renderEditModal()}
    </div>
  );
};

export default DatabaseViewer;
