/**
 * UNCOVER - User Profile & System Telemetry Page
 */

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Database, Cpu, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { checkBackendHealth } from '../services/researchService.js';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [health, setHealth] = useState(null);
  const [healthErr, setHealthErr] = useState('');

  useEffect(() => {
    let mounted = true;
    checkBackendHealth()
      .then((res) => {
        if (mounted) setHealth(res);
      })
      .catch((err) => {
        if (mounted) setHealthErr(err.message || 'Unable to query backend health.');
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="container container-narrow" style={{ padding: '48px 24px 80px' }}>
      <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--accent-lime)', marginBottom: 8 }}>
        ACCOUNT &amp; SYSTEM TELEMETRY
      </div>
      <h1 style={{ fontSize: '2rem', marginBottom: 28 }}>Profile &amp; Settings</h1>

      <div style={{ display: 'grid', gap: 20 }}>
        <section className="cosmic-card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: 'var(--accent-blue-dim)',
                  border: '1px solid var(--accent-blue)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <User size={22} color="#6C9BFF" />
              </div>
              <div>
                <h2 style={{ fontSize: '1.25rem' }}>{user?.name}</h2>
                <div className="mono" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {user?.email}
                </div>
              </div>
            </div>

            <button type="button" onClick={handleLogout} className="btn btn-danger btn-sm">
              <LogOut size={15} />
              Sign Out
            </button>
          </div>
        </section>

        <section className="cosmic-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '1.15rem', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Cpu size={18} color="#D7FF3C" />
            Backend &amp; MongoDB Readiness
          </h2>

          {healthErr && (
            <p style={{ color: 'var(--status-disputed)', fontSize: '0.9rem' }}>{healthErr}</p>
          )}

          {health && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
              <div style={{ background: 'rgba(6,8,15,0.55)', padding: 14, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>API STATUS</div>
                <div style={{ fontWeight: 700, marginTop: 4, color: health.status === 'healthy' ? 'var(--status-verified)' : 'var(--status-partial)' }}>
                  {String(health.status || 'unknown').toUpperCase()}
                </div>
              </div>
              <div style={{ background: 'rgba(6,8,15,0.55)', padding: 14, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Database size={12} /> MONGODB ATLAS
                </div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>
                  {health.database?.connected ? `Connected (${health.database.name})` : 'Disconnected'}
                </div>
              </div>
              <div style={{ background: 'rgba(6,8,15,0.55)', padding: 14, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>AI PROVIDERS</div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>
                  {health.liveApisReady ? 'Tavily + Gemini Ready' : 'Secrets Missing'}
                </div>
              </div>
            </div>
          )}

          <div style={{ marginTop: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/workspace" className="btn btn-lime btn-sm">Open Workspace</Link>
            <Link to="/history" className="btn btn-ghost btn-sm">View Research History</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
