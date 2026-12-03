import { screen } from '@testing-library/react';
import { renderWithRouter } from '@/tests/testUtils';

describe('Router fallbacks and auth placeholders', () => {
  it('renders 404 NotFoundPage for unknown routes', () => {
    renderWithRouter(['/does-not-exist']);
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByText('404')).toBeInTheDocument();
  });

  it('renders distinct 403 UnauthorizedPage', () => {
    renderWithRouter(['/unauthorized']);
    expect(screen.getByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.getByText('403 Forbidden')).toBeInTheDocument();
  });

  it('renders distinct 401 SessionExpiredPage', () => {
    renderWithRouter(['/session-expired']);
    expect(screen.getByRole('heading', { name: 'Your session has expired' })).toBeInTheDocument();
    expect(screen.getByText('401 Session Expired')).toBeInTheDocument();
  });

  it('renders portal auth route placeholders', () => {
    renderWithRouter(['/auth/sign-in']);
    expect(screen.getByRole('heading', { name: 'Portal Sign In' })).toBeInTheDocument();
    expect(screen.getByText('Phase 3 Auth Placeholder')).toBeInTheDocument();
  });
});
