/** Everything a policy can name. Later plans add their subjects here. */
export type AppSubject =
  | 'User'
  | 'AuditLog'
  | 'Location'
  | 'BikeModel'
  | 'Vehicle'
  /** The one field of a vehicle staff may change: in maintenance or not (spec §6.3.4). */
  | 'VehicleTechnicalStatus'
  | 'FeeItem'
  | 'ShopSettings'
  | 'Customer'
  | 'Driver'
  | 'Hold'
  /** Asking the distance service for a road distance (it may cost money beyond the free tier). */
  | 'DeliveryEstimate'
  | 'all';

/** Shop data every signed-in member of staff may read. */
export const STAFF_READABLE_SUBJECTS = [
  'Location',
  'BikeModel',
  'Vehicle',
  'FeeItem',
  'ShopSettings',
] as const satisfies readonly AppSubject[];

/** What staff record while taking an enquiry: they find or add the guest and hold a bike. */
export const STAFF_EDITABLE_SUBJECTS = [
  'Customer',
  'Driver',
  'Hold',
] as const satisfies readonly AppSubject[];
