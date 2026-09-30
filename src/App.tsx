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
import { MyLeavesPage } from './components/Dashboard/Leaves/MyLeavesPage';
import { LeaveApprovalsPage } from './components/Dashboard/Leaves/LeaveApprovalsPage';
import { LeaveDetailsPage } from './components/Dashboard/Leaves/LeaveDetailsPage';
import { UsersListPage } from './components/Dashboard/Users/UsersListPage';
import { AddUserPage } from './components/Dashboard/Users/AddUserPage';
import { EditUserPage } from './components/Dashboard/Users/EditUserPage';
import { UserDetailsPage } from './components/Dashboard/Users/UserDetailsPage';
import { DevicesListPage } from './components/Dashboard/Devices/DevicesListPage';
import { RegisterDevicePage } from './components/Dashboard/Devices/RegisterDevicePage';
import { DeviceDetailsPage } from './components/Dashboard/Devices/DeviceDetailsPage';
import { ReportsDashboardPage } from './components/Dashboard/Reports/ReportsDashboardPage';
import { DepartmentAnalyticsPage } from './components/Dashboard/Reports/DepartmentAnalyticsPage';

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
          <Route path="/leaves" element={
            <ProtectedRoute>
              <DashboardLayout>
                <MyLeavesPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/leaves/approvals" element={
            <ProtectedRoute allowedRoles={['admin', 'manager']}>
              <DashboardLayout>
                <LeaveApprovalsPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/leaves/:id" element={
            <ProtectedRoute>
              <DashboardLayout>
                <LeaveDetailsPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />
          // User Management Routes
          <Route path="/users" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout>
                <UsersListPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/users/add" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout>
                <AddUserPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/users/edit/:id" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout>
                <EditUserPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/users/:id" element={
            <ProtectedRoute allowedRoles={['admin', 'manager']}>
              <DashboardLayout>
                <UserDetailsPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/devices" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout>
                <DevicesListPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/devices/register" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout>
                <RegisterDevicePage />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/devices/:id" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout>
                <DeviceDetailsPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/reports" element={
            <ProtectedRoute allowedRoles={['admin', 'manager']}>
              <DashboardLayout>
                <ReportsDashboardPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/reports/departments" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout>
                <DepartmentAnalyticsPage />
              </DashboardLayout>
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