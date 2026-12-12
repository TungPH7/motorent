import { ConflictException, UnprocessableEntityException } from '@nestjs/common';
import { ERROR_CODES } from '@motorent/contracts/errors';

/** Refusals shared by holds and contracts: both put a bike on the schedule. */

export function scheduleConflict(): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.SCHEDULE_CONFLICT,
    message: 'The bike is not free over this time; confirm to hold it anyway.',
  });
}

export function holdClosed(): ConflictException {
  return new ConflictException({
    code: ERROR_CODES.HOLD_CLOSED,
    message: 'The hold is cancelled or already a contract.',
  });
}

export function vehicleInactive(): UnprocessableEntityException {
  return new UnprocessableEntityException({
    code: ERROR_CODES.REFERENCE_INACTIVE,
    message: 'The vehicle is no longer in use.',
    errors: [{ field: 'vehicleId', message: ERROR_CODES.REFERENCE_INACTIVE }],
  });
}
