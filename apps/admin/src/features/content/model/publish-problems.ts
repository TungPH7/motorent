import { PUBLISH_PROBLEM_CODES } from '@motorent/contracts/articles';
import type { DynamicTranslate } from '~/i18n/use-dynamic-translations';
import { ApiError } from '~/lib/http/api-error';

export const PUBLISH_FIELDS = ['title', 'slug', 'description', 'body'] as const;
export type PublishField = (typeof PUBLISH_FIELDS)[number];

const isPublishField = (name: string | undefined): name is PublishField =>
  PUBLISH_FIELDS.some((field) => field === name);

const PROBLEM_CODES: readonly string[] = Object.values(PUBLISH_PROBLEM_CODES);

/** What a field of a tab that cannot go on the web is missing, in words. */
export interface FieldProblem {
  field: PublishField;
  message: string;
}

/**
 * The problems of a refused publish, each worded for its field: `content.problems.<field>.<code>`
 * for a publish code, else the api's own error text (`errors.<code>`, as for a taken address).
 */
export function fieldProblemsOf(error: unknown, t: DynamicTranslate): FieldProblem[] {
  if (!(error instanceof ApiError)) return [];
  const problems: FieldProblem[] = [];
  for (const { field, message } of error.fieldErrors) {
    if (!isPublishField(field)) continue;
    const specific = `content.problems.${field}.${message}`;
    const fallback = `errors.${message}`;
    const key = PROBLEM_CODES.includes(message) && t.has(specific) ? specific : fallback;
    problems.push({ field, message: t.has(key) ? t(key) : t('validation.invalid') });
  }
  return problems;
}

/** The missing topic of a guide, in words: it sits beside the tabs, so no tab field can show it. */
export function topicProblemOf(error: unknown, t: DynamicTranslate): string | null {
  if (!(error instanceof ApiError)) return null;
  return error.fieldErrors.some(({ field }) => field === 'topic')
    ? t(`content.problems.topic.${PUBLISH_PROBLEM_CODES.TOPIC_REQUIRED}`)
    : null;
}
