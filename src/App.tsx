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

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Auth Routes */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicRoute>
                <ForgotPasswordPage />
              </PublicRoute>
            }
          />
          <Route
            path="/reset-password/:token"
            element={
              <PublicRoute>
                <ResetPasswordPage />
              </PublicRoute>
            }
          />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  {/* <h1 style={{ marginBottom: '20px' }}>Welcome to SRS Dashboard</h1>
                  <div style={{
                    background: 'var(--bg-secondary)',
                    padding: '24px',
                    borderRadius: 'var(--radius-md)',
                    boxShadow: 'var(--shadow-sm)'
                  }}>
                    <p>Your page content goes here — cards, tables, charts, etc.</p>
                  </div> */}
                  <DashboardPage />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
          <Route path="/profile" element={<ProtectedRoute>
            <DashboardLayout><MyProfile /></DashboardLayout>
          </ProtectedRoute>} />
          <Route path="/profile/edit" element={<ProtectedRoute>
            <DashboardLayout><EditProfile /></DashboardLayout>
          </ProtectedRoute>} />
          <Route path="/settings/change-password" element={<ProtectedRoute>
            <DashboardLayout><ChangePassword /></DashboardLayout>
          </ProtectedRoute>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;