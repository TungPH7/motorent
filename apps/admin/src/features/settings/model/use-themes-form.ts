import { calendarDateSchema, type IsoDate } from '@motorent/contracts/dates';
import { LUNAR_MAX_YEAR, LUNAR_MIN_YEAR } from '@motorent/contracts/lunar';
import type { PublicSite } from '@motorent/contracts/public-site';
import {
  updateThemeSettingsRequestSchema,
  type ShopSettings,
  type UpdateThemeSettingsRequest,
} from '@motorent/contracts/settings';
import {
  FIREWORKS_MAX_DAYS,
  activeThemeOn,
  THEME_OFFSET_MAX,
  THEME_OFFSET_MIN,
  offsetsFromDates,
  type RecurringThemeKey,
  type ThemeKey,
} from '@motorent/contracts/themes';
import { addCalendarDays } from '@motorent/contracts/shop-time';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { useFormatCalendarDay } from '~/lib/format/use-format-calendar-day';
import { formResolver } from '~/lib/forms/form-resolver';
import { renameFieldErrors } from '~/lib/forms/rename-field-errors';
import { errorMessage } from '~/lib/http/error-message';
import { settingsApi } from '~/lib/settings/settings-api';
import { PUBLIC_SITE_QUERY_KEY } from '~/lib/site/public-site-query';
import { SHOP_SETTINGS_QUERY_KEY } from '~/lib/settings/settings-query';
import { shopDate } from '~/lib/time/shop-time';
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
export const THEME_DAY_MIN_YEAR = LUNAR_MIN_YEAR + 1;
export const THEME_DAY_MAX_YEAR = LUNAR_MAX_YEAR - 1;

const isDay = (value: string): value is IsoDate => calendarDateSchema.safeParse(value).success;

/**
 * The form's days become the request: a recurring theme's two days turn into offsets from its anchor
 * (a day left empty is flagged, and so is a day too far from the anchor), and a dated theme's empty
 * day is none. The request schema then checks the result, its errors showing under the days they
 * were typed in. `formatDay` writes the anchor into the "too far" message.
 */
function createThemesFormSchema(formatDay: (day: string) => string) {
  return z
    .object({
      TET: entrySchema,
      FIREWORKS: entrySchema,
      MID_AUTUMN: entrySchema,
      CHRISTMAS: entrySchema,
    })
    .superRefine((values, ctx) => {
      for (const key of RECURRING_KEYS) {
        const { startsOn, endsOn } = values[key];
        const fields = [
          ['startsOn', startsOn],
          ['endsOn', endsOn],
        ] as const;
        let readable = true;
        for (const [field, day] of fields) {
          if (!isDay(day)) {
            readable = false;
            ctx.addIssue({ code: 'custom', path: [key, field], params: { key: 'required' } });
          } else if (
            Number(day.slice(0, 4)) < THEME_DAY_MIN_YEAR ||
            Number(day.slice(0, 4)) > THEME_DAY_MAX_YEAR
          ) {
            readable = false;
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
        if (!readable || !isDay(startsOn) || !isDay(endsOn)) continue;
        const offsets = offsetsFromDates(key, startsOn, endsOn);
        for (const [field, day, offset] of [
          ['startsOn', startsOn, offsets.startOffset],
          ['endsOn', endsOn, offsets.endOffset],
        ] as const) {
          if (offset < THEME_OFFSET_MIN || offset > THEME_OFFSET_MAX) {
            ctx.addIssue({
              code: 'custom',
              path: [key, field],
              params: {
                key: 'themeOffsetOutOfRange',
                days: THEME_OFFSET_MAX,
                anchor: formatDay(addCalendarDays(day, -offset)),
              },
            });
          }
        }
      }
    })
    .transform((values) => {
      // The days were checked above, so parsing them cannot fail here.
      const recurring = (key: RecurringThemeKey) => {
        const { enabled, startsOn, endsOn } = values[key];
        return {
          enabled,
          ...offsetsFromDates(
            key,
            calendarDateSchema.parse(startsOn),
            calendarDateSchema.parse(endsOn),
          ),
        };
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
}

/** ADM-SET06: the four holiday themes, saved together (PUT /settings/themes). */
export function useThemesForm(settings: ShopSettings, today: string) {
  const t = useDynamicTranslations();
  const formatDay = useFormatCalendarDay();
  const toast = useToast();
  const queryClient = useQueryClient();
  const values = useMemo(() => themeFormValues(settings.themes, today), [settings, today]);
  const resolver = formResolver<ThemesFormValues, UpdateThemeSettingsRequest>(
    createThemesFormSchema(formatDay),
    FORM_FIELD_OF,
  );
  const form: ThemesForm = useForm({
    resolver,
    values,
  });
  const mutation = useMutation({
    mutationFn: settingsApi.updateThemes,
    onSuccess: (saved) => {
      queryClient.setQueryData(SHOP_SETTINGS_QUERY_KEY, saved);
      // Put the theme running today straight into the public-site answer that <ActiveTheme /> reads. A
      // refetch could be served from the browser's HTTP cache (the api lets it keep the answer 15 s).
      // The day is read now, not when the page opened: after midnight, yesterday's theme must not be cached.
      queryClient.setQueryData<PublicSite>(
        PUBLIC_SITE_QUERY_KEY,
        (old) => old && { ...old, activeTheme: activeThemeOn(saved.themes, shopDate(new Date())) },
      );
    },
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
