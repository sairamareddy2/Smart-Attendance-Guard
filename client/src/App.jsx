import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import TeacherDashboard from './pages/teacher/Dashboard';
import TeacherSession from './pages/teacher/Session';
import TeacherAnalytics from './pages/teacher/Analytics';
import StudentDashboard from './pages/student/Dashboard';
import StudentScanner from './pages/student/Scanner';
import StudentAttendance from './pages/student/MyAttendance';
import AdminDashboard from './pages/admin/Dashboard';
import AdminBranch from './pages/admin/BranchAnalytics';
import AdminStudent from './pages/admin/StudentDetail';
import AdminControl from './pages/admin/AdminControl';
import DatabaseViewer from './pages/admin/DatabaseViewer';
import TeacherSchedule from './pages/teacher/TeacherSchedule';
import WeeklyTimetable from './pages/student/WeeklyTimetable';

function App() {
  const { user } = useAuth();

  const getDefaultRoute = () => {
    if (!user) return '/login';
    return `/${user.role}/dashboard`;
  };

  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Teacher Routes */}
      <Route path="/teacher" element={
        <ProtectedRoute allowedRoles={['teacher']}>
          <Layout />
        </ProtectedRoute>
      }>
        <Route path="dashboard" element={<TeacherDashboard />} />
        <Route path="session/:timetableId" element={<TeacherSession />} />
        <Route path="analytics" element={<TeacherAnalytics />} />
        <Route path="schedule" element={<TeacherSchedule />} />
      </Route>

      {/* Student Routes */}
      <Route path="/student" element={
        <ProtectedRoute allowedRoles={['student']}>
          <Layout />
        </ProtectedRoute>
      }>
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="scanner" element={<StudentScanner />} />
        <Route path="attendance" element={<StudentAttendance />} />
        <Route path="timetable" element={<WeeklyTimetable />} />
      </Route>

      {/* Admin Routes */}
      <Route path="/admin" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <Layout />
        </ProtectedRoute>
      }>
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="branch" element={<AdminBranch />} />
        <Route path="branch/:branchName" element={<AdminBranch />} />
        <Route path="search" element={<AdminStudent />} />
        <Route path="student/:studentId" element={<AdminStudent />} />
        <Route path="control" element={<AdminControl />} />
        <Route path="db" element={<DatabaseViewer />} />
      </Route>

      {/* Default redirect */}
      <Route path="*" element={<Navigate to={getDefaultRoute()} replace />} />
    </Routes>
  );
}

export default App;
