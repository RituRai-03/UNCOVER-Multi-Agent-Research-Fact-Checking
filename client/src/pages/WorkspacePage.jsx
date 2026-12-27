/**
 * UNCOVER - Research Workspace Page
 * Supports live 4-agent execution against Express/MongoDB backend as well as
 * explicit offline Demo Mode benchmarks, with validation, cancel, retry, and partial recovery.
 */

import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Play, Square, RotateCcw, Sparkles, ExternalLink, AlertCircle } from 'lucide-react';
import { useResearch } from '../context/ResearchContext.jsx';
import { DEMO_DATASETS, findDemoDatasetByQuery } from '../utils/demoDatasets.js';
import { normalizeReportRecord } from '../utils/reportMapper.js';
import AgentWorkflowGrid from '../components/workspace/AgentWorkflowGrid.jsx';

const EXAMPLE_TOPICS = [
  { label: 'AI in Education', query: 'How is generative AI changing higher education?' },
  { label: 'Global Solar 2 TW', query: 'Did global solar power capacity surpass 2 terawatts in 2024, and what are the conflicting manufacturer estimates?' },
  { label: 'Social Media & Attention', query: 'What does current research say about social media and attention?' },
  { label: 'Quantum Advantage', query: 'What are the practical limits of quantum computing today?' }
];

