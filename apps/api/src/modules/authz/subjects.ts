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
  | 'Contract'
  | 'Payment'
  | 'Photo'
  /** The CMS articles and their drafts: the owner and the writer; staff have no rights here. */
  | 'Article'
  /** Publishing, unpublishing, restoring a version and dismissing the "Vietnamese changed" label (owner). */
  | 'ArticlePublication'
  /** A writer's API tokens: made, listed and revoked by the owner only. */
  | 'ApiToken'
  /** A drawer counted and handed in; only the owner confirms one (update). */
  | 'CashClosing'
  /** The printed books of paper contracts and their voided sheets (owner). */
  | 'ContractBook'
  /** "Đã xem" on an alert that does not go away by itself (owner). */
  | 'AlertAcknowledgement'
  /** Revenue, its lists and exports: the owner's only (§6.3.4: staff see no revenue or reports). */
  | 'Revenue'
  | 'all';

/** Shop data every signed-in member of staff may read. */
export const STAFF_READABLE_SUBJECTS = [
  'Location',
  'BikeModel',
  'Vehicle',
  'FeeItem',
  'ShopSettings',
] as const satisfies readonly AppSubject[];

/** What staff record: they find or add the guest, hold a bike, enter the contract and its photos. */
export const STAFF_EDITABLE_SUBJECTS = [
  'Customer',
  'Driver',
  'Hold',
  'Contract',
  'Payment',
  'Photo',
] as const satisfies readonly AppSubject[];
