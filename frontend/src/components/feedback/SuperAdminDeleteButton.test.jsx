import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SuperAdminDeleteButton } from '@/components/feedback/SuperAdminDeleteButton';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { AuthContext } from '@/features/auth/providers/AuthProvider';

function renderWithAuth(user, props = {}) {
  return render(
    <AuthContext.Provider value={{ user }}>
      <ToastProvider>
        <SuperAdminDeleteButton
          entityLabel="project"
          itemName="Core Portal Upgrade"
          onConfirm={vi.fn().mockResolvedValue({ message: 'Project deleted.' })}
          {...props}
        />
      </ToastProvider>
    </AuthContext.Provider>
  );
}

describe('SuperAdminDeleteButton', () => {
  it('hides delete controls for non-SUPER_ADMIN roles and unauthenticated states', () => {
    for (const user of [
      null,
      { id: 2, role: 'ADMIN', roles: ['ADMIN'], permissions: ['projects:write'] },
      { id: 3, role: 'PROJECT_MANAGER', roles: ['PROJECT_MANAGER'], permissions: ['projects:read'] },
      { id: 4, role: 'CLIENT', roles: ['CLIENT'], permissions: ['client:access'] },
    ]) {
      const { unmount } = renderWithAuth(user);
      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
      unmount();
    }
  });

  it('opens confirmation modal and triggers onConfirm when signed in as SUPER_ADMIN', async () => {
    const onConfirm = vi.fn().mockResolvedValue({ message: 'Project deleted.' });
    renderWithAuth(
      { id: 1, role: 'SUPER_ADMIN', roles: ['SUPER_ADMIN'], permissions: ['*'] },
      { onConfirm }
    );

    const trigger = screen.getByRole('button', { name: /delete core portal upgrade/i });
    fireEvent.click(trigger);

    expect(screen.getByText(/are you sure you want to delete/i)).toBeInTheDocument();
    const confirmBtn = screen.getByRole('button', { name: /confirm delete/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /confirm delete/i })).not.toBeInTheDocument()
    );
  });

  it('displays error feedback inside dialog when delete fails', async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error('Invoices with recorded payments cannot be deleted.'));
    renderWithAuth(
      { id: 1, role: 'SUPER_ADMIN', roles: ['SUPER_ADMIN'], permissions: ['*'] },
      { entityLabel: 'invoice', itemName: 'INV-2026-0001', onConfirm }
    );

    fireEvent.click(screen.getByRole('button', { name: /delete inv-2026-0001/i }));
    fireEvent.click(screen.getByRole('button', { name: /confirm delete/i }));

    await waitFor(() => {
      const alerts = screen.getAllByRole('alert');
      expect(
        alerts.some((el) => el.textContent?.includes('Invoices with recorded payments cannot be deleted.'))
      ).toBe(true);
    });
  });
});
