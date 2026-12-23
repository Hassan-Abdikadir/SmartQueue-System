import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import LandingPage from './pages/landing/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import CustomerPortal from './pages/customer-portal/CustomerPortal';
import StaffDashboard from './pages/staff-dashboard/StaffDashboard';
import ReceptionistDashboard from './pages/receptionist-dashboard/ReceptionistDashboard';
import OrgAdminDashboard from './pages/org-admin/OrgAdminDashboard';
import SuperAdminDashboard from './pages/super-admin/SuperAdminDashboard';
import DisplayScreen from './pages/display-screen/DisplayScreen';

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/portal/*"
            element={
              <ProtectedRoute>
                <CustomerPortal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/*"
            element={
              <ProtectedRoute allowedRoles={['STAFF', 'ORG_ADMIN', 'SUPER_ADMIN']}>
                <StaffDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reception/*"
            element={
              <ProtectedRoute allowedRoles={['RECEPTIONIST', 'ORG_ADMIN', 'SUPER_ADMIN']}>
                <ReceptionistDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute allowedRoles={['ORG_ADMIN', 'SUPER_ADMIN']}>
                <OrgAdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/super-admin/*"
            element={
              <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                <SuperAdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="/display" element={<DisplayScreen />} />
          <Route path="/display/:branchId" element={<DisplayScreen />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SocketProvider>
    </AuthProvider>
  );
}
