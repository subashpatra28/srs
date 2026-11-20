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
import { SystemSettingsPage } from './components/Dashboard/Settings/SystemSettingsPage';
import { AuditLogsPage } from './components/Dashboard/Settings/AuditLogsPage';
import { NotFoundPage } from './components/Error/NotFoundPage';
import { ServerErrorPage } from './components/Error/ServerErrorPage';
import { UnauthorizedPage } from './components/Error/UnauthorizedPage';
import { NotificationsPage } from './components/Dashboard/Notifications/NotificationsPage';
import { AttendanceImportPage } from './components/Dashboard/Attendance/AttendanceImportPage';
import OnboardingAdminPage from './components/Dashboard/Users/OnboardingAdminPage';
import ShiftManagementPage from './components/Dashboard/Settings/ShiftManagementPage';
import AssetManagementPage from './components/Dashboard/Settings/AssetManagementPage';
import DocumentExpiryPage from './components/Dashboard/Settings/DocumentExpiryPage';
import ActionCommentDialog from './components/common/ActionCommentDialog';

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ActionCommentDialog />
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
          <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout>
                <TeamAttendancePage />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/attendance/reports" element={
          <ProtectedRoute allowedRoles={['admin']}>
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
          <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout>
                <UserDetailsPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/users/onboarding" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout><OnboardingAdminPage /></DashboardLayout>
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
            <ProtectedRoute allowedRoles={['admin']}>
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
          <Route path="/settings/system" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout>
                <SystemSettingsPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/settings/shifts" element={<ProtectedRoute allowedRoles={['admin']}><DashboardLayout><ShiftManagementPage /></DashboardLayout></ProtectedRoute>} />
          <Route path="/settings/assets" element={<ProtectedRoute allowedRoles={['admin']}><DashboardLayout><AssetManagementPage /></DashboardLayout></ProtectedRoute>} />
          <Route path="/settings/document-expiry" element={<ProtectedRoute allowedRoles={['admin']}><DashboardLayout><DocumentExpiryPage /></DashboardLayout></ProtectedRoute>} />

          <Route path="/settings/audit-logs" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout>
                <AuditLogsPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />
          // Notifications Route
          <Route path="/notifications" element={
            <ProtectedRoute>
              <DashboardLayout>
                <NotificationsPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/attendance/import" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout>
                <AttendanceImportPage />
              </DashboardLayout>
            </ProtectedRoute>
          } />

// Error Routes (Outside DashboardLayout)
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="/error" element={<ServerErrorPage />} />
          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
          // 404 Route - Must be last
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
