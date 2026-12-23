import { calendarDateSchema, type IsoDate } from '@motorent/contracts/dates';
import {
  updateThemeSettingsRequestSchema,
  type ShopSettings,
  type UpdateThemeSettingsRequest,
} from '@motorent/contracts/settings';
import {
  FIREWORKS_MAX_DAYS,
  offsetsFromDates,
  type RecurringThemeKey,
  type ThemeKey,
} from '@motorent/contracts/themes';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { renameFieldErrors } from '~/lib/forms/rename-field-errors';
import { errorMessage } from '~/lib/http/error-message';
import { settingsApi } from '~/lib/settings/settings-api';
import { SHOP_SETTINGS_QUERY_KEY } from '~/lib/settings/settings-query';
import { defaultThemeDays, themeFormValues, type ThemesFormValues } from './theme-form-values';

export type ThemesForm = UseFormReturn<ThemesFormValues, unknown, UpdateThemeSettingsRequest>;

const RECURRING_KEYS: readonly RecurringThemeKey[] = ['TET', 'MID_AUTUMN', 'CHRISTMAS'];

/** The request names a recurring theme's offsets; the form shows them as the days they fall on. */
const FORM_FIELD_OF: Record<string, string> = Object.fromEntries(
  RECURRING_KEYS.flatMap((key) => [
    [`${key}.startOffset`, `${key}.startsOn`],
    [`${key}.endOffset`, `${key}.endsOn`],
  ]),
);

const entrySchema = z.object({ enabled: z.boolean(), startsOn: z.string(), endsOn: z.string() });

/**
 * The lunar calendar covers 1800–2199 and the theme maths looks a year either side of a typed day,
 * so a recurring theme's days must lie in these years (a RangeError must never reach the screen).
 */
export const THEME_DAY_MIN_YEAR = 1801;
export const THEME_DAY_MAX_YEAR = 2198;

const isDay = (value: string): value is IsoDate => calendarDateSchema.safeParse(value).success;

/**
 * The form's days become the request: a recurring theme's two days turn into offsets from its anchor
 * (a day left empty is flagged), and a dated theme's empty day is none. The request schema then
 * checks the result, its errors showing under the days they were typed in.
 */
const themesFormSchema = z
  .object({
    TET: entrySchema,
    FIREWORKS: entrySchema,
    MID_AUTUMN: entrySchema,
    CHRISTMAS: entrySchema,
  })
  .superRefine((values, ctx) => {
    for (const key of RECURRING_KEYS) {
      for (const field of ['startsOn', 'endsOn'] as const) {
        const day = values[key][field];
        if (!isDay(day)) {
          ctx.addIssue({ code: 'custom', path: [key, field], params: { key: 'required' } });
        } else if (
          Number(day.slice(0, 4)) < THEME_DAY_MIN_YEAR ||
          Number(day.slice(0, 4)) > THEME_DAY_MAX_YEAR
        ) {
          ctx.addIssue({
            code: 'custom',
            path: [key, field],
            params: {
              key: 'themeYearOutOfRange',
              min: THEME_DAY_MIN_YEAR,
              max: THEME_DAY_MAX_YEAR,
            },
          });
        }
      }
    }
  })
  .transform((values) => {
    const recurring = (key: RecurringThemeKey) => {
      const { enabled, startsOn, endsOn } = values[key];
      return isDay(startsOn) && isDay(endsOn)
        ? { enabled, ...offsetsFromDates(key, startsOn, endsOn) }
        : { enabled, startOffset: 0, endOffset: 0 };
    };
    const { enabled, startsOn, endsOn } = values.FIREWORKS;
    return {
      TET: recurring('TET'),
      FIREWORKS: {
        enabled,
        startsOn: startsOn === '' ? null : startsOn,
        endsOn: endsOn === '' ? null : endsOn,
      },
      MID_AUTUMN: recurring('MID_AUTUMN'),
      CHRISTMAS: recurring('CHRISTMAS'),
    };
  })
  .pipe(updateThemeSettingsRequestSchema);

/** ADM-SET06: the four holiday themes, saved together (PUT /settings/themes). */
export function useThemesForm(settings: ShopSettings, today: string) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const values = useMemo(() => themeFormValues(settings.themes, today), [settings, today]);
  const form: ThemesForm = useForm({
    resolver: formResolver<ThemesFormValues, UpdateThemeSettingsRequest>(
      themesFormSchema,
      FORM_FIELD_OF,
    ),
    values,
  });
  const mutation = useMutation({
    mutationFn: settingsApi.updateThemes,
    onSuccess: (saved) => queryClient.setQueryData(SHOP_SETTINGS_QUERY_KEY, saved),
  });
  const onSubmit = form.handleSubmit(async (body) => {
    try {
      await mutation.mutateAsync(body);
      toast.show(t('themes.saved'), 'info');
    } catch (error) {
      if (
        !applyServerErrors(form, renameFieldErrors(error, FORM_FIELD_OF), t, {
          max: FIREWORKS_MAX_DAYS,
        })
      ) {
        toast.show(errorMessage(t, error), 'error');
      }
    }
  });
  /** Puts a recurring theme's days back to its default run (Tết and Mid-Autumn: from the lunar calendar). */
  const resetDays = (key: ThemeKey) => {
    const days = defaultThemeDays(key, today);
    form.setValue(`${key}.startsOn`, days.startsOn, { shouldDirty: true, shouldValidate: true });
    form.setValue(`${key}.endsOn`, days.endsOn, { shouldDirty: true, shouldValidate: true });
  };
  return { form, onSubmit, isSubmitting: mutation.isPending, resetDays };
}
