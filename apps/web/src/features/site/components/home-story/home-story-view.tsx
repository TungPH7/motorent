'use client';

import { useEffect } from 'react';
import { FaqTickets } from '../faq-tickets/faq-tickets';
import type { FaqTicketsProps } from '../faq-tickets/use-faq-tickets';
import { GuidePostcards } from '../guide-postcards/guide-postcards';
import type { GuidePostcardsProps } from '../guide-postcards/use-guide-postcards-view';
import { LicenceDesk } from '../licence-desk/licence-desk';
import type { LicenceDeskProps } from '../licence-desk/use-licence-desk-view';
import { PriceReceipt } from '../price-receipt/price-receipt';
import type { PriceReceiptProps } from '../price-receipt/use-price-receipt-view';
import { RentSteps } from '../rent-steps/rent-steps';
import type { RentStepsProps } from '../rent-steps/use-rent-steps-view';
import { ScrollRoad } from '../scroll-road/scroll-road';
import { ShopDoorRating } from '../shop-door-rating/shop-door-rating';
import type { ShopDoorRatingProps } from '../shop-door-rating/use-shop-door-rating-view';
import styles from './home-story.module.css';
import tokens from './story-tokens.module.css';

export interface HomeStoryViewProps {
  /** The address of the story's sprite (lib/story/story-objects), with its version. */
  spriteUrl: string;
  /** Frame 4, from one message to the open road. */
  steps: RentStepsProps;
  /** Frame 5, the newest guides as postcards; null without a guide in the language. */
  guides: GuidePostcardsProps | null;
  /** Frame 6, the price receipt and the delivery map; null when no model has a day price. */
  prices: PriceReceiptProps | null;
  /** Frame 7, the licence the listed models need and the permits Vietnam accepts. */
  licence: LicenceDeskProps;
  /** Frame 8, the Google rating on the shop's door; null while the shop has none. */
  rating: ShopDoorRatingProps | null;
  /** Frame 9, the first questions of the FAQ; null without one in the language. */
  faq: FaqTicketsProps | null;
  /** Told once the story is on the page (useStoryGate). */
  onShown: () => void;
}

/**
 * The home story as the guest sees it: frames 4 to 9 in order, then the progress road. Loaded
 * lazily (home-story-loader): this module and the CSS Modules it imports, the story's tokens
 * among them, form one chunk whose stylesheet arrives when the story mounts on the client (after
 * load, near the viewport), never in the page's head. Every word and number comes worked out
 * from the server, as props.
 */
export function HomeStoryView({
  spriteUrl,
  steps,
  guides,
  prices,
  licence,
  rating,
  faq,
  onShown,
}: HomeStoryViewProps) {
  useEffect(onShown, [onShown]);
  return (
    <div className={`${tokens.tokens} ${styles.story}`} data-story="">
      <RentSteps {...steps} spriteUrl={spriteUrl} />
      {guides && <GuidePostcards {...guides} spriteUrl={spriteUrl} />}
      {prices && <PriceReceipt {...prices} spriteUrl={spriteUrl} />}
      <LicenceDesk {...licence} spriteUrl={spriteUrl} />
      {rating && <ShopDoorRating {...rating} spriteUrl={spriteUrl} />}
      {faq && <FaqTickets {...faq} spriteUrl={spriteUrl} />}
      <ScrollRoad spriteUrl={spriteUrl} />
    </div>
  );
}
