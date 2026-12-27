/**
 * UNCOVER - Cosmic Editorial Footer
 */

import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer
      className="no-print"
      style={{
        marginTop: 'auto',
        borderTop: '1px solid var(--border-subtle)',
        background: 'rgba(6, 8, 15, 0.9)',
        padding: '28px 0',
        position: 'relative',
        zIndex: 2
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
          fontSize: '0.84rem',
          color: 'var(--text-muted)'
        }}
      >
        <div>
          <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>UNCOVER</strong> &middot; Multi-Agent Research &amp; Fact-Checking
        </div>
        <div style={{ display: 'flex', gap: 18 }}>
          <Link to="/workspace">Workspace</Link>
          <Link to="/history">History</Link>
          <a
            href="https://github.com/RituRai-03/UNCOVER-Multi-Agent-Research-Fact-Checking"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--accent-lime)' }}
          >
            GitHub &nearr;
          </a>
        </div>
      </div>
    </footer>
  );
}
