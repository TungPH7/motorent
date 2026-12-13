import { chatLink, whatsAppNumber } from '@motorent/contracts/chat';
import type { Contract } from '@motorent/contracts/contracts';
import { guestLocale, reviewRequestText } from '@motorent/contracts/review-request';
import { useShopSettings } from '~/lib/settings/settings-query';

/**
 * The WhatsApp link that asks the guest for a Google review, in the guest's language (spec
 * §6.3.3, item 7); null while the bike is out, without a review link, a shop name or a number.
 */
export function useReviewRequest(contract: Contract): string | null {
  const settings = useShopSettings().data;
  if (contract.status !== 'RETURNED' || !settings || settings.googleReviewUrl === '') return null;
  const shop = settings.shortName || settings.shopName;
  // A number that cannot be dialled on WhatsApp gets no button rather than a broken link.
  const phone = whatsAppNumber(contract.customer.phone);
  if (shop === '' || phone === null) return null;
  const text = reviewRequestText(guestLocale(contract.customer.nationality), {
    name: contract.customer.fullName,
    shop,
    link: settings.googleReviewUrl,
  });
  return chatLink('WHATSAPP', phone, text);
}
