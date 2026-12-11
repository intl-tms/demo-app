import {createHandler} from '@intl-tms/core';
import {authorize, pairing} from '@/editors';
import {storybookOrigins} from '@/editors/storybook';
import {adapter, getHistory} from '@/tms/adapter';
import {bundledValues} from '@/tms/bundled';
import {config} from '@/tms/config';
import {routing} from '@/i18n/routing';

const storybooks = storybookOrigins(process.env);

const handler = createHandler({
  config,
  adapter,
  // The keys here are hashes, so without this the panel heads every translation
  // with "9s3ioP". The message in the code is the authority on a key's wording,
  // which is exactly what `sourceMessage` is for.
  metadata: (key) => {
    const sourceMessage = bundledValues(key)[routing.defaultLocale];
    return sourceMessage === undefined ? undefined : {sourceMessage};
  },
  // Someone signed in to the login for Editors who holds the Editor role, while
  // editing is switched on. Nobody signed in gets 401 and the sign-in page;
  // someone without the role gets 403.
  authorize,
  // Every saved change is kept in a revisions collection, so Editors get a
  // History section with Restore. Without this line the panel has none.
  history: getHistory,
  // Storybook signs in through a pop-up on the Editors' login and edits with
  // an editing token. It runs on its own origin, which is listed here: the
  // pop-up hands a sign-in to no other origin. With no Storybook listed (a
  // deployment without STORYBOOK_URL), there is no pairing at all.
  ...(storybooks.length === 0 ? {} : {pairing, cors: {origins: storybooks}})
});

export const GET = handler;
export const PUT = handler;
export const POST = handler;
// A cross-origin write is preceded by a preflight, which the handler answers.
export const OPTIONS = handler;
