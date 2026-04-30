import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LandingPage          from './pages/LandingPage';
import LoginPage            from './pages/LoginPage';
import AdminLoginPage       from './pages/AdminLoginPage';
import ProfilePage          from './pages/ProfilePage';
import ComplaintPage        from './pages/ComplaintPage';
import DashboardPage        from './pages/DashboardPage';
import AdminPage            from './pages/AdminPage';
import ProofPage            from './pages/ProofPage';
import HandlerLoginPage     from './pages/HandlerLoginPage';
import HandlerRegisterPage  from './pages/HandlerRegisterPage';
import HandlerDashboard     from './pages/HandlerDashboard';
import CityBot              from './components/CityBot';

const Spinner = () => (
  <div className="min-h-screen bg-[#060b18] flex items-center justify-center">
    <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return user ? children : <Navigate to="/login" replace />;
};

const AdminRoute = ({ children }) => {
  const { user, isAdmin, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user)    return <Navigate to="/admin-login" replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
};

const App = () => {
  const { user } = useAuth();
  return (
    <div>
      <Routes>
        {/* Public */}
        <Route path="/"            element={<LandingPage />} />
        <Route path="/login"       element={<LoginPage />} />
        <Route path="/admin-login" element={<AdminLoginPage />} />

        {/* Handler portal — fully separate from citizen auth */}
        <Route path="/handler-login"     element={<HandlerLoginPage />} />
        <Route path="/handler-register"  element={<HandlerRegisterPage />} />
        <Route path="/handler-dashboard" element={<HandlerDashboard />} />

        {/* Legacy proof page (from old email links) */}
        <Route path="/proof/:token" element={<ProofPage />} />

        {/* Citizen protected */}
        <Route path="/profile"   element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/complaint" element={<ProtectedRoute><ComplaintPage /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />

        {/* Admin only */}
        <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* CityBot only for logged-in citizens */}
      {user && <CityBot />}
    </div>
  );
};

export default App;