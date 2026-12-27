import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ClaimVerificationList from '../components/report/ClaimVerificationList.jsx';
import ConflictAnalysisPanel from '../components/report/ConflictAnalysisPanel.jsx';
import ReportPage from '../pages/ReportPage.jsx';
import { buildReportMarkdown, normalizeReportRecord } from '../utils/reportMapper.js';
import { DEMO_DATASETS } from '../utils/demoDatasets.js';

const mockUseResearch = vi.fn();

vi.mock('../context/ResearchContext.jsx', () => ({
  useResearch: () => mockUseResearch()
}));

vi.mock('../services/researchService.js', () => ({
  fetchReportById: vi.fn()
}));

describe('Report components and markdown export', () => {
  const sampleClaims = [
    {
      id: 'c1',
      statement: 'Solar installations grew rapidly in 2024.',
      status: 'VERIFIED',
      confidenceScore: 0.92,
      rationale: 'Multiple industry datasets confirm strong growth.',
      evidenceQuotes: [{ sourceId: 's1', quote: 'Global solar additions reached record highs.' }],
      supportingSources: ['s1'],
      contradictingSources: []
    },
    {
      id: 'c2',
      statement: 'All manufacturers agree on exact 2024 module totals.',
      status: 'DISPUTED',
      confidenceScore: 0.45,
      rationale: 'Methodologies differ across trade bodies.',
      evidenceQuotes: [],
      supportingSources: [],
      contradictingSources: ['s2']
    }
  ];

  const sampleSources = [
    { id: 's1', title: 'IEA Solar Report', url: 'https://example.org/iea', domain: 'example.org' },
    { id: 's2', title: 'Industry Trade Brief', url: 'https://example.org/trade', domain: 'example.org' }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('filters claims by verification status in ClaimVerificationList', () => {
    render(<ClaimVerificationList claims={sampleClaims} sources={sampleSources} />);

    expect(screen.getByText(/Solar installations grew rapidly in 2024/i)).toBeInTheDocument();
    expect(screen.getByText(/All manufacturers agree on exact 2024 module totals/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Contradicted \(1\)/i }));

    expect(screen.queryByText(/Solar installations grew rapidly in 2024/i)).not.toBeInTheDocument();
    expect(screen.getByText(/All manufacturers agree on exact 2024 module totals/i)).toBeInTheDocument();
  });

  it('renders both explicit conflicts and honest empty state in ConflictAnalysisPanel', () => {
    const { rerender } = render(<ConflictAnalysisPanel conflicts={[]} />);
    expect(screen.getByText(/NO EXPLICIT CONFLICTS DETECTED/i)).toBeInTheDocument();

    rerender(
      <ConflictAnalysisPanel
        consensusRating="PARTIAL_CONSENSUS"
        conflicts={[
          {
            id: 'conf-1',
            topic: '2024 Capacity Methodology',
            severity: 'HIGH',
            sourceA: { name: 'Agency A', position: 'Counts grid-connected AC capacity' },
            sourceB: { name: 'Agency B', position: 'Counts DC module shipments' },
            explanation: 'AC vs DC accounting creates a 15-20% gap.'
          }
        ]}
      />
    );

    expect(screen.getByText(/2024 Capacity Methodology/i)).toBeInTheDocument();
    expect(screen.getByText(/Counts grid-connected AC capacity/i)).toBeInTheDocument();
    expect(screen.getByText(/Counts DC module shipments/i)).toBeInTheDocument();
  });

  it('generates structured markdown from a normalized report', () => {
    const normalized = normalizeReportRecord(DEMO_DATASETS[0]);
    const md = buildReportMarkdown(normalized);

    expect(md).toContain(`# ${normalized.title}`);
    expect(md).toContain('## Executive Summary');
    expect(md).toContain('## Sources');
  });

  it('renders ReportPage when activeReport is populated', () => {
    const normalized = normalizeReportRecord(DEMO_DATASETS[0]);
    mockUseResearch.mockReturnValue({
      activeReport: normalized,
      setActiveReport: vi.fn()
    });

    render(
      <MemoryRouter initialEntries={['/report']}>
        <ReportPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(normalized.title);
    expect(screen.getByText(/Executive Summary/i)).toBeInTheDocument();
  });
});
