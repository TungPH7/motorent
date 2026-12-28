import type { PublicArticleEntry } from '@motorent/contracts/public-articles';
import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import type { Locale } from '~/config/i18n';
import type { HomeFaqItem } from '~/lib/articles/home-faq';
import { STORY_OBJECTS_URL } from '~/lib/story/story-objects';
import { useFaqTickets } from '../faq-tickets/use-faq-tickets';
import { useGuidePostcards } from '../guide-postcards/use-guide-postcards';
import { useLicenceDesk } from '../licence-desk/use-licence-desk';
import { usePriceReceipt } from '../price-receipt/use-price-receipt';
import { useRentSteps } from '../rent-steps/use-rent-steps';
import { useShopDoorRating } from '../shop-door-rating/use-shop-door-rating';
import { HomeStoryLoader } from './home-story-loader';

export interface HomeStoryFramesProps {
  site: PublicSite;
  models: readonly PublicBikeModel[];
  /** Every guide on the web, in every language (getGuideEntries); none when it cannot be read. */
  guides: readonly PublicArticleEntry[];
  /** The first questions of the FAQ in the language (homeFaqItems); none when it has none. */
  faq: readonly HomeFaqItem[];
  locale: Locale;
}

/**
 * The story's words and numbers, worked out on the server: each frame's builder reads what it needs
 * of the site, the models, the guides, the FAQ and the language, and gives its view's props; the
 * lazy view gets them all.
 */
export function HomeStoryFrames({ site, models, guides, faq, locale }: HomeStoryFramesProps) {
  const steps = useRentSteps(site, models, locale);
  const postcards = useGuidePostcards(guides, locale);
  const prices = usePriceReceipt(site, models, locale);
  const licence = useLicenceDesk(models, locale);
  const rating = useShopDoorRating(site, models, locale);
  const tickets = useFaqTickets(faq);
  return (
    <HomeStoryLoader
      spriteUrl={STORY_OBJECTS_URL}
      steps={steps}
      guides={postcards}
      prices={prices}
      licence={licence}
      rating={rating}
      faq={tickets}
    />
  );
}
