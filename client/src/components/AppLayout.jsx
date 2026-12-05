import { useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Private pages must never appear in search results.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  async function handleLogout() {
    navigate('/'); // leave the private pages first, or ProtectedRoute would redirect to /login
    await logout();
  }

  return (
    <div className="app-shell">
      <header className="app-header no-print">
        <Link to="/" className="brand">CV Parser</Link>
        <nav>
          <NavLink to="/app/profile">Profile</NavLink>
          <NavLink to="/app/upload">Upload CV</NavLink>
          <NavLink to="/app/analyze">ATS analysis</NavLink>
          <NavLink to="/app/versions">My CVs</NavLink>
          <NavLink to="/app/account">Account</NavLink>
        </nav>
        <div className="user">
          <span className="muted">{user.email}</span>
          <button className="button-ghost" onClick={handleLogout}>Log out</button>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
