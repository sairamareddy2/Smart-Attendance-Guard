import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HiOutlineShieldCheck, HiOutlineEye, HiOutlineEyeOff } from 'react-icons/hi';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();

  // Redirect if already logged in
  if (user) {
    navigate(`/${user.role}/dashboard`, { replace: true });
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const userData = await login(username, password);
      navigate(`/${userData.role}/dashboard`, { replace: true });
    } catch (err) {
      // Error handled in AuthContext
    } finally {
      setIsLoading(false);
    }
  };

  const quickLogin = async (uname, pwd) => {
    setUsername(uname);
    setPassword(pwd);
    setIsLoading(true);
    try {
      const userData = await login(uname, pwd);
      navigate(`/${userData.role}/dashboard`, { replace: true });
    } catch (err) {
      // Error handled in AuthContext
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen animated-bg flex items-center justify-center p-4">
      {/* Floating orbs */}
      <div className="fixed top-20 left-20 w-72 h-72 bg-primary-500/10 rounded-full blur-3xl animate-pulse-slow" />
      <div className="fixed bottom-20 right-20 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse-slow" />

      <div className="w-full max-w-md relative z-10 animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-purple-600 shadow-2xl shadow-primary-500/30 mb-4">
            <HiOutlineShieldCheck className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-1">Smart Attendance</h1>
          <p className="text-dark-400 text-sm">Guard System — Secure QR-Based Attendance</p>
        </div>

        {/* Login Card */}
        <div className="glass-card p-8">
          <h2 className="text-xl font-semibold text-white mb-6">Sign In</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-2">Username</label>
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field"
                placeholder="Enter your username"
                required
                autoComplete="username"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-300 mb-2">Password</label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pr-12"
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-200 transition-colors"
                >
                  {showPassword ? <HiOutlineEyeOff className="w-5 h-5" /> : <HiOutlineEye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              id="login-submit"
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </form>

          <div className="text-center mt-6">
            <button
              type="button"
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
              className="text-[10px] text-dark-400 hover:text-primary-400 transition-colors uppercase tracking-widest underline"
            >
              Trouble logging in? Reset session data
            </button>
          </div>
        </div>

        {/* Quick Login (Demo) */}
        <div className="mt-6 glass-card p-6">
          <p className="text-xs font-semibold text-dark-400 uppercase tracking-wider mb-4">Quick Demo Login</p>
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => quickLogin('teacher.cse.1', 'teacher123')}
              className="bg-blue-500/10 border border-blue-500/20 hover:border-blue-500/40 rounded-xl px-3 py-2.5 text-xs text-blue-400 font-medium transition-all hover:bg-blue-500/20"
            >
              👩‍🏫 Teacher
            </button>
            <button
              onClick={() => quickLogin('cse001', 'student123')}
              className="bg-emerald-500/10 border border-emerald-500/20 hover:border-emerald-500/40 rounded-xl px-3 py-2.5 text-xs text-emerald-400 font-medium transition-all hover:bg-emerald-500/20"
            >
              🎓 Student
            </button>
            <button
              onClick={() => quickLogin('admin1', 'admin123')}
              className="bg-purple-500/10 border border-purple-500/20 hover:border-purple-500/40 rounded-xl px-3 py-2.5 text-xs text-purple-400 font-medium transition-all hover:bg-purple-500/20"
            >
              🛡️ Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
