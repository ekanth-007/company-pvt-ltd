import { screen } from '@testing-library/react';
import { renderWithRouter } from '@/tests/testUtils';

describe('Router fallbacks, auth routes, and unauthenticated portal redirects', () => {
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

  it('renders SignInPage, ForgotPasswordPage, and ResetPasswordPage', async () => {
    const { unmount } = renderWithRouter(['/auth/sign-in']);
    expect(await screen.findByRole('heading', { name: 'Portal Sign In' })).toBeInTheDocument();
    expect(screen.getByText('Portal Authentication')).toBeInTheDocument();
    unmount();

    const forgotView = renderWithRouter(['/auth/forgot-password']);
    expect(await screen.findByRole('heading', { name: 'Password Recovery' })).toBeInTheDocument();
    forgotView.unmount();

    renderWithRouter(['/auth/reset-password']);
    expect(await screen.findByRole('heading', { name: 'Reset Password' })).toBeInTheDocument();
  });

  it('redirects unauthenticated /admin visits to SignInPage without flashing portal content', async () => {
    renderWithRouter(['/admin']);

    expect(await screen.findByRole('heading', { name: 'Portal Sign In' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Admin Dashboard' })).not.toBeInTheDocument();
  });

  it('redirects unauthenticated /client visits to dedicated Client Registration first and exposes Client Sign In', async () => {
    const view = renderWithRouter(['/client/projects']);

    expect(await screen.findByRole('heading', { name: 'Create Client Account' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Sign In' })[0]).toHaveAttribute(
      'href',
      '/client/sign-in'
    );
    expect(screen.queryByRole('heading', { name: 'Portal Sign In' })).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Primary navigation' })).not.toBeInTheDocument();
    view.unmount();

    renderWithRouter(['/client/sign-in']);
    expect(await screen.findByRole('heading', { name: 'Client Portal Sign In' })).toBeInTheDocument();
  });
});
