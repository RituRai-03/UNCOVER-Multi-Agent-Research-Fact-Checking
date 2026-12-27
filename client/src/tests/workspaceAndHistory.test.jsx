import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WorkspacePage from '../pages/WorkspacePage.jsx';
import HistoryPage from '../pages/HistoryPage.jsx';

const mockNavigate = vi.fn();
const mockRunDemoInvestigation = vi.fn();
const mockFetchResearchHistory = vi.fn();
const mockDeleteHistoryItemById = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate
  };
});

vi.mock('../context/ResearchContext.jsx', () => ({
  useResearch: () => ({
    pipelineStatus: 'IDLE',
    agents: {
      research: { status: 'PENDING' },
      factChecker: { status: 'PENDING' },
      conflictAnalyst: { status: 'PENDING' },
      reportGenerator: { status: 'PENDING' }
    },
    activeReport: null,
    setActiveReport: vi.fn(),
    partialOutputs: null,
    errorInfo: null,
    emptyInfo: null,
    elapsedMs: 0,
    runLiveInvestigation: vi.fn(),
    runDemoInvestigation: mockRunDemoInvestigation,
    cancelInvestigation: vi.fn(),
    resetWorkspace: vi.fn()
  }),
  AGENT_DEFS: [
    { key: 'research', name: 'Research Agent', role: 'Evidence Retrieval', color: '#70B8FF' },
    { key: 'factChecker', name: 'Fact-Checker', role: 'Claim Verification', color: '#D7FF3C' },
    { key: 'conflictAnalyst', name: 'Conflict Analyst', role: 'Disagreement Detection', color: '#FF7566' },
    { key: 'reportGenerator', name: 'Report Generator', role: 'Dossier Synthesis', color: '#9D8CFF' }
  ]
}));

vi.mock('../services/researchService.js', () => ({
  fetchResearchHistory: (...args) => mockFetchResearchHistory(...args),
  deleteHistoryItemById: (...args) => mockDeleteHistoryItemById(...args)
}));

describe('WorkspacePage and HistoryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates short query, loads example topics, and runs Demo Mode', async () => {
    mockRunDemoInvestigation.mockResolvedValue({ id: 'demo-1' });

    render(
      <MemoryRouter>
        <WorkspacePage />
      </MemoryRouter>
    );

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'ab' } });
    fireEvent.submit(textarea.closest('form'));

    expect(await screen.findByText(/at least 3 characters/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /AI in Education/i }));
    expect(textarea.value).toMatch(/generative AI/i);

    const demoToggle = screen.getByRole('checkbox');
    fireEvent.click(demoToggle);
    fireEvent.submit(textarea.closest('form'));

    await waitFor(() => {
      expect(mockRunDemoInvestigation).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/report');
    });
  });

  it('loads HistoryPage items, filters by status, and deletes with confirmation', async () => {
    mockFetchResearchHistory.mockResolvedValue({
      items: [
        {
          _id: 'hist-1',
          query: 'Global solar power capacity 2024',
          status: 'COMPLETED',
          depth: 'standard',
          createdAt: '2026-01-10T10:00:00.000Z',
          reportId: 'rep-1'
        }
      ]
    });
    mockDeleteHistoryItemById.mockResolvedValue({ deleted: true });

    render(
      <MemoryRouter>
        <HistoryPage />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: /Global solar power capacity 2024/i })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Filter by status/i), {
      target: { value: 'COMPLETED' }
    });

    await waitFor(() => {
      expect(mockFetchResearchHistory).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'COMPLETED' })
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /Delete/i }));
    const confirmBtn = await screen.findByRole('button', { name: /Confirm Delete|Delete Permanently/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(mockDeleteHistoryItemById).toHaveBeenCalledWith('hist-1');
    });
  });
});
