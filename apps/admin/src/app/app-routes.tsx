import type { Role } from '@motorent/contracts/roles';
import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { LoginPage } from '~/features/auth/components/login-page/login-page';
import { RequireAuth } from '~/features/auth/components/require-auth/require-auth';
import { AuditPage } from '~/features/audit/components/audit-page/audit-page';
import { ContentPage } from '~/features/content/components/content-page/content-page';
import { CalendarPage } from '~/features/calendar/components/calendar-page/calendar-page';
import { CashPage } from '~/features/cash/components/cash-page/cash-page';
import { ContractFormPage } from '~/features/contracts/components/contract-form-page/contract-form-page';
import { ContractPage } from '~/features/contracts/components/contract-page/contract-page';
import { ContractsPage } from '~/features/contracts/components/contracts-page/contracts-page';
import { ExtensionPage } from '~/features/contracts/components/extension-page/extension-page';
import { ReturnPage } from '~/features/contracts/components/return-page/return-page';
import { FineLookupPage } from '~/features/lookup/components/fine-lookup-page/fine-lookup-page';
import { RevenuePage } from '~/features/revenue/components/revenue-page/revenue-page';
import { SwapPage } from '~/features/contracts/components/swap-page/swap-page';
import { CustomerFormPage } from '~/features/customers/components/customer-form-page/customer-form-page';
import { CustomersPage } from '~/features/customers/components/customers-page/customers-page';
import { HoldFormPage } from '~/features/holds/components/hold-form-page/hold-form-page';
import { HoldsPage } from '~/features/holds/components/holds-page/holds-page';
import { BikeModelFormPage } from '~/features/fleet/components/bike-model-form-page/bike-model-form-page';
import { FleetPage } from '~/features/fleet/components/fleet-page/fleet-page';
import { VehicleFormPage } from '~/features/fleet/components/vehicle-form-page/vehicle-form-page';
import { ChatSettingsPage } from '~/features/settings/components/chat-settings-page/chat-settings-page';
import { MeasurementPage } from '~/features/settings/components/measurement-page/measurement-page';
import { ThemesPage } from '~/features/settings/components/themes-page/themes-page';
import { ContractBooksPage } from '~/features/settings/components/contract-books-page/contract-books-page';
import { FeeItemsPage } from '~/features/settings/components/fee-items-page/fee-items-page';
import { HomeSettingsPage } from '~/features/settings/components/home-settings-page/home-settings-page';
import { LocationsPage } from '~/features/settings/components/locations-page/locations-page';
import { SettingsPage } from '~/features/settings/components/settings-page/settings-page';
import { UserFormPage } from '~/features/users/components/user-form-page/user-form-page';
import { UsersPage } from '~/features/users/components/users-page/users-page';
import { AuthenticatedLayout } from './authenticated-layout';
import { HomeRoute } from './home-route';
import { RouteLoading } from './route-loading';
import { useSessionExpiry } from './use-session-expiry';

// The article editor (and the rich-text editor behind it) loads only when someone opens an article.
const ArticleEditorPage = lazy(() =>
  import('~/features/content/components/article-editor-page/article-editor-page').then(
    (module) => ({
      default: module.ArticleEditorPage,
    }),
  ),
);

/** Who runs the shop floor: every screen outside the content. */
const OPERATION_ROLES: readonly Role[] = ['OWNER', 'STAFF'];
/** Who works on the articles. */
const CONTENT_ROLES: readonly Role[] = ['OWNER', 'WRITER'];

