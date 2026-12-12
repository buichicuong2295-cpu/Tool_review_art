import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Approval, Asset, Review, ReviewKnowledge, Rule, TrashEntry } from './domain';

export const dataDir = resolve(process.env.ART_DATA_DIR || 'data');
export const imageDir = resolve(dataDir, 'images');
type Tables = { assets: Asset; rules: Rule; reviews: Review; approvals: Approval; knowledge: ReviewKnowledge };
type Table = keyof Tables;
let database: DatabaseSync | undefined;
export function db() {
  if (database) return database;
  mkdirSync(imageDir, { recursive: true });
  const connection = new DatabaseSync(resolve(dataDir, 'studio.sqlite'));
  connection.exec(`PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS assets (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS rules (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS approvals (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS knowledge (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS asset_trash (groupId TEXT PRIMARY KEY, trashedAt TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS pending_image_deletes (filename TEXT PRIMARY KEY);
    CREATE INDEX IF NOT EXISTS review_asset ON reviews(json_extract(payload, '$.assetId'));
    CREATE UNIQUE INDEX IF NOT EXISTS rule_revision ON rules(json_extract(payload, '$.familyId'), json_extract(payload, '$.revision'));`);
  database = connection;
  return connection;
}
export function all<T extends Table>(table: T): Tables[T][] {
  return db().prepare(`SELECT payload FROM ${table}`).all().map(row => JSON.parse(String(row.payload)));
}
export function getRecord<T extends Table>(table: T, id: string): Tables[T] | undefined {
  const row = db().prepare(`SELECT payload FROM ${table} WHERE id = ?`).get(id);
  return row ? JSON.parse(String(row.payload)) : undefined;
}
export function save<T extends Table>(table: T, value: Tables[T]) {
  db().prepare(`INSERT INTO ${table} (id, payload) VALUES (?, ?)
    ON CONFLICT(id) DO UPDATE SET payload = excluded.payload`).run(value.id, JSON.stringify(value));
}
export function artworkTrash(): TrashEntry[] {
  return db().prepare('SELECT groupId, trashedAt FROM asset_trash ORDER BY trashedAt DESC').all()
    .map(row=>({groupId:String(row.groupId),trashedAt:String(row.trashedAt)}));
}
export function isArtworkTrashed(groupId: string) {
  return Boolean(db().prepare('SELECT 1 FROM asset_trash WHERE groupId = ?').get(groupId));
}
export function transaction<T>(task: () => T): T {
  db().exec('BEGIN IMMEDIATE');
  try {
    const result = task();
    db().exec('COMMIT');
    return result;
  } catch (error) {
    db().exec('ROLLBACK');
    throw error;
  }
}
