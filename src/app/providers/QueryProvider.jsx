import * as React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/**
 * Create a configured QueryClient instance for application or isolated test usage.
 * @returns {QueryClient}
 */
// eslint-disable-next-line react-refresh/only-export-components
export function createAppQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        refetchOnWindowFocus: false,
        staleTime: 30 * 1000,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

export function QueryProvider({ children, client }) {
  const [queryClient] = React.useState(() => client || createAppQueryClient());
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
