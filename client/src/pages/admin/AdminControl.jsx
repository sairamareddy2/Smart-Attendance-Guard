import { useState } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { HiOutlineCalendar, HiOutlineXCircle, HiOutlineRefresh } from 'react-icons/hi';

const AdminControl = () => {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [branch, setBranch] = useState('CSE');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const branches = ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL'];

  const handleCancel = async () => {
    if (!reason) return toast.error('Please provide a reason for cancellation');
    if (!window.confirm(`Are you sure you want to cancel all ${branch} classes on ${date}?`)) return;

    try {
      setLoading(true);
      const res = await api.post('/admin/classes/cancel', { date, branch, reason });
      toast.success(res.data.message);
      setReason('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel classes');
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async () => {
    if (!window.confirm(`Restore cancelled ${branch} classes for ${date}?`)) return;

    try {
      setLoading(true);
      const res = await api.post('/admin/classes/restore', { date, branch });
      toast.success(res.data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to restore classes');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="page-title">Class Management</h1>
        <p className="text-dark-400 mt-1">Global controls for timetable overrides and cancellations</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass-card p-6">
          <h2 className="section-title flex items-center gap-2 mb-6 text-red-400">
            <HiOutlineXCircle className="w-6 h-6" />
            Bulk Cancellation
          </h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">Date</label>
              <input 
                type="date" 
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">Branch</label>
              <select 
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="input-field"
              >
                {branches.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1.5">Reason</label>
              <textarea 
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Public Holiday, Technical Maintenance..."
                className="input-field h-24 resize-none"
              />
            </div>

            <div className="flex gap-4 pt-4">
              <button 
                onClick={handleCancel}
                disabled={loading}
                className="btn-danger flex-1 flex items-center justify-center gap-2"
              >
                <HiOutlineXCircle className="w-5 h-5" />
                Cancel All Classes
              </button>
              <button 
                onClick={handleRestore}
                disabled={loading}
                className="btn-secondary flex-1 flex items-center justify-center gap-2"
              >
                <HiOutlineRefresh className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                Restore Classes
              </button>
            </div>
          </div>
        </div>

        <div className="glass-card p-6 border-l-4 border-l-primary-500 bg-primary-500/5">
          <h3 className="text-lg font-bold text-white mb-4">How it works</h3>
          <ul className="space-y-4 text-sm text-dark-300">
            <li className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-primary-500/20 flex items-center justify-center flex-shrink-0 text-primary-400 font-bold">1</div>
              <p>Selecting a date and branch will target all 6 slots for that academic day.</p>
            </li>
            <li className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-primary-500/20 flex items-center justify-center flex-shrink-0 text-primary-400 font-bold">2</div>
              <p>Cancelled classes will appear as <span className="text-red-400 font-semibold italic">"Cancelled"</span> with your provided reason on Student & Teacher dashboards.</p>
            </li>
            <li className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-primary-500/20 flex items-center justify-center flex-shrink-0 text-primary-400 font-bold">3</div>
              <p>Attendance sessions are automatically created or updated with 'cancelled' status, blocking any scanning activity.</p>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AdminControl;
