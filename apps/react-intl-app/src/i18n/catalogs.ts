import da from '../../messages/da.json';
import en from '../../messages/en.json';
import type {Locale} from './routing';

/** react-intl's messages: flat ids to ICU patterns. */
export type Messages = Record<string, string>;

// The messages that ship with the code, as written: ICU patterns, not the
// formatted text a page shows.
export const catalogs: Record<Locale, Messages> = {en, da};
