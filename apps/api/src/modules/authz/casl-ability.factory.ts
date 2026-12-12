import { AbilityBuilder, createMongoAbility, type MongoAbility } from '@casl/ability';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/types/jwt-payload';
import { STAFF_READABLE_SUBJECTS, type AppSubject } from './subjects';

export enum Action {
  Manage = 'manage',
  Create = 'create',
  Read = 'read',
  Update = 'update',
  Delete = 'delete',
}

export type AppAbility = MongoAbility<[Action, AppSubject]>;

/**
 * What each role may do (spec §6.3.4): the owner manages everything; staff read the shop data and flag
 * a vehicle as in maintenance, but set no prices, fees or settings.
 */
@Injectable()
export class CaslAbilityFactory {
  createForUser(user: AuthUser): AppAbility {
    const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);
    if (user.role === 'OWNER') {
      can(Action.Manage, 'all');
    } else {
      can(Action.Read, [...STAFF_READABLE_SUBJECTS]);
      can(Action.Update, 'VehicleTechnicalStatus');
    }
    return build();
  }
}
