/**
 * UNCOVER - Expandable Source & Citation Explorer
 */

import { useState } from 'react';
import { ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';

export default function SourceExplorer({ sources = [] }) {
  const [expanded, setExpanded] = useState({});

  if (!sources || sources.length === 0) {
    return (
      <div className="cosmic-card" style={{ padding: 20, color: 'var(--text-secondary)' }}>
        No external sources were retrieved for this report.
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
      {sources.map((src, idx) => {
        const isOpen = Boolean(expanded[src.id || idx]);
        return (
          <article key={src.id || idx} className="cosmic-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--accent-lime)', fontWeight: 700 }}>
                {src.citationKey || `[${idx + 1}]`} {src.publisher || 'Web Source'}
              </span>
              {typeof src.authorityScore === 'number' && (
                <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Rel: {Math.round(src.authorityScore * 100)}%
                </span>
              )}
            </div>

            <h3 style={{ fontSize: '0.96rem', lineHeight: 1.35 }}>{src.title}</h3>

            {src.publishDate && (
              <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Published: {src.publishDate}
              </div>
            )}

            {src.snippet && (
              <div>
                <button
                  type="button"
                  onClick={() => setExpanded((p) => ({ ...p, [src.id || idx]: !p[src.id || idx] }))}
                  className="btn btn-ghost btn-sm no-print"
                  style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                >
                  {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  {isOpen ? 'Hide excerpt' : 'Read excerpt'}
                </button>
                {isOpen && (
                  <p style={{ marginTop: 8, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {src.snippet}
                  </p>
                )}
              </div>
            )}

            <div style={{ marginTop: 'auto', paddingTop: 6 }}>
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mono"
                style={{ fontSize: '0.76rem', color: 'var(--accent-blue)', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                Visit Original Source <ExternalLink size={12} />
              </a>
            </div>
          </article>
        );
      })}
    </div>
  );
}
