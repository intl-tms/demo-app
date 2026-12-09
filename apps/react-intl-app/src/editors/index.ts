// The demo's one identity provider, session store, pairing store and editing
// switch. Kept on the global object so the pages and the route handler, which
// Next.js bundles separately, and a development reload all share the same ones.
//
// The pairing itself is not kept there: the handler only accepts a pairing made
// by its own copy of @intl-tms/core, and each bundle (and each reload) has its
// own. So every module builds its pairing over the shared store, which holds
// all of its state.

import {createEditorCheck} from './check';
import {createIdentityProvider, type StandInProvider} from './identity-provider';
import {createMemoryPairingStore, type MemoryPairingStore} from '@intl-tms/core';
import {createEditorPairing} from './pairing';
import {createEditorSessions, type EditorSessions, type EditorUser} from './sessions';
import {editingEnabled} from '@/tms/config';

type Shared = {
  provider: StandInProvider;
  sessions: EditorSessions;
  pairingStore: MemoryPairingStore<EditorUser>;
  editing: {on: boolean};
};

const global = globalThis as {tmsEditors?: Shared};

function shared(): Shared {
  if (!global.tmsEditors?.pairingStore) {
    const provider = createIdentityProvider();
    const sessions = createEditorSessions({provider});
    global.tmsEditors = {provider, sessions, pairingStore: createMemoryPairingStore<EditorUser>(), editing: {on: true}};
  }
  return global.tmsEditors;
}

export const provider = shared().provider;
export const sessions = shared().sessions;
export const pairing = createEditorPairing({provider, sessions, store: shared().pairingStore});

/** Ends every session and every Storybook sign-in of one account: the emergency stop for one Editor. */
export async function endAllOf(accountId: string) {
  sessions.endAllOf(accountId);
  await pairing.endAllOf(accountId);
}

/**
 * The editing switch: a stored setting that can be changed without a deploy,
 * to stop all editing at once. A real website keeps it in its database; the
 * demo keeps it in memory, and the deployment switch `editingEnabled` still
 * has to be on as well.
 */
export const editingSwitch = {
  isOn: () => editingEnabled && shared().editing.on,
  set: (on: boolean) => {
    shared().editing.on = on;
  }
};

export const authorize = createEditorCheck({sessions, pairing, editingOn: editingSwitch.isOn});
