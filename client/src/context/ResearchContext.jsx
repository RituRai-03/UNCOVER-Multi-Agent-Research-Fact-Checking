/**
 * UNCOVER - Research Session Context & Honest 4-Agent Pipeline Hook
 * Executes ResearchAgent -> FactCheckerAgent -> ConflictAnalystAgent -> ReportGeneratorAgent
 * sequentially against the real Express backend (or explicit Demo benchmarks).
 * Never fabricates progress or substitutes fake data on failure.
 */

import { createContext, useContext, useState, useRef, useCallback } from 'react';
import { runResearchStep } from '../services/researchService.js';
import { normalizeReportRecord } from '../utils/reportMapper.js';

const ResearchContext = createContext(null);

export const AGENT_DEFS = [
  {
    id: 'agent_research',
    stepKey: 'research',
    number: '01',
    name: 'ResearchAgent',
    title: 'Research Agent',
    role: 'Web Grounding & Claim Extraction',
    accent: 'var(--accent-blue)'
  },
  {
    id: 'agent_factchecker',
    stepKey: 'factchecker',
    number: '02',
    name: 'FactCheckerAgent',
    title: 'Fact-Checker Agent',
    role: 'Evidence Corroboration & Status',
    accent: 'var(--accent-lime)'
  },
  {
    id: 'agent_conflict',
    stepKey: 'conflict',
    number: '03',
    name: 'ConflictAnalystAgent',
    title: 'Conflict Analyst',
    role: 'Discrepancy & Methodology Audit',
    accent: 'var(--accent-violet)'
  },
  {
    id: 'agent_report',
    stepKey: 'report',
    number: '04',
    name: 'ReportGeneratorAgent',
    title: 'Report Generator',
    role: 'Structured Dossier Synthesis',
    accent: 'var(--status-verified)'
  }
];

function createInitialAgents() {
  return {
    agent_research: { status: 'WAITING', message: 'Awaiting research query...', logs: [] },
    agent_factchecker: { status: 'WAITING', message: 'Awaiting extracted claims...', logs: [] },
    agent_conflict: { status: 'WAITING', message: 'Awaiting verification outcomes...', logs: [] },
    agent_report: { status: 'WAITING', message: 'Awaiting cross-analysis synthesis...', logs: [] }
  };
}

