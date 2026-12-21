import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { CreateTicketPage } from '../pages/customer/CreateTicketPage';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { _id: 'u1', name: 'Ananya', email: 'ananya@acme.demo', role: 'customer' },
    login: vi.fn(),
    register: vi.fn(),
  }),
  getHomePathForRole: () => '/customer/dashboard',
}));

function renderWithProviders(ui) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Frontend Form Validations', () => {
  it('validates required fields on LoginPage', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/email is required/i)).toBeInTheDocument();
    expect(await screen.findByText(/password is required/i)).toBeInTheDocument();
  });

  it('validates mismatched passwords and weak password on RegisterPage', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />);

    await user.type(screen.getByLabelText(/full name/i), 'A');
    await user.type(screen.getByLabelText(/email address/i), 'invalid-email');
    await user.type(screen.getByLabelText(/^password$/i), 'short');
    await user.type(screen.getByLabelText(/confirm password/i), 'different');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/full name must be at least 2 characters/i)).toBeInTheDocument();
    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
  });

  it('validates subject and description lengths on CreateTicketPage', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CreateTicketPage />);

    await user.type(screen.getByLabelText(/subject/i), 'Hi');
    await user.type(screen.getByLabelText(/detailed description/i), 'Too short');
    await user.click(screen.getByRole('button', { name: /submit ticket/i }));

    expect(await screen.findByText(/subject must be at least 5 characters/i)).toBeInTheDocument();
    expect(
      await screen.findByText(/description must be at least 10 characters/i)
    ).toBeInTheDocument();
  });
});
