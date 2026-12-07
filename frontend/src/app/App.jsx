import * as React from 'react';
import { RouterProvider } from 'react-router-dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { router } from '@/app/router';

export function App() {
  const handleNavigate = React.useCallback((path, options) => {
    router.navigate(path, options);
  }, []);

  return (
    <AppProviders onNavigate={handleNavigate}>
      <RouterProvider router={router} />
    </AppProviders>
  );
}

export default App;
