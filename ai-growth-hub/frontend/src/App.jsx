import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { UserProvider, useUser } from './context/UserContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ChatPage from './pages/ChatPage';
import ProfilePage from './pages/ProfilePage';

// ── Guard: redirect to /login if not authenticated ───────
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useUser();
  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// ── Guard: redirect to /chat if already logged in ────────
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useUser();
  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  return !isAuthenticated ? children : <Navigate to="/chat" replace />;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Navigate to="/chat" replace />} />
    <Route path="/login"    element={<PublicRoute><LoginPage /></PublicRoute>} />
    <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
    <Route path="/chat"     element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
    <Route path="/profile"  element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
    <Route path="*"         element={<Navigate to="/chat" replace />} />
  </Routes>
);

function App() {
  return (
    <UserProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </UserProvider>
  );
}

export default App;
