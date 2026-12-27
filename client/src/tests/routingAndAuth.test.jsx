import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App.jsx';
import Navbar from '../components/common/Navbar.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => mockUseAuth(),
  AuthProvider: ({ children }) => children
}));

vi.mock('../context/ResearchContext.jsx', () => ({
  useResearch: () => ({
    pipelineStatus: 'IDLE',
    agents: {},
    activeReport: null,
    setActiveReport: vi.fn(),
    partialOutputs: null,
    errorInfo: null,
    emptyInfo: null,
    elapsedMs: 0,
    runLiveInvestigation: vi.fn(),
    runDemoInvestigation: vi.fn(),
    cancelInvestigation: vi.fn(),
    resetWorkspace: vi.fn()
  }),
  ResearchProvider: ({ children }) => children,
  AGENT_DEFS: []
}));

describe('App routing, ProtectedRoute, Auth pages, and Navbar', () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      user: null,
      token: null,
      loading: false,
      isAuthenticated: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshProfile: vi.fn()
    });
  });

  it('redirects unauthenticated users from /workspace to /login', async () => {
    render(
      <MemoryRouter initialEntries={['/workspace']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: /Sign in to UNCOVER/i })).toBeInTheDocument();
  });

  it('renders NotFoundPage on unknown routes', async () => {
    render(
      <MemoryRouter initialEntries={['/non-existent-route']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText(/404/i)).toBeInTheDocument();
  });

  it('validates LoginPage inputs and calls login on valid submission', async () => {
    const loginFn = vi.fn().mockResolvedValue({ id: 'u1' });
    mockUseAuth.mockReturnValue({
      user: null,
      isAuthenticated: false,
      loading: false,
      login: loginFn
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <LoginPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/valid email/i);

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'Ada@Example.com' }
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'Secret123' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(loginFn).toHaveBeenCalledWith({
        email: 'ada@example.com',
        password: 'Secret123'
      });
    });
  });

  it('validates RegisterPage password strength and calls register', async () => {
    const registerFn = vi.fn().mockResolvedValue({ id: 'u2' });
    mockUseAuth.mockReturnValue({
      user: null,
      isAuthenticated: false,
      loading: false,
      register: registerFn
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <RegisterPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: 'Ada Lovelace' }
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'ada@example.com' }
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'weak' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 8 characters/i);
    expect(registerFn).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'StrongPass1' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    await waitFor(() => {
      expect(registerFn).toHaveBeenCalledWith({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'StrongPass1'
      });
    });
  });

  it('renders authenticated Navbar links and calls logout when Sign Out is clicked', () => {
    const logoutFn = vi.fn();
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      user: { name: 'Ada Lovelace', email: 'ada@example.com' },
      logout: logoutFn
    });

    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Explore/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Workspace/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /History/i })).toBeInTheDocument();

    const signOutBtn = screen.getByRole('button', { name: /Log out/i });
    fireEvent.click(signOutBtn);
    expect(logoutFn).toHaveBeenCalledTimes(1);
  });
});
