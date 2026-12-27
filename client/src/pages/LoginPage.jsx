/**
 * UNCOVER - Login Page
 */

import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogIn, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from || '/workspace';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: cleanEmail, password });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ padding: '72px 24px', maxWidth: 460 }}>
      <div className="cosmic-card" style={{ padding: 32 }}>
        <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--accent-lime)', marginBottom: 8 }}>
          AUTHENTICATION
        </div>
        <h1 style={{ fontSize: '1.85rem', marginBottom: 8 }}>Sign in to UNCOVER</h1>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 24 }}>
          Access live multi-agent research, MongoDB history, and saved dossiers.
        </p>

        {error && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'var(--status-disputed-bg)',
              color: 'var(--status-disputed)',
              border: '1px solid rgba(255, 117, 102, 0.35)',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 12px',
              fontSize: '0.86rem',
              marginBottom: 18
            }}
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="loginEmail" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
              Email Address
            </label>
            <input
              id="loginEmail"
              type="email"
              className="cosmic-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="researcher@example.com"
              autoComplete="email"
              required
            />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <label htmlFor="loginPassword" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                Password
              </label>
              <Link to="/forgot-password" style={{ fontSize: '0.8rem', color: 'var(--accent-blue)', fontWeight: 600 }}>
                Forgot password?
              </Link>
            </div>
            <input
              id="loginPassword"
              type="password"
              className="cosmic-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
          </div>

          <button type="submit" disabled={submitting} className="btn btn-lime" style={{ marginTop: 6, width: '100%' }}>
            <LogIn size={16} />
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: 22, textAlign: 'center', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Need an account?{' '}
          <Link to="/register" state={{ from: redirectTarget }} style={{ color: 'var(--accent-lime)', fontWeight: 600 }}>
            Create one
          </Link>
        </div>
      </div>
    </div>
  );
}
