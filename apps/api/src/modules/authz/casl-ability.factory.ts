import { AbilityBuilder, createMongoAbility, type MongoAbility } from '@casl/ability';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/types/jwt-payload';
import type { AppSubject } from './subjects';

export enum Action {
  Manage = 'manage',
  Create = 'create',
  Read = 'read',
  Update = 'update',
  Delete = 'delete',
}

export type AppAbility = MongoAbility<[Action, AppSubject]>;

/** What each role may do (spec §6.3: the owner manages accounts; staff run the shop). */
@Injectable()
export class CaslAbilityFactory {
  createForUser(user: AuthUser): AppAbility {
    const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);
    if (user.role === 'OWNER') {
      can(Action.Manage, 'all');
    }
    return build();
  }
}
