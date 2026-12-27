/**
 * UNCOVER - MongoDB-Backed Research History Page
 * Lists authenticated user's saved investigations with search, status filter,
 * reopen report routing, and delete confirmation modal.
 */

import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Trash2, ExternalLink, Plus, AlertCircle } from 'lucide-react';
import { fetchResearchHistory, deleteHistoryItemById } from '../services/researchService.js';

export default function HistoryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchResearchHistory({ status: statusFilter, q: searchTerm, limit: 30 });
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setError(err.message || 'Unable to load research history.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchTerm]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadHistory();
    }, 220);
    return () => clearTimeout(timer);
  }, [loadHistory]);

  const handleConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    setDeleting(true);
    try {
      await deleteHistoryItemById(confirmDeleteId);
      setItems((prev) => prev.filter((item) => item._id !== confirmDeleteId));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err.message || 'Failed to delete investigation.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="container" style={{ padding: '44px 24px 80px', maxWidth: 980 }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div>
          <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--accent-blue)', marginBottom: 6 }}>
            PERSISTENT ARCHIVE
          </div>
          <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)' }}>Research History</h1>
        </div>

        <Link to="/workspace" className="btn btn-lime btn-sm">
          <Plus size={15} /> New Investigation
        </Link>
      </div>

      {/* Search & Status Filters */}
      <div className="cosmic-card" style={{ padding: 16, marginBottom: 22, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 220, position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="cosmic-input"
            style={{ paddingLeft: 38, paddingTop: 9, paddingBottom: 9 }}
            placeholder="Filter investigations by keyword..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Filter research history"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="cosmic-input"
          style={{ width: 'auto', minWidth: 160, paddingTop: 9, paddingBottom: 9 }}
        >
          <option value="ALL">All Statuses</option>
          <option value="COMPLETED">Completed</option>
          <option value="PARTIAL">Partial</option>
          <option value="EMPTY_RESULTS">Empty Results</option>
          <option value="FAILED">Failed</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="cosmic-card" style={{ padding: 16, marginBottom: 18, color: 'var(--status-disputed)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="cosmic-card" style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading saved investigations...
        </div>
      ) : items.length === 0 ? (
        <div className="cosmic-card" style={{ padding: 48, textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.25rem', marginBottom: 8 }}>No investigations found</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: 20 }}>
            Start a new live investigation in the workspace to save reports to your MongoDB archive.
          </p>
          <Link to="/workspace" className="btn btn-lime btn-sm">Launch Workspace</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {items.map((item) => {
            const dateStr = item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Recent';
            const reportTarget = item.reportId ? `/report/${item.reportId}` : null;
            const statusClass =
              item.status === 'COMPLETED'
                ? 'status-verified'
                : item.status === 'PARTIAL'
                ? 'status-partial'
                : item.status === 'FAILED'
                ? 'status-disputed'
                : 'status-unverified';

            return (
              <article key={item._id} className="cosmic-card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className={`status-pill ${statusClass}`}>{item.status}</span>
                    <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      DEPTH: {String(item.depth || 'standard').toUpperCase()}
                    </span>
                  </div>
                  <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{dateStr}</span>
                </div>

                <h2 style={{ fontSize: '1.12rem', marginBottom: 4 }}>{item.title || item.query}</h2>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                  Query: &ldquo;{item.query}&rdquo;
                </p>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
                  <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    {item.stats?.sourcesCount || 0} Sources &middot; {item.stats?.verifiedCount || 0} Supported &middot; {item.stats?.disputedCount || 0} Contradicted
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    {reportTarget && (
                      <Link to={reportTarget} className="btn btn-lime btn-sm">
                        Open Report <ExternalLink size={13} />
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item._id)}
                      className="btn btn-danger btn-sm"
                      aria-label={`Delete ${item.title || item.query}`}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="deleteDialogTitle"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(6, 8, 15, 0.78)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            zIndex: 200
          }}
        >
          <div className="cosmic-card" style={{ maxWidth: 420, width: '100%', padding: 24 }}>
            <h2 id="deleteDialogTitle" style={{ fontSize: '1.2rem', marginBottom: 8 }}>Delete Investigation?</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
              This permanently removes the history item and its linked research report from MongoDB.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" onClick={() => setConfirmDeleteId(null)} className="btn btn-ghost btn-sm" disabled={deleting}>
                Cancel
              </button>
              <button type="button" onClick={handleConfirmDelete} className="btn btn-danger btn-sm" disabled={deleting}>
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
