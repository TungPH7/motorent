import {
  DEFAULT_THEME_SETTINGS,
  nextOccurrence,
  type RecurringThemeKey,
  type ThemeKey,
  type ThemeSettings,
} from '@motorent/contracts/themes';

/** One theme as the form holds it: its switch and its two days (`YYYY-MM-DD`, or empty). */
export interface ThemeFormEntry {
  enabled: boolean;
  startsOn: string;
  endsOn: string;
}

export type ThemesFormValues = Record<ThemeKey, ThemeFormEntry>;

/** The days a theme shows: the run on today or the next one, or empty when there is none. */
export function themeDays(
  settings: ThemeSettings,
  key: ThemeKey,
  today: string,
): Pick<ThemeFormEntry, 'startsOn' | 'endsOn'> {
  const run = nextOccurrence(settings, key, today);
  return { startsOn: run?.startsOn ?? '', endsOn: run?.endsOn ?? '' };
}

/** The saved settings as the form shows them: every theme's switch and the days it runs next. */
export function themeFormValues(themes: ThemeSettings, today: string): ThemesFormValues {
  // A dated theme shows its own days even when they are past; the others show their next run.
  const dated = (): ThemeFormEntry => ({
    enabled: themes.FIREWORKS.enabled,
    startsOn: themes.FIREWORKS.startsOn ?? '',
    endsOn: themes.FIREWORKS.endsOn ?? '',
  });
  const recurring = (key: RecurringThemeKey): ThemeFormEntry => ({
    enabled: themes[key].enabled,
    ...themeDays(themes, key, today),
  });
  return {
    TET: recurring('TET'),
    FIREWORKS: dated(),
    MID_AUTUMN: recurring('MID_AUTUMN'),
    CHRISTMAS: recurring('CHRISTMAS'),
  };
}

/** The days a theme takes again when the owner asks for its default run. */
export function defaultThemeDays(key: ThemeKey, today: string) {
  return themeDays(DEFAULT_THEME_SETTINGS, key, today);
}
