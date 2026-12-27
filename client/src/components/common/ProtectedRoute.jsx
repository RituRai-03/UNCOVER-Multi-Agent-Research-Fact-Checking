/**
 * UNCOVER - Protected Route Guard
 * Redirects unauthenticated visitors to /login while preserving intended destination.
 */

import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container" style={{ padding: '96px 24px', textAlign: 'center' }}>
        <div className="mono" style={{ color: 'var(--accent-lime)', fontSize: '0.9rem' }}>
          VERIFYING SESSION...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return children;
}
