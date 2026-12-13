import { Navigate, Route, Routes } from 'react-router';
import { LoginPage } from '~/features/auth/components/login-page/login-page';
import { RequireAuth } from '~/features/auth/components/require-auth/require-auth';
import { AuditPage } from '~/features/audit/components/audit-page/audit-page';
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
import { ContractBooksPage } from '~/features/settings/components/contract-books-page/contract-books-page';
import { FeeItemsPage } from '~/features/settings/components/fee-items-page/fee-items-page';
import { LocationsPage } from '~/features/settings/components/locations-page/locations-page';
import { SettingsPage } from '~/features/settings/components/settings-page/settings-page';
import { UserFormPage } from '~/features/users/components/user-form-page/user-form-page';
import { UsersPage } from '~/features/users/components/users-page/users-page';
import { AuthenticatedLayout } from './authenticated-layout';
import { HomeRoute } from './home-route';
import { useSessionExpiry } from './use-session-expiry';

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
            <RequireAuth>
              <CalendarPage />
            </RequireAuth>
          }
        />
        <Route
          path="holds"
          element={
            <RequireAuth>
              <HoldsPage />
            </RequireAuth>
          }
        />
        <Route
          path="holds/new"
          element={
            <RequireAuth>
              <HoldFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="holds/:id"
          element={
            <RequireAuth>
              <HoldFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="contracts"
          element={
            <RequireAuth>
              <ContractsPage />
            </RequireAuth>
          }
        />
        <Route
          path="contracts/new"
          element={
            <RequireAuth>
              <ContractFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="contracts/:id"
          element={
            <RequireAuth>
              <ContractPage />
            </RequireAuth>
          }
        />
        <Route
          path="contracts/:id/extend"
          element={
            <RequireAuth>
              <ExtensionPage />
            </RequireAuth>
          }
        />
        <Route
          path="contracts/:id/return"
          element={
            <RequireAuth>
              <ReturnPage />
            </RequireAuth>
          }
        />
        <Route
          path="contracts/:id/swap"
          element={
            <RequireAuth>
              <SwapPage />
            </RequireAuth>
          }
        />
        <Route
          path="customers"
          element={
            <RequireAuth>
              <CustomersPage />
            </RequireAuth>
          }
        />
        <Route
          path="customers/new"
          element={
            <RequireAuth>
              <CustomerFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="customers/:id"
          element={
            <RequireAuth>
              <CustomerFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="fleet"
          element={
            <RequireAuth>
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
            <RequireAuth>
              <VehicleFormPage />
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
            <RequireAuth>
              <CashPage />
            </RequireAuth>
          }
        />
        <Route
          path="lookup/fine"
          element={
            <RequireAuth>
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
