// The demo's history against a real MongoDB: every save keeps a revision, and
// the handler serves them. Runs only when MONGODB_URI is set, in a database of
// its own that it drops afterwards.

import {createHandler} from '@intl-tms/core';
import {MongoClient, type Db} from 'mongodb';
import {afterAll, beforeAll, describe, expect, it} from 'vitest';
import {adapter, getHistory, HISTORY_PAGE_SIZE} from './adapter';
import {config} from './config';

const uri = process.env.MONGODB_URI;
const database = `intl-tms-history-test-${process.pid}`;
const ada = {identity: {id: 'u-ada', name: 'Ada Jensen'}};

describe.skipIf(uri === undefined)('history kept in MongoDB', () => {
  beforeAll(() => {
    process.env.MONGODB_DB = database;
  });

  afterAll(async () => {
    const shared = (globalThis as {tmsDb?: Promise<Db>}).tmsDb;
    const client = await new MongoClient(uri!).connect();
    await client.db(database).dropDatabase();
    await client.close();
    if (shared) await (await shared).client.close();
  });

  it('keeps a revision per save, newest first, with who made it', async () => {
    await adapter.saveValue('h.one', {locale: 'da', value: 'Første'}, ada);
    await adapter.saveValue('h.one', {locale: 'da', value: 'Anden'}, ada);
    const page = await getHistory('h.one', {});
    expect(page.entries.map(({value, locale, by}) => ({value, locale, by}))).toEqual([
      {value: 'Anden', locale: 'da', by: ada.identity},
      {value: 'Første', locale: 'da', by: ada.identity}
    ]);
  });

  it('a save without an identity is kept without an author', async () => {
    await adapter.saveValue('h.anon', {locale: 'en', value: 'x'});
    expect((await getHistory('h.anon', {})).entries[0]?.by).toBeUndefined();
  });

  it('narrows to one locale', async () => {
    await adapter.saveValue('h.two', {locale: 'da', value: 'Hej'}, ada);
    await adapter.saveValue('h.two', {locale: 'en', value: 'Hi'}, ada);
    expect((await getHistory('h.two', {locale: 'en'})).entries.map((entry) => entry.value)).toEqual(['Hi']);
  });

  it('pages with the cursor it gives out, and says when there is no more', async () => {
    for (let i = 0; i <= HISTORY_PAGE_SIZE; i++) await adapter.saveValue('h.many', {locale: 'da', value: `v${i}`}, ada);
    const first = await getHistory('h.many', {});
    const second = await getHistory('h.many', {cursor: first.next});
    expect([first.entries.length, first.next !== undefined, second.entries.map((entry) => entry.value), second.next]).toEqual([
      HISTORY_PAGE_SIZE,
      true,
      ['v0'],
      undefined
    ]);
  });

  it('a cursor it never gave out ends the list', async () => {
    expect(await getHistory('h.one', {cursor: 'not-an-id'})).toEqual({entries: []});
  });

  it('the handler serves it, with the time as ISO 8601', async () => {
    const handler = createHandler({config, adapter, authorize: () => ada, history: getHistory});
    const response = await handler(new Request(`${config.basePath}/keys/h.one/history?locale=da`));
    const body = await response.json();
    expect([response.status, body.entries.length, typeof body.entries[0].at, body.entries[0].by]).toEqual([200, 2, 'string', ada.identity]);
  });
});
