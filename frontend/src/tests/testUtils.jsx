import { QueryClient } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { MemoryRouter, useRoutes } from 'react-router-dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { createAppRoutes } from '@/app/router';

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

// eslint-disable-next-line react-refresh/only-export-components
function AppTestRoutes() {
  return useRoutes(createAppRoutes());
}

export function renderWithRouter(initialEntries = ['/']) {
  const queryClient = createTestQueryClient();

  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AppProviders queryClient={queryClient}>
        <AppTestRoutes />
      </AppProviders>
    </MemoryRouter>
  );
}
