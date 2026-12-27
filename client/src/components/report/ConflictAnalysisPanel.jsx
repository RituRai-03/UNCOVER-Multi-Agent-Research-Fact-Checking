/**
 * UNCOVER - Conflict Analysis & Consensus Panel
 * Never presents lack of detected conflicts as proof of universal agreement.
 */

export default function ConflictAnalysisPanel({ conflicts = [], consensusRating = null }) {
  if (!conflicts || conflicts.length === 0) {
    return (
      <div className="cosmic-card" style={{ padding: 22 }}>
        <div className="status-pill status-verified" style={{ marginBottom: 10 }}>
          NO EXPLICIT CONFLICTS DETECTED IN RETRIEVED SNIPPETS
        </div>
        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
          The Conflict Analyst did not detect direct empirical contradictions across the retrieved sources. Note that absence of detected conflict in sampled snippets does not guarantee universal scientific or policy consensus.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {consensusRating && (
        <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--accent-violet)' }}>
          CONSENSUS ASSESSMENT: {consensusRating.replace(/_/g, ' ')}
        </div>
      )}

      {conflicts.map((conf, idx) => (
        <article key={conf.id || idx} className="cosmic-card" style={{ padding: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            <h3 style={{ fontSize: '1.08rem' }}>{conf.topic}</h3>
            <span className="status-pill status-disputed">{conf.severity || 'MODERATE'}</span>
          </div>

          {conf.description && (
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 14 }}>{conf.description}</p>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 12 }}>
            <div style={{ background: 'rgba(92,224,160,0.08)', border: '1px solid rgba(92,224,160,0.3)', borderRadius: 'var(--radius-sm)', padding: 14 }}>
              <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--status-verified)', marginBottom: 4 }}>
                PERSPECTIVE A &middot; {conf.sourceA?.name || 'Source A'}
              </div>
              <div style={{ fontSize: '0.88rem' }}>{conf.sourceA?.position || 'Unavailable'}</div>
            </div>

            <div style={{ background: 'rgba(255,117,102,0.08)', border: '1px solid rgba(255,117,102,0.3)', borderRadius: 'var(--radius-sm)', padding: 14 }}>
              <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--status-disputed)', marginBottom: 4 }}>
                PERSPECTIVE B &middot; {conf.sourceB?.name || 'Source B'}
              </div>
              <div style={{ fontSize: '0.88rem' }}>{conf.sourceB?.position || 'Unavailable'}</div>
            </div>
          </div>

          {conf.explanation && (
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              <strong style={{ color: 'var(--text-secondary)' }}>Why they diverge:</strong> {conf.explanation}
            </p>
          )}
        </article>
      ))}
    </div>
  );
}
