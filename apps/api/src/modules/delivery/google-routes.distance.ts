import { Logger } from '@nestjs/common';
import {
  AddressNotFoundError,
  DistanceService,
  DistanceUnavailableError,
} from './distance.service';

export const GOOGLE_ROUTES_URL = 'https://routes.googleapis.com/directions/v2:computeRoutes';
/** Staff wait for the answer on a phone; past this they type the distance in. */
export const DISTANCE_TIMEOUT_MS = 5_000;

interface ComputeRoutesResponse {
  routes?: { distanceMeters?: number }[];
}

/**
 * Google Routes API, Compute Routes Essentials (10,000 free requests a month). DRIVE, not
 * TWO_WHEELER, which is billed as Enterprise; staff correct the distance when it differs.
 * Only the two addresses leave the server, never anything about the guest.
 */
export class GoogleRoutesDistanceService extends DistanceService {
  private readonly logger = new Logger(GoogleRoutesDistanceService.name);

  constructor(
    private readonly apiKey: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {
    super();
  }

  async roadDistanceMeters(origin: string, destination: string): Promise<number> {
    let response: Response;
    try {
      response = await this.fetchFn(GOOGLE_ROUTES_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': this.apiKey,
          'X-Goog-FieldMask': 'routes.distanceMeters',
        },
        body: JSON.stringify({
          origin: { address: origin },
          destination: { address: destination },
          travelMode: 'DRIVE',
          regionCode: 'vn',
          languageCode: 'vi',
        }),
        signal: AbortSignal.timeout(DISTANCE_TIMEOUT_MS),
      });
    } catch (error) {
      // The addresses stay out of the log.
      this.logger.warn(
        `Google Routes did not answer: ${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new DistanceUnavailableError();
    }
    if (!response.ok) {
      this.logger.warn(`Google Routes answered ${response.status}`);
      throw new DistanceUnavailableError();
    }
    let body: ComputeRoutesResponse;
    try {
      body = (await response.json()) as ComputeRoutesResponse;
    } catch (error) {
      // A body cut off by the timeout, or not JSON: as good as no answer.
      this.logger.warn(
        `Google Routes sent an unreadable answer: ${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new DistanceUnavailableError();
    }
    const meters = body.routes?.[0]?.distanceMeters;
    if (meters === undefined) throw new AddressNotFoundError();
    return meters;
  }
}
