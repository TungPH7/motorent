import { screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { describe, expect, it } from 'vitest';
import { EMPTY_DELIVERY, type RentalSlice } from '~/lib/rental/rental-form';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { DeliveryFields, type DeliveryFieldsProps } from './delivery-fields';

function Harness({ purpose }: Pick<DeliveryFieldsProps, 'purpose'>) {
  const form = useForm<RentalSlice>({
    defaultValues: {
      vehicleId: 'vehicle-1',
      pickupAt: null,
      returnAt: null,
      deliveryOn: true,
      delivery: EMPTY_DELIVERY,
    },
  });
  return <DeliveryFields form={form} locationId="location-1" purpose={purpose} />;
}

describe('DeliveryFields', () => {
  it('reads as a delivery by default, and as the shop fetching the bike for a pick-up', () => {
    const { unmount } = renderWithProviders(<Harness />);
    expect(screen.getByLabelText(translateVi('holds.deliveryOn'))).toBeInTheDocument();
    unmount();
    renderWithProviders(<Harness purpose="pickup" />);
    expect(screen.getByLabelText(translateVi('delivery.pickup.on'))).toBeInTheDocument();
    expect(screen.getByLabelText(translateVi('delivery.pickup.address'))).toBeInTheDocument();
  });
});
