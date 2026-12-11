'use server';

import {refresh} from 'next/cache';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {EDITOR_ROLE} from '@/editors/identity-provider';
import {EDITOR_SESSION_COOKIE} from '@/editors/sessions';
import {editingSwitch, endAllOf, pairing, provider, sessions} from '@/editors';
import {accessPageAllowed} from '@/editors/access';
import {safeReturn} from '@/editors/return-path';

const secure = (process.env.SITE_URL ?? 'http://localhost:3000').startsWith('https:');

async function currentSessionId() {
  return (await cookies()).get(EDITOR_SESSION_COOKIE)?.value;
}

/** Signs in as a demo account. A real provider's sign-in replaces only this choice of account. */
export async function signInAs(accountId: string, returnTo?: string) {
  const signedIn = provider.signIn(accountId);
  if (!signedIn) return;
  const session = sessions.start(signedIn);
  const jar = await cookies();
  sessions.end(jar.get(EDITOR_SESSION_COOKIE)?.value);
  jar.set(EDITOR_SESSION_COOKIE, session.id, {
    // Not readable by script, sent only to this site, secure on https. The path
    // covers the pages as well as the endpoints, because marking reads it.
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    expires: session.expires
  });
  const back = safeReturn(returnTo);
  if (back !== undefined) redirect(back);
}

/** Signs out, here and in every Storybook this Editor signed in to. */
export async function signOut() {
  const jar = await cookies();
  const sessionId = jar.get(EDITOR_SESSION_COOKIE)?.value;
  const user = await sessions.user(sessionId);
  sessions.end(sessionId);
  if (user !== undefined) await pairing.endAllOf(user.id);
  jar.delete(EDITOR_SESSION_COOKIE);
}

/** Ends the current session at the website but leaves the cookie, as when a session runs out. */
export async function endMySessionNow() {
  sessions.end(await currentSessionId());
  refresh();
}

// What the IT department does in the identity provider. These change no
// cookie, so each asks for the page to be drawn again. A server action can be
// called by anyone who can reach the website, whatever the page shows, so each
// checks for itself. A real website checks an administrator's sign-in here.

function requireAccessPage() {
  if (!accessPageAllowed()) throw new Error('The demo access page is off: run in development, or set DEMO_ACCESS_PAGE=1.');
}

export async function setEditorRole(accountId: string, held: boolean) {
  requireAccessPage();
  provider.setRole(accountId, EDITOR_ROLE, held);
  refresh();
}

export async function setAccountDisabled(accountId: string, disabled: boolean) {
  requireAccessPage();
  provider.setDisabled(accountId, disabled);
  refresh();
}

// The emergency stop.

export async function endSessionsOf(accountId: string) {
  requireAccessPage();
  await endAllOf(accountId);
  refresh();
}

export async function setEditing(on: boolean) {
  requireAccessPage();
  editingSwitch.set(on);
  refresh();
}
