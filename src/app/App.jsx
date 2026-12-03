import * as React from 'react';
import { RouterProvider } from 'react-router-dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { router } from '@/app/router';
import { configureHttpHandlers } from '@/services/api/http';

export function App() {
  React.useEffect(() => {
    configureHttpHandlers({
      onUnauthorized: () => router.navigate('/auth/sign-in'),
      onSessionExpired: () => router.navigate('/session-expired'),
      onForbidden: () => router.navigate('/unauthorized'),
    });

    return () => {
      configureHttpHandlers({});
    };
  }, []);

  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}

export default App;
