import { useState } from 'react';
import { RouterProvider } from 'react-router/dom';
import { AppStoreContext } from '../application/storeContext';
import { createAppRouter } from './router';
import { createBrowserStore } from './store';
import { useStorageSync } from './useStorageSync';

export function App() {
  const [{ store, repository }] = useState(createBrowserStore);
  const [router] = useState(createAppRouter);
  useStorageSync(store, repository);

  return (
    <AppStoreContext value={store}>
      <RouterProvider router={router} />
    </AppStoreContext>
  );
}