/** All routes of the admin; rendered by AppRouter (browser) and by tests (memory router). */
export function AppRoutes() {
  useSessionExpiry();
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AuthenticatedLayout />}>
        <Route index element={<HomeRoute />} />
        <Route
          path="calendar"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <CalendarPage />
            </RequireAuth>
          }
        />
        <Route
          path="holds"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <HoldsPage />
            </RequireAuth>
          }
        />
        <Route
          path="holds/new"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <HoldFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="holds/:id"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <HoldFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="contracts"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <ContractsPage />
            </RequireAuth>
          }
        />
        <Route
          path="contracts/new"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <ContractFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="contracts/:id"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <ContractPage />
            </RequireAuth>
          }
        />
        <Route
          path="contracts/:id/extend"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <ExtensionPage />
            </RequireAuth>
          }
        />
        <Route
          path="contracts/:id/return"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <ReturnPage />
            </RequireAuth>
          }
        />
        <Route
          path="contracts/:id/swap"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <SwapPage />
            </RequireAuth>
          }
        />
        <Route
          path="customers"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <CustomersPage />
            </RequireAuth>
          }
        />
        <Route
          path="customers/new"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <CustomerFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="customers/:id"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <CustomerFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="fleet"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <FleetPage />
            </RequireAuth>
          }
        />
        <Route
          path="fleet/models/new"
          element={
            <RequireAuth roles={['OWNER']}>
              <BikeModelFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="fleet/models/:id"
          element={
            <RequireAuth roles={['OWNER']}>
              <BikeModelFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="fleet/vehicles/new"
          element={
            <RequireAuth roles={['OWNER']}>
              <VehicleFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="fleet/vehicles/:id"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <VehicleFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="content"
          element={
            <RequireAuth roles={CONTENT_ROLES}>
              <ContentPage />
            </RequireAuth>
          }
        />
        <Route
          path="content/new"
          element={
            <RequireAuth roles={CONTENT_ROLES}>
              <Suspense fallback={<RouteLoading />}>
                <ArticleEditorPage />
              </Suspense>
            </RequireAuth>
          }
        />
        <Route
          path="content/:id"
          element={
            <RequireAuth roles={CONTENT_ROLES}>
              <Suspense fallback={<RouteLoading />}>
                <ArticleEditorPage />
              </Suspense>
            </RequireAuth>
          }
        />
        <Route
          path="users"
          element={
            <RequireAuth roles={['OWNER']}>
              <UsersPage />
            </RequireAuth>
          }
        />
        <Route
          path="users/new"
          element={
            <RequireAuth roles={['OWNER']}>
              <UserFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="users/:id"
          element={
            <RequireAuth roles={['OWNER']}>
              <UserFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="cash"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <CashPage />
            </RequireAuth>
          }
        />
        <Route
          path="lookup/fine"
          element={
            <RequireAuth roles={OPERATION_ROLES}>
              <FineLookupPage />
            </RequireAuth>
          }
        />
        <Route
          path="audit"
          element={
            <RequireAuth roles={['OWNER']}>
              <AuditPage />
            </RequireAuth>
          }
        />
        <Route
          path="revenue"
          element={
            <RequireAuth roles={['OWNER']}>
              <RevenuePage />
            </RequireAuth>
          }
        />
        <Route
          path="settings/books"
          element={
            <RequireAuth roles={['OWNER']}>
              <ContractBooksPage />
            </RequireAuth>
          }
        />
        <Route
          path="settings"
          element={
            <RequireAuth roles={['OWNER']}>
              <SettingsPage />
            </RequireAuth>
          }
        />
        <Route
          path="settings/fees"
          element={
            <RequireAuth roles={['OWNER']}>
              <FeeItemsPage />
            </RequireAuth>
          }
        />
        <Route
          path="settings/chat"
          element={
            <RequireAuth roles={['OWNER']}>
              <ChatSettingsPage />
            </RequireAuth>
          }
        />
        <Route
          path="settings/home"
          element={
            <RequireAuth roles={['OWNER']}>
              <HomeSettingsPage />
            </RequireAuth>
          }
        />
        <Route
          path="settings/themes"
          element={
            <RequireAuth roles={['OWNER']}>
              <ThemesPage />
            </RequireAuth>
          }
        />
        <Route
          path="settings/measurement"
          element={
            <RequireAuth roles={['OWNER']}>
              <MeasurementPage />
            </RequireAuth>
          }
        />
        <Route
          path="settings/locations"
          element={
            <RequireAuth roles={['OWNER']}>
              <LocationsPage />
            </RequireAuth>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
