import { vi, describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import api from '../api/axios';

vi.mock('../api/axios', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    patch: vi.fn(),
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
  },
}));

const mockLogin = vi.fn();
const mockRegister = vi.fn();
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ login: mockLogin, register: mockRegister, user: null, logout: vi.fn(), isAuthenticated: false }),
}));

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('frontend auth workflows', () => {
  it('submits valid login credentials', async () => {
    mockLogin.mockResolvedValue({ id: '1', name: 'Ada', email: 'ada@example.com', role: 'responder' });
    render(<MemoryRouter><LoginPage /></MemoryRouter>);
    await userEvent.type(screen.getByPlaceholderText('you@company.com'), 'ada@example.com');
    await userEvent.type(screen.getByPlaceholderText('Enter your password'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(mockLogin).toHaveBeenCalledWith('ada@example.com', 'password123');
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });

  it('shows validation error for invalid login email', async () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('shows API error on invalid credentials', async () => {
    mockLogin.mockRejectedValue({ response: { data: { message: 'Invalid email or password' } } });
    render(<MemoryRouter><LoginPage /></MemoryRouter>);
    await userEvent.type(screen.getByPlaceholderText('you@company.com'), 'ada@example.com');
    await userEvent.type(screen.getByPlaceholderText('Enter your password'), 'wrongpass');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
  });

  it('validates password confirmation on registration', async () => {
    render(<MemoryRouter><RegisterPage /></MemoryRouter>);
    await userEvent.type(screen.getByPlaceholderText('Alex Morgan'), 'Ada Lovelace');
    await userEvent.type(screen.getByPlaceholderText('you@company.com'), 'ada@example.com');
    await userEvent.type(screen.getByPlaceholderText('At least 6 characters'), 'password123');
    await userEvent.type(screen.getByPlaceholderText('Re-enter password'), 'different');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });
});
