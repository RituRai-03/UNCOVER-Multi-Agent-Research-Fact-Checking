/**
 * UNCOVER - Filterable Claim Verification & Evidence Comparison List
 */

import { useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { CLAIM_STATUS_META } from '../../utils/reportMapper.js';

export default function ClaimVerificationList({ claims = [], sources = [] }) {
  const [filter, setFilter] = useState('ALL');
  const [expandedIds, setExpandedIds] = useState({});

  const toggleExpand = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filtered = filter === 'ALL' ? claims : claims.filter((c) => c.status === filter);

  const filterOptions = [
    { key: 'ALL', label: `All (${claims.length})` },
    { key: 'VERIFIED', label: `Supported (${claims.filter((c) => c.status === 'VERIFIED').length})` },
    { key: 'PARTIALLY_VERIFIED', label: `Partial (${claims.filter((c) => c.status === 'PARTIALLY_VERIFIED').length})` },
    { key: 'DISPUTED', label: `Contradicted (${claims.filter((c) => c.status === 'DISPUTED').length})` },
    { key: 'UNVERIFIED', label: `Insufficient (${claims.filter((c) => c.status === 'UNVERIFIED').length})` }
  ];

  return (
    <div>
      <div className="no-print" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        {filterOptions.map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setFilter(opt.key)}
            className={`btn btn-sm ${filter === opt.key ? 'btn-lime' : 'btn-ghost'}`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="cosmic-card" style={{ padding: 24, color: 'var(--text-secondary)' }}>
          No claims match the selected verification filter.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filtered.map((claim, idx) => {
            const meta = CLAIM_STATUS_META[claim.status] || CLAIM_STATUS_META.UNVERIFIED;
            const isOpen = expandedIds[claim.id] !== false; // default expanded for scannability
            const quotes = Array.isArray(claim.evidenceQuotes) ? claim.evidenceQuotes : [];
            const suppIds = Array.isArray(claim.supportingSources) ? claim.supportingSources : [];
            const contraIds = Array.isArray(claim.contradictingSources) ? claim.contradictingSources : [];

            return (
              <article key={claim.id || idx} className="cosmic-card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className={`status-pill ${meta.pillClass}`}>{meta.label}</span>
                    {typeof claim.confidenceScore === 'number' && (
                      <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        Model certainty: {Math.round(claim.confidenceScore * 100)}%
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleExpand(claim.id)}
                    className="btn btn-ghost btn-sm no-print"
                    aria-expanded={isOpen}
                  >
                    {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    {isOpen ? 'Collapse' : 'Expand'}
                  </button>
                </div>

                <h3 style={{ fontSize: '1.06rem', marginBottom: 8 }}>{claim.statement}</h3>

                {isOpen && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 }}>
                    {claim.rationale && (
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{claim.rationale}</p>
                    )}

                    {quotes.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {quotes.map((q, qi) => {
                          const src = sources.find((s) => s.id === q.sourceId);
                          return (
                            <blockquote
                              key={qi}
                              style={{
                                background: 'rgba(6, 8, 15, 0.55)',
                                borderLeft: '3px solid var(--accent-blue)',
                                padding: '10px 14px',
                                borderRadius: '0 8px 8px 0',
                                fontSize: '0.86rem',
                                color: 'var(--text-secondary)'
                              }}
                            >
                              &ldquo;{q.quote}&rdquo;
                              {src && (
                                <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--accent-lime)', marginTop: 4 }}>
                                  {src.citationKey} {src.publisher}
                                </div>
                              )}
                            </blockquote>
                          );
                        })}
                      </div>
                    )}

                    {(suppIds.length > 0 || contraIds.length > 0) && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {suppIds.map((sid) => {
                          const src = sources.find((s) => s.id === sid);
                          return src ? (
                            <a
                              key={`s_${sid}`}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="status-pill status-verified"
                            >
                              Supporting: {src.citationKey || sid} {src.publisher} <ExternalLink size={11} />
                            </a>
                          ) : null;
                        })}
                        {contraIds.map((sid) => {
                          const src = sources.find((s) => s.id === sid);
                          return src ? (
                            <a
                              key={`c_${sid}`}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="status-pill status-disputed"
                            >
                              Contradicting: {src.citationKey || sid} {src.publisher} <ExternalLink size={11} />
                            </a>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
