import {MongoClient, ObjectId, type Db, type Filter} from 'mongodb';
import {
  isEmptyPatch,
  writePatch,
  type HistoryQuery,
  type HistorySource,
  type StorageAdapter,
  type Usage
} from '@intl-tms/core';
import {bundledValues} from './bundled';
import type {config} from './config';

type Config = typeof config;
type Locale = Config['locales'][number];

// One document per (key, locale): the row's columns sit next to them, with who
// changed the row last and when.
type TranslationDoc = {
  key: string;
  locale: Locale;
  value: string;
  changedBy?: {id: string; name?: string};
  changedAt?: Date;
};
// One document per saved change: the row as it was after it, never updated or
// deleted. The Core keeps no history; this collection is the demo's choice.
type RevisionDoc = {
  _id?: ObjectId;
  key: string;
  locale: Locale;
  value: string;
  changedBy?: {id: string; name?: string};
  changedAt: Date;
};
// One document per (key, url).
type UsageDoc = {key: string; url: string; title?: string; count: number; lastSeen: Date};

// Keep one connection per process: pages and the route handler are bundled
// separately, and dev reloads re-evaluate modules.
const store = globalThis as {tmsDb?: Promise<Db>};

async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  const client = await new MongoClient(uri).connect();
  const db = client.db(process.env.MONGODB_DB ?? 'intl-tms-react-intl');
  await Promise.all([
    db.collection('translations').createIndex({key: 1, locale: 1}, {unique: true}),
    db.collection('translations').createIndex({locale: 1}),
    db.collection('usage').createIndex({key: 1, url: 1}, {unique: true}),
    // A key's history is read newest first, one page at a time.
    db.collection('revisions').createIndex({key: 1, _id: -1}),
    db.collection('revisions').createIndex({key: 1, locale: 1, _id: -1})
  ]);
  return db;
}

function db() {
  if (!store.tmsDb) {
    store.tmsDb = connect();
    // A failed connection is retried on the next call instead of being kept.
    store.tmsDb.catch(() => (store.tmsDb = undefined));
  }
  return store.tmsDb;
}

const translations = async () => (await db()).collection<TranslationDoc>('translations');
const usage = async () => (await db()).collection<UsageDoc>('usage');
const revisions = async () => (await db()).collection<RevisionDoc>('revisions');

export const adapter: StorageAdapter<Config> = {
  async getValues(key) {
    const docs = await (await translations())
      // Who changed a row is kept for the website, not sent to the panel.
      .find({key}, {projection: {_id: 0, key: 0, changedBy: 0, changedAt: 0}})
      .toArray();
    // A locale with no stored row answers with its bundled message, so the
    // panel edits the real pattern instead of the formatted text on the page.
    const bundled = Object.entries(bundledValues(key)).map(([locale, value]) => [locale, {value}]);
    return Object.fromEntries([...bundled, ...docs.map(({locale, ...row}) => [locale, row])]);
  },

  async saveValue(key, write, context) {
    const patch = writePatch(write);
    if (isEmptyPatch(patch)) return;
    // The Core passes on who the authorization check said the Editor is and
    // records nothing itself; storing it is this adapter's choice.
    const changedAt = new Date();
    const changed = context?.identity ? {changedBy: context.identity, changedAt} : {};
    const row = await (await translations()).findOneAndUpdate(
      {key, locale: write.locale},
      // A new row starts with an empty value; Mongo rejects a path that is in
      // both operators.
      {$set: {...patch, ...changed}, ...('value' in patch ? {} : {$setOnInsert: {value: ''}})},
      {upsert: true, returnDocument: 'after', projection: {_id: 0, value: 1}}
    );
    // History records the merged row, not the patch, so every revision can be
    // restored on its own. Not in a transaction: those need a replica set, and
    // a demo that loses a revision when the process dies mid-save is fine. A
    // website that must never lose one writes both in a transaction.
    await (await revisions()).insertOne({
      key,
      locale: write.locale,
      value: row?.value ?? '',
      ...(context?.identity ? {changedBy: context.identity} : {}),
      changedAt
    });
  },

  async getUsage(key) {
    const docs = await (await usage())
      .find({key}, {projection: {_id: 0}})
      .sort({lastSeen: -1})
      .toArray();
    return docs.map(
      ({lastSeen, ...doc}): Usage => ({...doc, source: 'runtime', lastSeen: lastSeen.toISOString()})
    );
  },

  async reportUsage(report) {
    if (report.keys.length === 0) return;
    const lastSeen = new Date();
    await (await usage()).bulkWrite(
      report.keys.map(({key, count}) => ({
        updateOne: {
          filter: {key, url: report.url},
          // A report without a title keeps the stored one.
          update: {
            $set: {count, lastSeen, ...(report.title === undefined ? {} : {title: report.title})}
          },
          upsert: true
        }
      }))
    );
  }
};

/** How many revisions one page of history holds. */
export const HISTORY_PAGE_SIZE = 20;

/**
 * One page of a key's history, newest first, for `createHandler`'s `history`
 * hook. The cursor is the id of the last revision on the previous page.
 */
export async function getHistory(key: string, {locale, cursor}: HistoryQuery): Promise<HistorySource> {
  // A cursor this function never gave out ends the list rather than restarting it.
  if (cursor !== undefined && !ObjectId.isValid(cursor)) return {entries: []};
  const filter: Filter<RevisionDoc> = {
    key,
    ...(locale === undefined ? {} : {locale: locale as Locale}),
    ...(cursor === undefined ? {} : {_id: {$lt: new ObjectId(cursor)}})
  };
  // One more than a page says whether there is another page.
  const docs = await (await revisions())
    .find(filter)
    .sort({_id: -1})
    .limit(HISTORY_PAGE_SIZE + 1)
    .toArray();
  const page = docs.slice(0, HISTORY_PAGE_SIZE);
  return {
    // Handing the documents over whole would be safe too: the handler sends
    // only the members the wire defines.
    entries: page.map((doc) => ({
      id: doc._id.toHexString(),
      locale: doc.locale,
      value: doc.value,
      at: doc.changedAt,
      by: doc.changedBy
    })),
    next: docs.length > HISTORY_PAGE_SIZE ? page.at(-1)!._id.toHexString() : undefined
  };
}

/** Every stored value of one locale, by key: the overlay for a whole locale's messages in one query. */
export async function getLocaleValues(locale: string) {
  const docs = await (await translations())
    .find({locale: locale as Locale}, {projection: {_id: 0, key: 1, value: 1}})
    .toArray();
  return new Map(docs.map((doc) => [doc.key, doc.value]));
}
