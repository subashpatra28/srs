import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/Dashboard/DashboardLayout';
import './styles/theme.css';
import { AuthProvider } from './context/AuthProvider';
import ProtectedRoute from './components/common/ProtectedRoute';
import PublicRoute from './components/common/PublicRoute';
import ResetPasswordPage from './components/auth/ResetPasswordPage';
import ForgotPasswordPage from './components/auth/ForgotPasswordPage';
import LoginPage from './components/auth/LoginPage';
import DashboardPage from './components/Dashboard/DashboardPage';
import ChangePassword from './components/Settings/ChangePassword';
import EditProfile from './components/Profile/EditProfile';
import MyProfile from './components/Profile/MyProfile';

// NEW: Attendance Pages
import MyAttendancePage from './components/Attendance/MyAttendancePage';
import TeamAttendancePage from './components/Attendance/TeamAttendancePage';
import AttendanceReportsPage from './components/Attendance/AttendanceReportsPage';
import './styles/theme.css';

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={
            <PublicRoute><LoginPage /></PublicRoute>
          } />
          <Route path="/forgot-password" element={
            <PublicRoute><ForgotPasswordPage /></PublicRoute>
          } />
          <Route path="/reset-password/:token" element={
            <PublicRoute><ResetPasswordPage /></PublicRoute>
          } />

          {/* Protected Routes - Each with DashboardLayout */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <DashboardLayout>
                <DashboardPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/attendance" element={
            <ProtectedRoute>
              <DashboardLayout>
                <MyAttendancePage />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/attendance/team" element={
            <ProtectedRoute allowedRoles={['admin', 'manager']}>
              <DashboardLayout>
                <TeamAttendancePage />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/attendance/reports" element={
            <ProtectedRoute allowedRoles={['admin', 'manager']}>
              <DashboardLayout>
                <AttendanceReportsPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/profile" element={
            <ProtectedRoute>
              <DashboardLayout><MyProfile /></DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/profile/edit" element={
            <ProtectedRoute>
              <DashboardLayout><EditProfile /></DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/settings/change-password" element={
            <ProtectedRoute>
              <DashboardLayout><ChangePassword /></DashboardLayout>
            </ProtectedRoute>
          } />

          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;