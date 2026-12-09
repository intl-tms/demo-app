import {catalogs} from '@/i18n/catalogs';
import {locales, type Locale} from '@/i18n/routing';
import {keyOf} from './keys';

const byLocale = new Map<Locale, Map<string, string>>();

function valuesOf(locale: Locale) {
  let values = byLocale.get(locale);
  if (!values) {
    values = new Map(Object.entries(catalogs[locale]).map(([id, value]) => [keyOf(id), value]));
    byLocale.set(locale, values);
  }
  return values;
}

/** One key's bundled message in every locale that has it. */
export function bundledValues(key: string) {
  const out: Partial<Record<Locale, string>> = {};
  for (const locale of locales) {
    const value = valuesOf(locale).get(key);
    if (value !== undefined) out[locale] = value;
  }
  return out;
}
