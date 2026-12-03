import { QueryClient } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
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

export function renderWithRouter(initialEntries = ['/']) {
  const queryClient = createTestQueryClient();
  const memoryRouter = createMemoryRouter(createAppRoutes(), {
    initialEntries,
  });

  return render(
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={memoryRouter} />
    </AppProviders>
  );
}
