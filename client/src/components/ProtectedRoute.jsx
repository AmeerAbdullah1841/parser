import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

// Shows its children only to logged-in users; everyone else goes to /login.
// (This is for UX only. The real protection is requireAuth on the API.)
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <p className="page-message">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
