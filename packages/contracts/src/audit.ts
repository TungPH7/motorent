/** What an audit log row records. Later plans append to both lists. */
export const AUDIT_ACTIONS = [
  'USER_CREATED',
  'USER_UPDATED',
  'USER_PASSWORD_RESET',
  'LOCATION_CREATED',
  'LOCATION_UPDATED',
  'BIKE_MODEL_CREATED',
  'BIKE_MODEL_UPDATED',
  'VEHICLE_CREATED',
  'VEHICLE_UPDATED',
  'VEHICLE_STATUS_CHANGED',
  'FEE_ITEM_CREATED',
  'FEE_ITEM_UPDATED',
  'SETTINGS_UPDATED',
  'CUSTOMER_CREATED',
  'CUSTOMER_UPDATED',
  'DRIVER_CREATED',
  'DRIVER_UPDATED',
  'HOLD_CREATED',
  'HOLD_UPDATED',
  'HOLD_CANCELLED',
  'HOLD_CONVERTED',
  'CONTRACT_CREATED',
  'CONTRACT_UPDATED',
  'PAYMENT_RECORDED',
  'PHOTO_UPLOADED',
  'PHOTO_VIEWED',
  'PHOTO_HIDDEN',
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_ENTITY_TYPES = [
  'User',
  'Location',
  'BikeModel',
  'Vehicle',
  'FeeItem',
  'ShopSettings',
  'Customer',
  'Driver',
  'Hold',
  'Contract',
  'Payment',
  'Photo',
] as const;

export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number];
