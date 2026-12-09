import {markCatalog, type Catalog} from '@intl-tms/core';

// react-intl's ids are flat and dotted ("home.title"). With the default "."
// separator `markCatalog` would escape the dot and the key would read
// "home\.title"; with a separator no id contains, the key is the id as written.
// Every place that turns an id into a key uses these.
export const markOptions = {separator: '/'} as const;

/** The key `markCatalog` gives a message id: the id, escaped only if it holds the separator. */
export function keyOf(id: string) {
  return id.replaceAll('\\', '\\\\').replaceAll(markOptions.separator, `\\${markOptions.separator}`);
}

/** Lays the values saved through the editing tools, by key, over a locale's messages. */
export function withStoredValues<T extends Record<string, string>>(messages: T, stored: ReadonlyMap<string, string>): T {
  return Object.fromEntries(Object.entries(messages).map(([id, value]) => [id, stored.get(keyOf(id)) ?? value])) as T;
}

/** Attaches a Marker naming its key to every message. */
export function markMessages<T extends Record<string, string>>(messages: T): T {
  return markCatalog(messages as T & Catalog, markOptions);
}
