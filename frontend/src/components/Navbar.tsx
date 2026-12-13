import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      isActive ? 'bg-accent-soft text-accent' : 'text-ink hover:bg-stone-200/60'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-300 bg-surface/95 backdrop-blur">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6"
      >
        <Link to={isAuthenticated ? '/events' : '/login'} className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
            <Ticket className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight text-ink">StagePass</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {!isAuthenticated ? (
            <>
              <NavLink to="/login" className={navLinkClass}>
                Sign in
              </NavLink>
              <Link
                to="/register"
                className="rounded-lg bg-accent px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
              >
                Register
              </Link>
            </>
          ) : (
            <>
              <NavLink to="/events" className={navLinkClass}>
                Events
              </NavLink>
              <NavLink to="/my-bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin/events" className={navLinkClass}>
                  Manage Events
                </NavLink>
              )}
              <span className="hidden font-mono text-xs text-muted sm:inline">
                {user?.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-stone-100"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Logout
              </button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
