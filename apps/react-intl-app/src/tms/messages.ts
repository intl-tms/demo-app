import {headers} from 'next/headers';
import {connection} from 'next/server';
import {isEditingRequest} from '@intl-tms/core';
import {authorize, editingSwitch} from '@/editors';
import {getLocaleValues} from './adapter';
import {markMessages, withStoredValues} from './keys';

// A page is marked only when the Toggle is set and the Editors' session may
// read: a visitor who sets the Toggle gets the page as everyone else does.
export async function isEditingSession() {
  if (!editingSwitch.isOn()) return false;
  // The session check reads the clock, which Next.js refuses while
  // prerendering the shell, even with the headers known.
  await connection();
  const request = new Request(process.env.SITE_URL ?? 'http://localhost:3000', {headers: await headers()});
  return isEditingRequest(request, authorize);
}

export async function editingMessages<T extends Record<string, string>>(messages: T, locale: string) {
  // The stored values are read per request: the Mongo driver reads the clock,
  // which Next.js refuses during a prerender.
  await connection();
  return markMessages(withStoredValues(messages, await getLocaleValues(locale)));
}
