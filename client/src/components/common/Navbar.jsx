/**
 * UNCOVER - Responsive Cosmic Navigation Header
 */

import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, User, Compass, History, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkStyle = ({ isActive }) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '7px 14px',
    borderRadius: '9999px',
    fontSize: '0.88rem',
    fontWeight: 600,
    color: isActive ? '#06080F' : 'var(--text-secondary)',
    background: isActive ? 'var(--accent-lime)' : 'transparent',
    transition: 'all 150ms ease'
  });

  return (
    <header
      className="no-print"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: 'rgba(6, 8, 15, 0.84)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        borderBottom: '1px solid var(--border-subtle)'
      }}
    >
      <div
        className="container"
        style={{
          height: 68,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16
        }}
      >
        <Link
          to="/"
          style={{ display: 'flex', alignItems: 'center', gap: 10 }}
          aria-label="UNCOVER Home"
        >
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: '#0C1222',
              border: '1.5px solid var(--accent-lime)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Sparkles size={17} color="#D7FF3C" />
          </span>
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: '1.22rem',
              letterSpacing: '-0.03em'
            }}
          >
            UNCOVER
          </span>
        </Link>

        <nav className="hide-mobile" aria-label="Main navigation" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <NavLink to="/" end style={navLinkStyle}>
            Explore
          </NavLink>
          <NavLink to="/workspace" style={navLinkStyle}>
            <Compass size={15} />
            Workspace
          </NavLink>
          <NavLink to="/history" style={navLinkStyle}>
            <History size={15} />
            History
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/profile" style={navLinkStyle}>
              <User size={15} />
              Profile
            </NavLink>
          )}
        </nav>

        <div className="hide-mobile" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {isAuthenticated ? (
            <>
              <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {user?.name}
              </span>
              <button type="button" onClick={handleLogout} className="btn btn-ghost btn-sm" aria-label="Log out">
                <LogOut size={14} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-lime btn-sm">
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-sm mobile-menu-trigger"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          style={{ display: 'none' }}
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          style={{
            borderTop: '1px solid var(--border-subtle)',
            background: '#0C1222',
            padding: '16px 24px 22px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          <Link to="/" onClick={() => setMobileOpen(false)} style={{ padding: '8px 0', fontWeight: 600 }}>
            Explore
          </Link>
          <Link to="/workspace" onClick={() => setMobileOpen(false)} style={{ padding: '8px 0', fontWeight: 600 }}>
            Workspace
          </Link>
          <Link to="/history" onClick={() => setMobileOpen(false)} style={{ padding: '8px 0', fontWeight: 600 }}>
            History
          </Link>
          {isAuthenticated ? (
            <>
              <Link to="/profile" onClick={() => setMobileOpen(false)} style={{ padding: '8px 0', fontWeight: 600 }}>
                Profile ({user?.name})
              </Link>
              <button type="button" onClick={handleLogout} className="btn btn-danger btn-sm">
                Logout
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', gap: 10, paddingTop: 6 }}>
              <Link to="/login" onClick={() => setMobileOpen(false)} className="btn btn-ghost btn-sm" style={{ flex: 1 }}>
                Sign In
              </Link>
              <Link to="/register" onClick={() => setMobileOpen(false)} className="btn btn-lime btn-sm" style={{ flex: 1 }}>
                Register
              </Link>
            </div>
          )}
        </div>
      )}

      <style>{`
        @media (max-width: 768px) {
          .mobile-menu-trigger { display: inline-flex !important; }
        }
      `}</style>
    </header>
  );
}
