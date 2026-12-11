import { SetMetadata } from '@nestjs/common';
import type { AppAbility } from './casl-ability.factory';

export type PolicyHandler = (ability: AppAbility) => boolean;

export const CHECK_POLICIES_KEY = 'checkPolicies';

/** The route runs only when every handler returns true for the signed-in user's ability. */
export const CheckPolicies = (...handlers: PolicyHandler[]) =>
  SetMetadata(CHECK_POLICIES_KEY, handlers);
