import {
  THEME_KEYS,
  activeThemeOn,
  nextOccurrence,
  themeOverlaps,
  type ThemeKey,
} from '@motorent/contracts/themes';
import { addCalendarDays } from '@motorent/contracts/shop-time';
import { useState } from 'react';
import { useTranslations } from 'use-intl';
import { useFormatCalendarDay } from '~/lib/format/use-format-calendar-day';
import { useShopSettings } from '~/lib/settings/settings-query';
import { shopDate } from '~/lib/time/shop-time';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';

/** What a theme's card says about it, read from the saved settings. */
export interface ThemeCardView {
  key: ThemeKey;
  /** Whether the site shows this theme now. */
  active: boolean;
  /** Whether the owner has it switched on (a switched-off theme never runs). */
  enabled: boolean;
  /** The days of its run today or next, as the shop reads them; null when there is none. */
  next: { from: string; to: string } | null;
  /** A dated theme whose saved days are over; null otherwise. */
  past: { from: string; to: string } | null;
  /** The anchor day of that run (Tết's 1st, the full moon); only for the lunar themes. */
  anchor: { year: number; date: string } | null;
}

type LunarThemeKey = 'TET' | 'MID_AUTUMN';
const isLunar = (key: ThemeKey): key is LunarThemeKey => key === 'TET' || key === 'MID_AUTUMN';

export function useThemesPage() {
  const t = useTranslations();
  const dynamic = useDynamicTranslations();
  const formatDay = useFormatCalendarDay();
  const settingsQuery = useShopSettings();
  // The shop's day when the page opened; a page left open overnight is refreshed by reloading.
  const [today] = useState(() => shopDate(new Date()));
  const themes = settingsQuery.data?.themes;
  // Worked out here, with the function the api uses, so a save shows at once (no cached answer in between).
  const activeTheme = themes ? activeThemeOn(themes, today) : null;

  const cards: ThemeCardView[] = themes
    ? THEME_KEYS.map((key) => {
        const run = nextOccurrence(themes, key, today);
        const anchorDay =
          run !== null && isLunar(key)
            ? addCalendarDays(run.startsOn, -themes[key].startOffset)
            : null;
        return {
          key,
          active: activeTheme === key,
          enabled: themes[key].enabled,
          past:
            run === null &&
            key === 'FIREWORKS' &&
            themes.FIREWORKS.startsOn !== null &&
            themes.FIREWORKS.endsOn !== null
              ? {
                  from: formatDay(themes.FIREWORKS.startsOn),
                  to: formatDay(themes.FIREWORKS.endsOn),
                }
              : null,
          next: run === null ? null : { from: formatDay(run.startsOn), to: formatDay(run.endsOn) },
          anchor:
            anchorDay === null
              ? null
              : { year: Number(anchorDay.slice(0, 4)), date: formatDay(anchorDay) },
        };
      })
    : [];
  const overlaps = themes
    ? themeOverlaps(themes, today).map(({ first, second }) =>
        t('themes.overlap', {
          first: t(`themes.names.${first}`),
          second: t(`themes.names.${second}`),
        }),
      )
    : [];
  return {
    settings: settingsQuery.data,
    isLoading: settingsQuery.isPending,
    errorText: settingsQuery.isError ? errorMessage(dynamic, settingsQuery.error) : null,
    retry: () => void settingsQuery.refetch(),
    today,
    cards,
    overlaps,
  };
}
