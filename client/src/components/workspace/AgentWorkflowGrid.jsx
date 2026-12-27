/**
 * UNCOVER - Four-Agent Connected Workflow Visualization
 * Displays honest, backend-driven execution status for ResearchAgent,
 * FactCheckerAgent, ConflictAnalystAgent, and ReportGeneratorAgent.
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, ChevronUp, CheckCircle2, AlertTriangle, Loader2, Clock } from 'lucide-react';
import { AGENT_DEFS } from '../../context/ResearchContext.jsx';
import { AgentEmblemSvg } from '../../assets/CosmicIllustrations.jsx';

function renderStatusBadge(status) {
  if (status === 'RUNNING') {
    return (
      <span className="status-pill status-lime">
        <Loader2 size={12} style={{ animation: 'orbitSpin 1.1s linear infinite' }} />
        RUNNING
      </span>
    );
  }
  if (status === 'COMPLETED') {
    return (
      <span className="status-pill status-verified">
        <CheckCircle2 size={12} />
        COMPLETED
      </span>
    );
  }
  if (status === 'FAILED') {
    return (
      <span className="status-pill status-disputed">
        <AlertTriangle size={12} />
        FAILED
      </span>
    );
  }
  return (
    <span className="status-pill" style={{ color: 'var(--text-muted)', borderColor: 'var(--border-subtle)' }}>
      <Clock size={12} />
      WAITING
    </span>
  );
}

export default function AgentWorkflowGrid({ agents }) {
  const [openLogs, setOpenLogs] = useState({});

  const toggleLogs = (id) => {
    setOpenLogs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: 16
      }}
      role="region"
      aria-label="Four-agent execution workflow"
    >
      {AGENT_DEFS.map((def, idx) => {
        const state = agents[def.id] || { status: 'WAITING', message: '', logs: [] };
        const isRunning = state.status === 'RUNNING';
        const isCompleted = state.status === 'COMPLETED';
        const isFailed = state.status === 'FAILED';
        const hasLogs = Array.isArray(state.logs) && state.logs.length > 0;

        return (
          <motion.article
            key={def.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: idx * 0.05 }}
            className="cosmic-card"
            style={{
              padding: 20,
              borderColor: isRunning
                ? 'var(--accent-lime)'
                : isFailed
                ? 'rgba(255, 117, 102, 0.5)'
                : isCompleted
                ? 'rgba(92, 224, 160, 0.4)'
                : 'var(--border-subtle)',
              boxShadow: isRunning ? '0 0 24px rgba(215, 255, 60, 0.12)' : 'var(--shadow-card)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <AgentEmblemSvg agentKey={def.stepKey} />
                <div>
                  <div className="mono" style={{ fontSize: '0.7rem', color: def.accent, fontWeight: 700 }}>
                    STAGE {def.number}
                  </div>
                  <h3 style={{ fontSize: '1rem' }}>{def.title}</h3>
                </div>
              </div>
              {renderStatusBadge(state.status)}
            </div>

            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', minHeight: 38 }}>
              {state.message}
            </p>

            {hasLogs && (
              <div>
                <button
                  type="button"
                  onClick={() => toggleLogs(def.id)}
                  className="btn btn-ghost btn-sm"
                  style={{ width: '100%', justifyContent: 'space-between', fontSize: '0.76rem' }}
                  aria-expanded={Boolean(openLogs[def.id])}
                >
                  <span>Execution logs ({state.logs.length})</span>
                  {openLogs[def.id] ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>

                {openLogs[def.id] && (
                  <div
                    className="mono"
                    style={{
                      marginTop: 8,
                      padding: 10,
                      borderRadius: 'var(--radius-xs)',
                      background: 'rgba(6, 8, 15, 0.8)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '0.74rem',
                      color: 'var(--text-secondary)',
                      maxHeight: 130,
                      overflowY: 'auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4
                    }}
                  >
                    {state.logs.map((line, i) => (
                      <div key={i}>&rsaquo; {line}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.article>
        );
      })}
    </div>
  );
}
