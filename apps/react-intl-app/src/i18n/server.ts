import * as rootParams from 'next/root-params';
import {notFound} from 'next/navigation';
import {createIntl, createIntlCache} from 'react-intl/server';
import {editingMessages, isEditingSession} from '@/tms/messages';
import {catalogs, type Messages} from './catalogs';
import {hasLocale, type Locale} from './routing';

// One cache for every `createIntl`, as react-intl recommends.
const cache = createIntlCache();

/** The locale of the matched `[locale]` segment. */
export async function getLocale(): Promise<Locale> {
  const locale = await rootParams.locale();
  if (!hasLocale(locale)) notFound();
  return locale;
}

/**
 * The messages of a locale: marked during an editing session, with the values
 * saved through the editing tools laid over them; as bundled otherwise.
 */
export async function getMessages(locale: Locale): Promise<Messages> {
  const messages = catalogs[locale];
  return (await isEditingSession()) ? editingMessages(messages, locale) : messages;
}

/**
 * react-intl for a Server Component. `react-intl` itself is a client entry;
 * `react-intl/server` is the one a Server Component imports.
 */
export async function getIntl() {
  const locale = await getLocale();
  return createIntl({locale, messages: await getMessages(locale)}, cache);
}
