import { RouterProvider, createBrowserRouter } from 'react-router';
import { AppRoutes } from './app-routes';

/** A data router (not <BrowserRouter>): `useBlocker` guards unsaved work only inside one. */
const router = createBrowserRouter([{ path: '*', element: <AppRoutes /> }]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
