import { RouterProvider, createBrowserRouter } from 'react-router';
import { AppRoutes } from './app-routes';
import { RouteError } from './route-error';

/** A data router (not <BrowserRouter>): `useBlocker` guards unsaved work only inside one. */
export const appRouteObjects = [
  { path: '*', element: <AppRoutes />, errorElement: <RouteError /> },
];
const router = createBrowserRouter(appRouteObjects);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
