import { createBrowserRouter } from 'react-router';
import { CleaningPage } from '../features/cleaning/CleaningPage';
import { HistoryPage } from '../features/history/HistoryPage';
import { ProductsPage } from '../features/products/ProductsPage';
import { AppLayout } from './AppLayout';
import { HomeRedirect, NotFoundPage } from './pages';

export const createAppRouter = () =>
  createBrowserRouter([
    {
      element: <AppLayout />,
      children: [
        { path: '/', element: <HomeRedirect /> },
        { path: '/historico', element: <HistoryPage /> },
        { path: '/limpezas/:cleaningId', element: <CleaningPage /> },
        { path: '/produtos', element: <ProductsPage /> },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ]);
