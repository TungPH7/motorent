'use client';

import type { PublicMeasurement } from '@motorent/contracts/public-site';
import { ConsentBanner } from './consent-banner/consent-banner';
import { MeasurementSetup } from './measurement-setup';

interface MeasurementProps {
  /** The shop's ids; null draws and sets up nothing. */
  ids: PublicMeasurement | null;
  /** The privacy page in the guest's language. */
  privacyHref: string;
}

/** Sets up Consent Mode and gtag, loads gtag.js when the guest is there, and asks for consent. */
export function Measurement({ ids, privacyHref }: MeasurementProps) {
  if (ids === null) return null;
  // React runs the effects of siblings in order: the setup is first, so it is done before the
  // banner's effects register or its buttons can be pressed.
  return (
    <>
      <MeasurementSetup ids={ids} />
      <ConsentBanner privacyHref={privacyHref} />
    </>
  );
}
