import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithRouter } from '@/tests/testUtils';

describe('Layout shells and responsive navigation', () => {
  it('renders PublicLayout with skip link, navigation, explore menu, and mobile drawer trigger', async () => {
    const user = userEvent.setup();
    renderWithRouter(['/']);

    expect(screen.getByRole('link', { name: 'Skip to main content' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Primary navigation' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Practical Software Engineering & IT Consulting for Growing Businesses/i,
      })
    ).toBeInTheDocument();

    const exploreBtn = screen.getByRole('button', { name: /Explore/i });
    await user.click(exploreBtn);
    expect(await screen.findByRole('menuitem', { name: 'Technologies' })).toBeInTheDocument();
    await user.keyboard('{Escape}');

    const menuBtn = await screen.findByRole('button', { name: 'Open navigation menu' });
    await user.click(menuBtn);

    await waitFor(() => {
      expect(screen.getByRole('navigation', { name: 'Mobile navigation' })).toBeInTheDocument();
    });
  });

  it('renders AdminLayout with sidebar, breadcrumbs, and mobile drawer', async () => {
    const user = userEvent.setup();
    renderWithRouter(['/admin']);

    expect(screen.getByRole('heading', { name: 'Admin Portal Foundation' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'CRM & Leads' })).toBeInTheDocument();

    const drawerBtn = screen.getByRole('button', { name: 'Open Admin Portal menu' });
    await user.click(drawerBtn);

    await waitFor(() => {
      expect(screen.getByText('Friendship — Admin Portal')).toBeInTheDocument();
    });
  });

  it('renders EmployeeLayout with employee navigation items', () => {
    renderWithRouter(['/employee']);

    expect(screen.getByRole('heading', { name: 'Employee Portal Foundation' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Tasks' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Projects' })).toBeInTheDocument();
  });

  it('renders ClientLayout with client-visible boundary indicator', () => {
    renderWithRouter(['/client']);

    expect(screen.getByRole('heading', { name: 'Client Portal Foundation' })).toBeInTheDocument();
    expect(screen.getByText('Client-Visible Workspace')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Shared Deliverables' })).toBeInTheDocument();
  });
});
