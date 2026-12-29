/** How an estimate is written on a page (money.ts, `estimateFormat`): plain data for the browser. */
export interface EstimateFormat {
  languageTag: string;
  currency: string;
  perVnd: number;
}

/**
 * "≈ US$6", in whole units. Apart from money.ts so that a client component can write an estimate
 * without taking the contracts' schemas, which money.ts needs, to the browser.
 */
export function writeEstimate(
  vnd: number,
  { languageTag, currency, perVnd }: EstimateFormat,
): string {
  const amount = new Intl.NumberFormat(languageTag, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(vnd * perVnd);
  return `≈ ${amount}`;
}
