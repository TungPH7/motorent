import type { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../../config/app.config';
import { DistanceService, UnconfiguredDistanceService } from './distance.service';
import { GoogleRoutesDistanceService } from './google-routes.distance';

/** Google Routes when the shop has a key, otherwise a service that always says it is unavailable. */
export function distanceServiceFor(apiKey: string): DistanceService {
  return apiKey === ''
    ? new UnconfiguredDistanceService()
    : new GoogleRoutesDistanceService(apiKey);
}

export const distanceServiceProvider: Provider = {
  provide: DistanceService,
  inject: [ConfigService],
  useFactory: (config: ConfigService) =>
    distanceServiceFor(config.get<AppConfig['googleRoutesApiKey']>('app.googleRoutesApiKey', '')),
};