export default function WorkspacePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    pipelineStatus,
    agents,
    activeReport,
    setActiveReport,
    partialOutputs,
    errorInfo,
    emptyInfo,
    elapsedMs,
    runLiveInvestigation,
    runDemoInvestigation,
    cancelInvestigation,
    resetWorkspace
  } = useResearch();

  const [query, setQuery] = useState(() => searchParams.get('query') || '');
  const [depth, setDepth] = useState('standard');
  const [demoMode, setDemoMode] = useState(false);
  const [validationErr, setValidationErr] = useState('');

  useEffect(() => {
    const urlQuery = searchParams.get('query');
    if (urlQuery) setQuery(urlQuery);
  }, [searchParams]);

  const isRunning = pipelineStatus === 'RUNNING';
  const completedCount = Object.values(agents).filter((a) => a.status === 'COMPLETED').length;
  const progressPct = pipelineStatus === 'IDLE' ? 0 : Math.round((completedCount / 4) * 100);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationErr('');
    const clean = query.trim();

    if (clean.length < 3) {
      setValidationErr('Please enter at least 3 characters for your research question.');
      return;
    }
    if (clean.length > 500) {
      setValidationErr('Research question cannot exceed 500 characters.');
      return;
    }

    if (demoMode) {
      const matched = findDemoDatasetByQuery(clean) || DEMO_DATASETS[0];
      const result = await runDemoInvestigation(matched);
      if (result) {
        navigate('/report');
      }
      return;
    }

    try {
      const report = await runLiveInvestigation({ query: clean, selectedDepth: depth });
      if (report && report.id) {
        navigate(`/report/${report.id}`);
      } else if (report) {
        navigate('/report');
      }
    } catch {
      // Error state is managed cleanly by ResearchContext
    }
  };

  const handleOpenPartial = () => {
    if (!partialOutputs?.researchOutput) return;
    const ro = partialOutputs.researchOutput;
    const fc = partialOutputs.factCheckerOutput || {
      claims: (ro.extractedClaims || []).map((c) => ({
        ...c,
        status: 'UNVERIFIED',
        rationale: 'Preserved from Stage 1 before downstream interruption.'
      }))
    };
    const partial = normalizeReportRecord({
      isDemo: false,
      query: query.trim(),
      researchAgent: ro,
      factCheckerAgent: fc,
      conflictAnalystAgent: partialOutputs.conflictOutput || { conflicts: [], consensusRating: null },
      reportGeneratorAgent: {
        dossierTitle: `Partial Investigation: ${query.trim()}`,
        executiveSummary: `Partial results preserved from ${ro.sources?.length || 0} retrieved sources.`,
        keyFindings: (fc.claims || []).slice(0, 4).map((c) => c.statement),
        limitations: ['Pipeline interrupted before final synthesis; showing only verified upstream sources and claims.'],
        conclusion: 'Retry the full pipeline when ready.',
        partialWarning: errorInfo?.message || 'Downstream stage interrupted.'
      }
    });
    setActiveReport(partial);
    navigate('/report');
  };

  const discoveredSources = partialOutputs?.researchOutput?.sources || [];

  return (
    <div className="container" style={{ padding: '40px 24px 80px', maxWidth: 1080 }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div>
          <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--accent-lime)', marginBottom: 6 }}>
            MULTI-AGENT STUDIO
          </div>
          <h1 style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.4rem)' }}>Research Workspace</h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '7px 14px',
              borderRadius: 'var(--radius-full)',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-medium)',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <input
              type="checkbox"
              checked={demoMode}
              onChange={(e) => setDemoMode(e.target.checked)}
              disabled={isRunning}
            />
            <span>{demoMode ? 'Demo Benchmark Mode' : 'Live API Mode'}</span>
          </label>

          {pipelineStatus !== 'IDLE' && (
            <span className="mono status-pill status-lime">
              {(elapsedMs / 1000).toFixed(1)}s
            </span>
          )}
        </div>
      </div>

      {/* Research Input Card */}
      <form onSubmit={handleSubmit} className="cosmic-card" style={{ padding: 24, marginBottom: 24 }} noValidate>
        <label htmlFor="workspaceQueryInput" style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, marginBottom: 10 }}>
          What claim, topic, or question should UNCOVER investigate?
        </label>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 250, position: 'relative' }}>
            <Search
              size={18}
              style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
            />
            <input
              id="workspaceQueryInput"
              type="text"
              className="cosmic-input"
              style={{ paddingLeft: 42 }}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setValidationErr('');
              }}
              placeholder="e.g. Did global solar capacity surpass 2 terawatts in 2024?"
              maxLength={500}
              disabled={isRunning}
            />
          </div>

          <select
            aria-label="Research depth"
            value={depth}
            onChange={(e) => setDepth(e.target.value)}
            disabled={isRunning}
            className="cosmic-input"
            style={{ width: 'auto', minWidth: 160 }}
          >
            <option value="standard">Standard Depth</option>
            <option value="deep">Deep Search</option>
          </select>

          {isRunning ? (
            <button type="button" onClick={cancelInvestigation} className="btn btn-danger">
              <Square size={15} />
              Cancel
            </button>
          ) : (
            <button type="submit" className="btn btn-lime">
              <Play size={15} />
              Start Research
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>EXAMPLES:</span>
            {EXAMPLE_TOPICS.map((ex) => (
              <button
                key={ex.label}
                type="button"
                disabled={isRunning}
                onClick={() => {
                  setQuery(ex.query);
                  setValidationErr('');
                }}
                className="btn btn-ghost btn-sm"
                style={{ fontSize: '0.76rem' }}
              >
                <Sparkles size={12} color="#D7FF3C" />
                {ex.label}
              </button>
            ))}
          </div>

          <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            {query.length} / 500
          </span>
        </div>

        {validationErr && (
          <div role="alert" style={{ marginTop: 12, color: 'var(--status-disputed)', fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertCircle size={15} />
            {validationErr}
          </div>
        )}
      </form>

      {/* Progress Bar */}
      {pipelineStatus !== 'IDLE' && (
        <div className="cosmic-card" style={{ padding: 18, marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 8 }}>
            <span className="mono" style={{ color: 'var(--text-secondary)' }}>
              PIPELINE STATUS: <strong style={{ color: 'var(--accent-lime)' }}>{pipelineStatus}</strong>
            </span>
            <span className="mono">{progressPct}% ({completedCount}/4 agents)</span>
          </div>
          <div style={{ height: 8, borderRadius: 99, background: 'rgba(244,246,251,0.08)', overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.max(progressPct, isRunning ? 8 : 0)}%`,
                height: '100%',
                background: pipelineStatus === 'FAILED' ? 'var(--status-disputed)' : 'linear-gradient(90deg, #6C9BFF, #D7FF3C)',
                transition: 'width 300ms ease'
              }}
            />
          </div>
        </div>
      )}

      {/* Honest Error / Empty States */}
      {emptyInfo && (
        <div className="cosmic-card" style={{ padding: 22, marginBottom: 24, borderColor: 'rgba(247, 201, 72, 0.45)' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: 6, color: 'var(--status-partial)' }}>No Web Sources Matched</h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 14 }}>{emptyInfo.reason}</p>
          <button type="button" onClick={resetWorkspace} className="btn btn-ghost btn-sm">
            <RotateCcw size={14} /> Refine Query
          </button>
        </div>
      )}

      {errorInfo && (
        <div role="alert" className="cosmic-card" style={{ padding: 22, marginBottom: 24, borderColor: 'rgba(255, 117, 102, 0.5)' }}>
          <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--status-disputed)', marginBottom: 4 }}>
            {errorInfo.code}
          </div>
          <h3 style={{ fontSize: '1.1rem', marginBottom: 8 }}>Investigation Halted</h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 16 }}>{errorInfo.message}</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" onClick={handleSubmit} className="btn btn-lime btn-sm">
              <RotateCcw size={14} /> Retry
            </button>
            {discoveredSources.length > 0 && (
              <button type="button" onClick={handleOpenPartial} className="btn btn-ghost btn-sm">
                Inspect Partial Sources ({discoveredSources.length})
              </button>
            )}
          </div>
        </div>
      )}

      {/* Four-Agent Connected Nodes */}
      <AgentWorkflowGrid agents={agents} />

      {/* Live Source Discovery Preview */}
      {discoveredSources.length > 0 && (
        <section className="cosmic-card" style={{ padding: 20, marginTop: 24 }}>
          <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--accent-blue)', marginBottom: 10 }}>
            DISCOVERED SOURCES ({discoveredSources.length})
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            {discoveredSources.map((src) => (
              <a
                key={src.id}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: 12,
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(6,8,15,0.55)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4
                }}
              >
                <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--accent-lime)' }}>
                  {src.citationKey} {src.publisher}
                </div>
                <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{src.title}</div>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  Open <ExternalLink size={11} />
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Completed Action */}
      {pipelineStatus === 'COMPLETED' && activeReport && (
        <div style={{ marginTop: 24, textAlign: 'right' }}>
          <button
            type="button"
            onClick={() => navigate(activeReport.id ? `/report/${activeReport.id}` : '/report')}
            className="btn btn-lime"
          >
            Open Full Report &rarr;
          </button>
        </div>
      )}
    </div>
  );
}
