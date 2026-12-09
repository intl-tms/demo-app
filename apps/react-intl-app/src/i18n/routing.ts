// react-intl has no routing of its own: the locales, and the `[locale]` segment
// that carries one, are the website's.
export const locales = ['en', 'da'] as const;
export const defaultLocale = 'en';

export type Locale = (typeof locales)[number];

export function hasLocale(value: unknown): value is Locale {
  return locales.includes(value as Locale);
}
