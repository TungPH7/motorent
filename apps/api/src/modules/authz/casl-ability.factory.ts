import { AbilityBuilder, createMongoAbility, type MongoAbility } from '@casl/ability';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/types/jwt-payload';
import { STAFF_EDITABLE_SUBJECTS, STAFF_READABLE_SUBJECTS, type AppSubject } from './subjects';

export enum Action {
  Manage = 'manage',
  Create = 'create',
  Read = 'read',
  Update = 'update',
  Delete = 'delete',
}

export type AppAbility = MongoAbility<[Action, AppSubject]>;

/**
 * What each role may do (spec §6.3.4): the owner manages everything; staff read the shop data, flag a
 * vehicle as in maintenance, and keep customers and holds, but set no prices, fees or settings. A writer (Phase 2)
 * drafts articles and adds their photos; any other role gets nothing.
 */
@Injectable()
export class CaslAbilityFactory {
  createForUser(user: AuthUser): AppAbility {
    const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);
    if (user.role === 'OWNER') {
      can(Action.Manage, 'all');
    } else if (user.role === 'STAFF') {
      can(Action.Read, [...STAFF_READABLE_SUBJECTS]);
      can(Action.Update, 'VehicleTechnicalStatus');
      can([Action.Create, Action.Read, Action.Update], [...STAFF_EDITABLE_SUBJECTS]);
      can(Action.Create, 'DeliveryEstimate');
      // Staff close their own drawer and read their closings; confirming one is the owner's.
      can([Action.Create, Action.Read], 'CashClosing');
    } else if (user.role === 'WRITER') {
      // A writer drafts articles and adds their photos; the photos service limits them to article photos.
      can([Action.Create, Action.Read, Action.Update], 'Article');
      can([Action.Create, Action.Read], 'Photo');
    }
    return build();
  }
}
