import { fineLookupResponseSchema, type FineLookupResponse } from '@motorent/contracts/lookup';
import { apiFetch } from '~/lib/http/api-client';

/** Tra phạt nguội (ADM-LOOK01): the rental out on a plate at a moment. */
export const lookupApi = {
  fine: (plate: string, at: string): Promise<FineLookupResponse> =>
    apiFetch(`/lookup/fine?${new URLSearchParams({ plate, at }).toString()}`, {
      schema: fineLookupResponseSchema,
    }),
};