export function ResearchProvider({ children }) {
  const [pipelineStatus, setPipelineStatus] = useState('IDLE'); // IDLE | RUNNING | COMPLETED | EMPTY | FAILED | CANCELLED
  const [activeQuery, setActiveQuery] = useState('');
  const [depth, setDepth] = useState('standard');
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [agents, setAgents] = useState(createInitialAgents);
  const [activeReport, setActiveReport] = useState(null);
  const [partialOutputs, setPartialOutputs] = useState(null);
  const [errorInfo, setErrorInfo] = useState(null);
  const [emptyInfo, setEmptyInfo] = useState(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  const abortRef = useRef(null);
  const timerRef = useRef(null);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const updateAgent = useCallback((agentId, patch) => {
    setAgents((prev) => ({
      ...prev,
      [agentId]: {
        ...prev[agentId],
        ...patch,
        logs: patch.logs !== undefined ? patch.logs : prev[agentId].logs
      }
    }));
  }, []);

  const cancelInvestigation = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    stopTimer();
    setPipelineStatus('CANCELLED');
  }, [stopTimer]);

  const resetWorkspace = useCallback(() => {
    cancelInvestigation();
    setPipelineStatus('IDLE');
    setAgents(createInitialAgents());
    setErrorInfo(null);
    setEmptyInfo(null);
    setPartialOutputs(null);
    setElapsedMs(0);
  }, [cancelInvestigation]);

  const runLiveInvestigation = useCallback(
    async ({ query, selectedDepth = 'standard' }) => {
      const cleanQuery = String(query || '').trim();
      if (cleanQuery.length < 3) {
        throw new Error('Research query must be at least 3 characters.');
      }

      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const startedAt = Date.now();
      stopTimer();
      setElapsedMs(0);
      timerRef.current = setInterval(() => {
        setElapsedMs(Date.now() - startedAt);
      }, 200);

      setIsDemoMode(false);
      setActiveQuery(cleanQuery);
      setDepth(selectedDepth);
      setPipelineStatus('RUNNING');
      setAgents(createInitialAgents());
      setErrorInfo(null);
      setEmptyInfo(null);
      setPartialOutputs(null);
      setActiveReport(null);

      let researchOut = null;
      let factCheckerOut = null;
      let conflictOut = null;
      let currentAgentId = 'agent_research';

      try {
        // Stage 1: ResearchAgent
        updateAgent('agent_research', { status: 'RUNNING', message: 'Searching web sources via Tavily...' });
        const step1 = await runResearchStep({
          step: 'research',
          query: cleanQuery,
          depth: selectedDepth,
          inputData: {},
          signal: controller.signal
        });
        researchOut = step1.data;

        if (researchOut?.isEmptyResult) {
          stopTimer();
          setElapsedMs(Date.now() - startedAt);
          updateAgent('agent_research', {
            status: 'COMPLETED',
            message: '0 matching web sources returned.',
            logs: researchOut.executionLog || []
          });
          setPipelineStatus('EMPTY');
          setEmptyInfo({ query: cleanQuery, reason: researchOut.emptyReason });
          return null;
        }

        updateAgent('agent_research', {
          status: 'COMPLETED',
          message: `Retrieved ${(researchOut.sources || []).length} sources & ${(researchOut.extractedClaims || []).length} claims.`,
          logs: researchOut.executionLog || []
        });
        setPartialOutputs({ researchOutput: researchOut });

        // Stage 2: FactCheckerAgent
        currentAgentId = 'agent_factchecker';
        updateAgent('agent_factchecker', { status: 'RUNNING', message: 'Cross-checking claims against primary snippets...' });
        const step2 = await runResearchStep({
          step: 'factchecker',
          query: cleanQuery,
          depth: selectedDepth,
          inputData: { researchOutput: researchOut },
          signal: controller.signal
        });
        factCheckerOut = step2.data;

        updateAgent('agent_factchecker', {
          status: 'COMPLETED',
          message: `Evaluated ${(factCheckerOut.claims || []).length} claims.`,
          logs: factCheckerOut.executionLog || []
        });
        setPartialOutputs({ researchOutput: researchOut, factCheckerOutput: factCheckerOut });

        // Stage 3: ConflictAnalystAgent
        currentAgentId = 'agent_conflict';
        updateAgent('agent_conflict', { status: 'RUNNING', message: 'Auditing cross-source discrepancies...' });
        const step3 = await runResearchStep({
          step: 'conflict',
          query: cleanQuery,
          depth: selectedDepth,
          inputData: { factCheckerOutput: factCheckerOut, researchOutput: researchOut },
          signal: controller.signal
        });
        conflictOut = step3.data;

        updateAgent('agent_conflict', {
          status: 'COMPLETED',
          message: `${conflictOut.totalConflicts || 0} conflicts detected (${conflictOut.consensusRating || 'DONE'}).`,
          logs: conflictOut.executionLog || []
        });
        setPartialOutputs({ researchOutput: researchOut, factCheckerOutput: factCheckerOut, conflictOutput: conflictOut });

        // Stage 4: ReportGeneratorAgent (persists dossier to MongoDB automatically)
        currentAgentId = 'agent_report';
        updateAgent('agent_report', { status: 'RUNNING', message: 'Synthesizing & saving research report...' });
        const step4 = await runResearchStep({
          step: 'report',
          query: cleanQuery,
          depth: selectedDepth,
          inputData: {
            researchOutput: researchOut,
            factCheckerOutput: factCheckerOut,
            conflictOutput: conflictOut
          },
          signal: controller.signal
        });
        const reportOut = step4.data;

        updateAgent('agent_report', {
          status: 'COMPLETED',
          message: step4.persistence?.persisted ? 'Report synthesized & saved to MongoDB.' : 'Report synthesized.',
          logs: reportOut.executionLog || []
        });

        const totalTime = Date.now() - startedAt;
        stopTimer();
        setElapsedMs(totalTime);

        const normalized = normalizeReportRecord({
          isDemo: false,
          query: cleanQuery,
          executionTimeMs: totalTime,
          persistence: step4.persistence,
          researchAgent: researchOut,
          factCheckerAgent: factCheckerOut,
          conflictAnalystAgent: conflictOut,
          reportGeneratorAgent: reportOut
        });

        setActiveReport(normalized);
        setPipelineStatus('COMPLETED');
        return normalized;
      } catch (err) {
        stopTimer();
        setElapsedMs(Date.now() - startedAt);
        if (err.code === 'REQUEST_CANCELLED') {
          updateAgent(currentAgentId, { status: 'FAILED', message: 'Cancelled by user.' });
          setPipelineStatus('CANCELLED');
          return null;
        }

        updateAgent(currentAgentId, { status: 'FAILED', message: err.message || 'Stage failed.' });
        setPipelineStatus('FAILED');
        setErrorInfo({
          agentId: currentAgentId,
          code: err.code || 'PIPELINE_ERROR',
          message: err.message || 'Research pipeline failed.'
        });
        throw err;
      } finally {
        abortRef.current = null;
      }
    },
    [stopTimer, updateAgent]
  );

  const runDemoInvestigation = useCallback(
    async (dataset) => {
      if (!dataset) return null;
      stopTimer();
      setIsDemoMode(true);
      setActiveQuery(dataset.query);
      setPipelineStatus('RUNNING');
      setErrorInfo(null);
      setEmptyInfo(null);
      setAgents(createInitialAgents());

      const delay = (ms) => new Promise((r) => setTimeout(r, ms));
      const agentPairs = [
        ['agent_research', dataset.researchAgent, `Indexed ${(dataset.researchAgent?.sources || []).length} benchmark sources.`],
        ['agent_factchecker', dataset.factCheckerAgent, `Verified ${(dataset.factCheckerAgent?.claims || []).length} benchmark claims.`],
        ['agent_conflict', dataset.conflictAnalystAgent, `Identified ${(dataset.conflictAnalystAgent?.conflicts || []).length} discrepancies.`],
        ['agent_report', dataset.reportGeneratorAgent, 'Compiled explicit Demo benchmark report.']
      ];

      for (const [id, data, msg] of agentPairs) {
        updateAgent(id, { status: 'RUNNING', message: 'Processing benchmark...' });
        await delay(260);
        updateAgent(id, { status: 'COMPLETED', message: msg, logs: data?.executionLog || [] });
      }

      const normalized = normalizeReportRecord(dataset);
      setActiveReport(normalized);
      setPipelineStatus('COMPLETED');
      return normalized;
    },
    [stopTimer, updateAgent]
  );

  return (
    <ResearchContext.Provider
      value={{
        pipelineStatus,
        activeQuery,
        depth,
        isDemoMode,
        setIsDemoMode,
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
      }}
    >
      {children}
    </ResearchContext.Provider>
  );
}

export function useResearch() {
  const ctx = useContext(ResearchContext);
  if (!ctx) {
    throw new Error('useResearch must be used inside ResearchProvider');
  }
  return ctx;
}
