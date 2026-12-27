/**
 * UNCOVER - User Registration Page
 */

import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { UserPlus, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const PASSWORD_STRENGTH = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from || '/workspace';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError('Name must be at least 2 characters long.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!PASSWORD_STRENGTH.test(password)) {
      setError('Password must be at least 8 characters and include a letter and a number.');
      return;
    }

    setSubmitting(true);
    try {
      await register({ name: cleanName, email: cleanEmail, password });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ padding: '64px 24px', maxWidth: 460 }}>
      <div className="cosmic-card" style={{ padding: 32 }}>
        <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--accent-blue)', marginBottom: 8 }}>
          NEW ACCOUNT
        </div>
        <h1 style={{ fontSize: '1.85rem', marginBottom: 8 }}>Create your UNCOVER account</h1>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 24 }}>
          Save multi-agent investigations privately to MongoDB Atlas.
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
            <label htmlFor="regName" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
              Full Name
            </label>
            <input
              id="regName"
              type="text"
              className="cosmic-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ada Lovelace"
              autoComplete="name"
              required
            />
          </div>

          <div>
            <label htmlFor="regEmail" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
              Email Address
            </label>
            <input
              id="regEmail"
              type="email"
              className="cosmic-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ada@example.com"
              autoComplete="email"
              required
            />
          </div>

          <div>
            <label htmlFor="regPassword" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
              Password
            </label>
            <input
              id="regPassword"
              type="password"
              className="cosmic-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars with letters & numbers"
              autoComplete="new-password"
              required
            />
          </div>

          <button type="submit" disabled={submitting} className="btn btn-lime" style={{ marginTop: 6, width: '100%' }}>
            <UserPlus size={16} />
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div style={{ marginTop: 22, textAlign: 'center', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Already registered?{' '}
          <Link to="/login" state={{ from: redirectTarget }} style={{ color: 'var(--accent-lime)', fontWeight: 600 }}>
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
