/**
 * UNCOVER - Not Found (404) Page
 */

import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="container" style={{ padding: '96px 24px', textAlign: 'center', maxWidth: 560 }}>
      <div className="mono" style={{ fontSize: '0.85rem', color: 'var(--accent-lime)', marginBottom: 12 }}>
        ERROR 404 &middot; SECTOR NOT FOUND
      </div>
      <h1 style={{ fontSize: '2.5rem', marginBottom: 14 }}>Lost in deep space.</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: 28 }}>
        The investigation route you requested does not exist or has moved.
      </p>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
        <Link to="/" className="btn btn-lime">Return Home</Link>
        <Link to="/workspace" className="btn btn-ghost">Open Workspace</Link>
      </div>
    </div>
  );
}
