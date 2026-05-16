import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  HiOutlineViewGrid, HiOutlineChartBar, HiOutlineLogout, 
  HiOutlineQrcode, HiOutlineClipboardCheck, HiOutlineAcademicCap,
  HiOutlineUserGroup, HiOutlineSearch, HiOutlineShieldCheck, HiOutlineX,
  HiOutlineCalendar, HiOutlineDatabase
} from 'react-icons/hi';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getNavItems = () => {
    switch (user?.role) {
      case 'teacher':
        return [
          { to: '/teacher/dashboard', icon: HiOutlineViewGrid, label: 'Dashboard' },
          { to: '/teacher/analytics', icon: HiOutlineChartBar, label: 'Analytics' },
          { to: '/teacher/schedule', icon: HiOutlineCalendar, label: 'My Schedule' },
        ];
      case 'student':
        return [
          { to: '/student/dashboard', icon: HiOutlineViewGrid, label: 'Dashboard' },
          { to: '/student/scanner', icon: HiOutlineQrcode, label: 'QR Scanner' },
          { to: '/student/attendance', icon: HiOutlineClipboardCheck, label: 'My Attendance' },
          { to: '/student/timetable', icon: HiOutlineCalendar, label: 'Weekly Schedule' },
        ];
      case 'admin':
        return [
          { to: '/admin/dashboard', icon: HiOutlineViewGrid, label: 'Dashboard' },
          { to: '/admin/branch', icon: HiOutlineUserGroup, label: 'Branch Analytics' },
          { to: '/admin/search', icon: HiOutlineSearch, label: 'Student Search' },
          { to: '/admin/control', icon: HiOutlineX, label: 'Class Management' },
          { to: '/admin/db', icon: HiOutlineDatabase, label: 'DB Explorer' },
        ];
      default:
        return [];
    }
  };

  const getRoleIcon = () => {
    switch (user?.role) {
      case 'teacher': return HiOutlineAcademicCap;
      case 'student': return HiOutlineQrcode;
      case 'admin': return HiOutlineShieldCheck;
      default: return HiOutlineViewGrid;
    }
  };

  const getRoleColor = () => {
    switch (user?.role) {
      case 'teacher': return 'from-blue-500 to-indigo-600';
      case 'student': return 'from-emerald-500 to-teal-600';
      case 'admin': return 'from-purple-500 to-pink-600';
      default: return 'from-primary-500 to-primary-600';
    }
  };

  const RoleIcon = getRoleIcon();
  const navItems = getNavItems();

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside className={`fixed left-0 top-0 h-screen w-64 bg-dark-900/95 backdrop-blur-xl border-r border-dark-700/50 flex flex-col z-50 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        {/* Logo */}
        <div className="p-6 border-b border-dark-700/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${getRoleColor()} flex items-center justify-center shadow-lg`}>
              <HiOutlineShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-white text-sm leading-tight">Smart Attendance</h1>
              <p className="text-xs text-dark-400">Guard System</p>
            </div>
          </div>
          <button 
            className="lg:hidden text-dark-400 hover:text-white p-1"
            onClick={() => setIsOpen(false)}
          >
            <HiOutlineX className="w-5 h-5" />
          </button>
        </div>

      {/* User Info */}
      <div className="px-6 py-4 border-b border-dark-700/50">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${getRoleColor()} flex items-center justify-center`}>
            <RoleIcon className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.name}</p>
            <p className="text-xs text-dark-400 capitalize">{user?.role} {user?.branch ? `• ${user.branch}` : ''}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-primary-500/15 text-primary-400 border border-primary-500/20'
                  : 'text-dark-300 hover:text-dark-100 hover:bg-dark-800/50'
              }`
            }
          >
            <item.icon className="w-5 h-5 flex-shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-dark-700/50">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-dark-400 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200 w-full"
        >
          <HiOutlineLogout className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </div>
      </aside>
    </>
  );
};

export default Sidebar;
