/**
 * UNCOVER - Editorial Investigative Report Page (Phase 6)
 * Combines cinematic cosmic visual/chart bands with high-readability editorial reading cards,
 * section collapse/jump nav, Claim Verification filters, Conflict Analysis, Sources,
 * Copy Markdown, Share Link, and Print/PDF export.
 */

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Copy, Printer, Share2, ArrowLeft, Check, AlertTriangle } from 'lucide-react';
import { useResearch } from '../context/ResearchContext.jsx';
import { fetchReportById } from '../services/researchService.js';
import { normalizeReportRecord, buildReportMarkdown } from '../utils/reportMapper.js';
import { DEMO_DATASETS } from '../utils/demoDatasets.js';
import ReportCharts from '../components/report/ReportCharts.jsx';
import ClaimVerificationList from '../components/report/ClaimVerificationList.jsx';
import ConflictAnalysisPanel from '../components/report/ConflictAnalysisPanel.jsx';
import SourceExplorer from '../components/report/SourceExplorer.jsx';

export default function ReportPage() {
  const { id } = useParams();
  const { activeReport } = useResearch();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState('');
  const [copiedMsg, setCopiedMsg] = useState('');

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (id) {
        setLoading(true);
        setError('');
        try {
          const fetched = await fetchReportById(id);
          if (mounted) {
            setReport(normalizeReportRecord(fetched));
          }
        } catch (err) {
          if (mounted) setError(err.message || 'Unable to load saved report.');
        } finally {
          if (mounted) setLoading(false);
        }
        return;
      }

      if (activeReport) {
        setReport(activeReport);
      } else {
        setReport(normalizeReportRecord(DEMO_DATASETS[0]));
      }
      setLoading(false);
    }
    load();
    return () => {
      mounted = false;
    };
  }, [id, activeReport]);

  const handleCopyMarkdown = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(buildReportMarkdown(report));
      setCopiedMsg('markdown');
      setTimeout(() => setCopiedMsg(''), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedMsg('share');
      setTimeout(() => setCopiedMsg(''), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  if (loading) {
    return (
      <div className="container container-narrow" style={{ padding: '80px 24px', textAlign: 'center' }}>
        <div className="mono" style={{ color: 'var(--accent-lime)' }}>LOADING INVESTIGATIVE REPORT...</div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="container container-narrow" style={{ padding: '72px 24px' }}>
        <div className="cosmic-card" style={{ padding: 32, textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.5rem', marginBottom: 8 }}>Report Unavailable</h1>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
            {error || 'No research report was found for this identifier.'}
          </p>
          <Link to="/workspace" className="btn btn-lime btn-sm">Back to Workspace</Link>
        </div>
      </div>
    );
  }

  const validImages = (report.topicImages || []).filter((img) => img?.url?.startsWith('http')).slice(0, 3);

  return (
    <div className="container container-narrow report-shell" style={{ padding: '36px 24px 88px' }}>
      {/* Action Bar */}
      <div className="no-print" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <Link to="/history" className="btn btn-ghost btn-sm">
          <ArrowLeft size={14} /> History
        </Link>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={handleCopyMarkdown} className="btn btn-ghost btn-sm">
            {copiedMsg === 'markdown' ? <Check size={14} color="#5CE0A0" /> : <Copy size={14} />}
            {copiedMsg === 'markdown' ? 'Copied' : 'Copy Markdown'}
          </button>
          <button type="button" onClick={handleShareUrl} className="btn btn-ghost btn-sm">
            {copiedMsg === 'share' ? <Check size={14} color="#5CE0A0" /> : <Share2 size={14} />}
            {copiedMsg === 'share' ? 'Link Copied' : 'Share Link'}
          </button>
          <button type="button" onClick={() => window.print()} className="btn btn-lime btn-sm">
            <Printer size={14} /> Print / PDF
          </button>
        </div>
      </div>

      {/* 1. CINEMATIC REPORT HERO */}
      <header className="cosmic-card" style={{ padding: '32px 28px', marginBottom: 28, borderColor: 'var(--border-medium)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className={`status-pill ${report.isDemo ? 'status-partial' : 'status-lime'}`}>
              {report.isDemo ? 'DEMO BENCHMARK' : 'LIVE INVESTIGATION'}
            </span>
            <span className="status-pill" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
              {report.category}
            </span>
          </div>
          {report.createdAt && (
            <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              {new Date(report.createdAt).toLocaleString()}
            </span>
          )}
        </div>

        <h1 style={{ fontSize: 'clamp(1.75rem, 3.6vw, 2.55rem)', marginBottom: 14 }}>
          {report.title}
        </h1>

        <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginBottom: 18 }}>
          <strong style={{ color: 'var(--text-primary)' }}>Inquiry:</strong> &ldquo;{report.query}&rdquo;
        </p>

        {report.partialWarning && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 8, background: 'var(--status-partial-bg)', color: 'var(--status-partial)', fontSize: '0.86rem' }}>
            <AlertTriangle size={16} />
            <span>Partial synthesis notice: {report.partialWarning}</span>
          </div>
        )}
      </header>

      {/* 2. EXECUTIVE SUMMARY & KEY FINDINGS (Light Editorial Reading Card) */}
      <section
        className="editorial-section"
        style={{
          background: 'var(--bg-editorial-card)',
          color: 'var(--text-editorial)',
          borderRadius: 'var(--radius-lg)',
          padding: '28px 28px',
          marginBottom: 28,
          border: '1px solid var(--border-editorial)'
        }}
      >
        <div className="mono" style={{ fontSize: '0.74rem', color: '#2949B8', fontWeight: 700, marginBottom: 6 }}>
          EXECUTIVE SUMMARY
        </div>
        <h2 style={{ color: 'var(--text-editorial)', fontSize: '1.45rem', marginBottom: 12 }}>Overview &amp; Key Findings</h2>
        <p style={{ color: 'var(--text-editorial-muted)', fontSize: '1rem', marginBottom: 20 }}>
          {report.executiveSummary || 'Summary unavailable.'}
        </p>

        {report.keyFindings?.length > 0 && (
          <ul style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingLeft: 20 }}>
            {report.keyFindings.map((finding, idx) => (
              <li key={idx} style={{ color: 'var(--text-editorial)', fontSize: '0.96rem', lineHeight: 1.5 }}>
                {finding}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 3. DATA VISUALIZATIONS (Only when real data exists) */}
      <section style={{ marginBottom: 32 }}>
        <ReportCharts report={report} />
      </section>

      {/* 4. TOPIC VISUALS (Only when genuine Tavily URLs exist) */}
      {validImages.length > 0 && (
        <section style={{ marginBottom: 32 }}>
          <h2 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Topic Visual Context</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            {validImages.map((img, i) => (
              <figure key={i} className="cosmic-card" style={{ overflow: 'hidden' }}>
                <img
                  src={img.url}
                  alt={img.description || report.query}
                  loading="lazy"
                  style={{ width: '100%', height: 160, objectFit: 'cover', display: 'block' }}
                  onError={(e) => { e.currentTarget.closest('figure').style.display = 'none'; }}
                />
                <figcaption className="mono" style={{ padding: 10, fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {img.description || 'Retrieved web image'}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* 5. CLAIM VERIFICATION */}
      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>
          Claim Verification ({report.claims?.length || 0})
        </h2>
        <ClaimVerificationList claims={report.claims} sources={report.sources} />
      </section>

      {/* 6. CONFLICT ANALYSIS & CONSENSUS */}
      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>Conflict &amp; Consensus Analysis</h2>
        <ConflictAnalysisPanel conflicts={report.conflicts} consensusRating={report.consensusRating} />
      </section>

      {/* 7. CONCLUSION & LIMITATIONS */}
      <section
        className="editorial-section"
        style={{
          background: 'var(--bg-editorial-card)',
          color: 'var(--text-editorial)',
          borderRadius: 'var(--radius-lg)',
          padding: '26px 28px',
          marginBottom: 36,
          border: '1px solid var(--border-editorial)'
        }}
      >
        <h2 style={{ color: 'var(--text-editorial)', fontSize: '1.35rem', marginBottom: 10 }}>Conclusion &amp; Limitations</h2>
        <p style={{ color: 'var(--text-editorial)', fontWeight: 500, marginBottom: 16 }}>
          {report.conclusion || 'Investigation complete.'}
        </p>

        {report.limitations?.length > 0 && (
          <div>
            <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-editorial-muted)', fontWeight: 700, marginBottom: 6 }}>
              METHODOLOGY &amp; LIMITATIONS
            </div>
            <ul style={{ paddingLeft: 18, color: 'var(--text-editorial-muted)', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {report.limitations.map((lim, i) => (
                <li key={i}>{lim}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 8. SOURCES & CITATIONS */}
      <section>
        <h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>
          Sources &amp; Citations ({report.sources?.length || 0})
        </h2>
        <SourceExplorer sources={report.sources} />
      </section>
    </div>
  );
}
