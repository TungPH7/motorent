import { COUNTRY_CODES, type CountryCode } from '@motorent/contracts/countries';
import { LOCALE } from '~/config/app-config';

const regionNames = new Intl.DisplayNames([LOCALE], { type: 'region' });

/** The country's name in the admin's language ("GB" → "Vương quốc Anh"). */
export function countryName(code: CountryCode): string {
  return regionNames.of(code) ?? code;
}

export interface CountryOption {
  code: CountryCode;
  name: string;
}

let options: CountryOption[] | undefined;

/** Every country, sorted by its name in the admin's language, for a nationality select. */
export function countryOptions(): readonly CountryOption[] {
  options ??= COUNTRY_CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) =>
    a.name.localeCompare(b.name, LOCALE),
  );
  return options;
}
