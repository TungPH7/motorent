import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { finiteAnimationsDone } from './animations';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

export interface AxeScope {
  /** Rules left out. */
  withoutRules?: string[];
  /** The one part of the page to check; the whole page when left out. */
  within?: string;
}

/** Axe's findings on the page as it stands, but for the rules left out. */
export async function violations(page: Page, { withoutRules = [], within }: AxeScope = {}) {
  // Text still fading in (the home hero's price card and status) would be measured at part of its
  // contrast.
  await finiteAnimationsDone(page);
  const axe = new AxeBuilder({ page }).withTags(TAGS).disableRules(withoutRules);
  const { violations } = await (within === undefined ? axe : axe.include(within)).analyze();
  return violations.map(
    (violation) => `${violation.id}: ${violation.nodes.map((n) => n.target).join(' | ')}`,
  );
}
