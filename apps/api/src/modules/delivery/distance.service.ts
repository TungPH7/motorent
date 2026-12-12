/** The road distance between two addresses (spec §6.3.2: by road, not as the crow flies). */
export abstract class DistanceService {
  abstract roadDistanceMeters(origin: string, destination: string): Promise<number>;
}

/** The service is not set up, refused the request, or did not answer in time. */
export class DistanceUnavailableError extends Error {
  constructor(message = 'The distance service is unavailable.') {
    super(message);
    this.name = 'DistanceUnavailableError';
  }
}

/** The service answered but found no road to the address. */
export class AddressNotFoundError extends Error {
  constructor(message = 'No road was found to the address.') {
    super(message);
    this.name = 'AddressNotFoundError';
  }
}

/** Used until the shop sets a key: staff type the distance in. */
export class UnconfiguredDistanceService extends DistanceService {
  roadDistanceMeters(): Promise<number> {
    return Promise.reject(new DistanceUnavailableError('No distance service is configured.'));
  }
}
