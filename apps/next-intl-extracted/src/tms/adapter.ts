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
import limits from '../../messages/limits.json';

type Config = typeof config;
type Locale = Config['locales'][number];

// One document per (key, locale): the row's columns sit next to them. The
// columns past `value` are this website's Schema (see `config.ts`), and each is
// optional because a row may predate the Field.
type TranslationDoc = {
  key: string;
  locale: Locale;
  value: string;
  workflow?: 'needs-copy' | 'legal' | 'signed' | '';
  glossary?: string;
};

// One document per saved change: the row's writable columns as they were after
// it, and who saved it. Never updated or deleted. The Core keeps no history;
// this collection is the demo's choice.
type RevisionDoc = {
  _id?: ObjectId;
  key: string;
  locale: Locale;
  value: string;
  fields: {workflow?: string; glossary?: string};
  changedBy?: {id: string; name?: string};
  changedAt: Date;
};

/** Where the Workflow of existing content starts, so a required Field is never empty on arrival. */
const FIRST_WORKFLOW = 'needs-copy';

/**
 * The Read-only `charLimit` Field: how long the design lets a string be. The
 * website knows it and an Editor cannot change it, which is the whole point of
 * a Read-only Field — it is supplied on every read and never written.
 *
 * Kept beside the messages, keyed exactly as they are, so whoever adds a key
 * adds its limit in the same place. A key with no entry simply has no limit to
 * show, and the panel draws a dash.
 *
 * A whole number, not text: `config.ts` names this Field as the translation's
 * length limit, and the panel counts against it.
 */
const charLimitOf = (key: string): number | undefined =>
  (limits as Partial<Record<string, number>>)[key];
// One document per (key, url).
type UsageDoc = {key: string; url: string; title?: string; count: number; lastSeen: Date};

// Keep one connection per process: pages and the route handler are bundled
// separately, and dev reloads re-evaluate modules.
const store = globalThis as {tmsDb?: Promise<Db>};

async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  const client = await new MongoClient(uri).connect();
  const db = client.db(process.env.MONGODB_DB ?? 'intl-tms-extracted');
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
      .find({key}, {projection: {_id: 0, key: 0}})
      .toArray();
    const stored = new Map(docs.map(({locale, ...row}) => [locale, row]));
    const bundled = bundledValues(key);
    const charLimit = charLimitOf(key);
    const locales = new Set<Locale>([...(Object.keys(bundled) as Locale[]), ...stored.keys()]);
    // Merged per column rather than per row: a row stored before a Field existed
    // still answers with that Field, and a bundled message still backs a row
    // that has none.
    return Object.fromEntries(
      [...locales].map((locale) => {
        const row = stored.get(locale);
        return [
          locale,
          {
            // A locale with no stored row answers with its bundled message, so
            // the panel edits the real pattern instead of the formatted text on
            // the page. A stored empty string is a cleared value and stays empty.
            value: row?.value ?? bundled[locale] ?? '',
            workflow: row?.workflow ?? FIRST_WORKFLOW,
            ...(row?.glossary === undefined ? {} : {glossary: row.glossary}),
            // Never written: supplied here on every read.
            ...(charLimit === undefined ? {} : {charLimit})
          }
        ];
      })
    );
  },

  async saveValue(key, write, context) {
    const patch = writePatch(write);
    if (isEmptyPatch(patch)) return;
    const row = await (await translations()).findOneAndUpdate(
      {key, locale: write.locale},
      // A new row starts with an empty value; Mongo rejects a path that is in
      // both operators.
      {$set: patch, ...('value' in patch ? {} : {$setOnInsert: {value: ''}})},
      {upsert: true, returnDocument: 'after', projection: {_id: 0, value: 1, workflow: 1, glossary: 1}}
    );
    // History records the merged row, not the patch, so every revision can be
    // restored on its own. Not in a transaction: those need a replica set, and
    // a demo that loses a revision when the process dies mid-save is fine. A
    // website that must never lose one writes both in a transaction.
    await (await revisions()).insertOne({
      key,
      locale: write.locale,
      value: row?.value ?? '',
      fields: {
        ...(row?.workflow === undefined ? {} : {workflow: row.workflow}),
        ...(row?.glossary === undefined ? {} : {glossary: row.glossary})
      },
      // Who the authorization check said the Editor is: the Core passes it on
      // and records nothing itself.
      ...(context?.identity ? {changedBy: context.identity} : {}),
      changedAt: new Date()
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

/** Every stored value of one locale, by key: the overlay for a whole Catalog in one query. */
export async function getLocaleValues(locale: string) {
  const docs = await (await translations())
    .find({locale: locale as Locale}, {projection: {_id: 0, key: 1, value: 1}})
    .toArray();
  return new Map(docs.map((doc) => [doc.key, doc.value]));
}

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
    entries: page.map((doc) => ({
      id: doc._id.toHexString(),
      locale: doc.locale,
      value: doc.value,
      fields: doc.fields,
      at: doc.changedAt,
      by: doc.changedBy
    })),
    next: docs.length > HISTORY_PAGE_SIZE ? page.at(-1)!._id.toHexString() : undefined
  };
}
