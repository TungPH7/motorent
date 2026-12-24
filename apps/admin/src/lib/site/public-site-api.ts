import { publicSiteSchema, type PublicSite } from '@motorent/contracts/public-site';
import { apiFetch } from '~/lib/http/api-client';

export const publicSiteApi = {
  /** What the guest site shows today, among it the holiday theme running now. */
  get: (): Promise<PublicSite> => apiFetch('/public/site', { schema: publicSiteSchema }),
};
