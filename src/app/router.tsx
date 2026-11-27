import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RequireAuth } from '../auth/RequireAuth';
import { RequireEditor } from '../auth/RequireEditor';
import { AppShell } from '../components/AppShell/AppShell';
import { LoadingState } from '../components/AsyncState/AsyncState';

export const router = createBrowserRouter([
  {
    path: '/',
    hydrateFallbackElement: <LoadingState label="Загрузка Stratum…" />,
    children: [
      {
        path: 'login',
        lazy: async () => ({ Component: (await import('../features/session/LoginPage')).LoginPage }),
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppShell />,
            children: [
              { index: true, element: <Navigate to="overview" replace /> },
              {
                path: 'overview',
                lazy: async () => ({ Component: (await import('../features/overview/OverviewPage')).OverviewPage }),
              },
              {
                path: 'sources',
                lazy: async () => ({ Component: (await import('../features/sources/SourcesPage')).SourcesPage }),
              },
              {
                path: 'sources/:sourceId',
                lazy: async () => ({ Component: (await import('../features/sources/SourceDetailPage')).SourceDetailPage }),
              },
              {
                path: 'runs',
                lazy: async () => ({ Component: (await import('../features/runs/RunsPage')).RunsPage }),
              },
              {
                path: 'runs/:jobId',
                lazy: async () => ({ Component: (await import('../features/runs/RunDetailPage')).RunDetailPage }),
              },
              {
                path: 'runs/:jobId/rejects',
                lazy: async () => ({ Component: (await import('../features/runs/RejectsPage')).RejectsPage }),
              },
              {
                path: 'readings',
                lazy: async () => ({ Component: (await import('../features/readings/ReadingsPage')).ReadingsPage }),
              },
              {
                path: 'sources/:sourceId/events/:eventId',
                lazy: async () => ({ Component: (await import('../features/readings/VersionsPage')).VersionsPage }),
              },
              {
                path: 'forbidden',
                lazy: async () => ({ Component: (await import('../pages/ForbiddenPage')).ForbiddenPage }),
              },
              {
                element: <RequireEditor />,
                children: [
                  {
                    path: 'sources/new',
                    lazy: async () => ({ Component: (await import('../features/sources/NewSourcePage')).NewSourcePage }),
                  },
                ],
              },
              {
                path: '*',
                lazy: async () => ({ Component: (await import('../pages/NotFoundPage')).NotFoundPage }),
              },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
