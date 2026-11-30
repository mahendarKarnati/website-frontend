import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AuthProvider } from './AuthContext';
import App from './App';

test('renders the login form', async () => {
  localStorage.clear();

  render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );

  expect(await screen.findByRole('heading', { name: /login to your account/i })).toBeInTheDocument();
});