import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LandingPage from '../pages/LandingPage.jsx';

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    isAuthenticated: false,
    user: null
  })
}));

describe('Redesigned Multi-Scene LandingPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all six contrasting scenes and primary CTAs', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/ENTER\s*THE\s*UNKNOWN\./i);
    expect(screen.getAllByRole('link', { name: /Start Researching/i })[0]).toHaveAttribute('href', '/workspace');
    expect(screen.getByText(/FLUENT ANSWERS/i)).toBeInTheDocument();
    expect(screen.getByText(/SEPARATE THE SEARCH FROM THE VERDICT/i)).toBeInTheDocument();
    expect(screen.getByText(/FOUR STAGES FROM QUERY TO VERIFIED RECORD/i)).toBeInTheDocument();
    expect(screen.getByText(/INSPECT EVERY CLAIM, CONFLICT & SOURCE/i)).toBeInTheDocument();
    expect(screen.getByText(/GO BEYOND INFORMATION\./i)).toBeInTheDocument();
  });

  it('switches active agent stage and dossier preview tabs', async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    const conflictTab = screen.getByRole('tab', { name: /Conflict Analyst/i });
    fireEvent.click(conflictTab);
    expect(conflictTab).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText(/ACTIVE MODULE · UNIT 03/i)).toBeInTheDocument();

    const sourcesTab = screen.getByRole('tab', { name: 'Sources' });
    fireEvent.click(sourcesTab);
    expect(sourcesTab).toHaveAttribute('aria-selected', 'true');
  });
});
