// Dashboard edits (pulled from the database when the website is built) laid over the built-in content files.
// With no edits this file changes nothing, so the built-in text is always the fallback.
import raw from "@/data/cms/overrides.json";
import { applyOverrides, cloneJson, type Override } from "./paths";

const all = raw as unknown as Record<string, Override[]>;
const bases = new Map<string, unknown>();

/** The Laminar Air Flow page is company-locked: dashboard edits never apply to it. */
export const isLockedDoc = (key: string) => /(^|[:/])laminar-air-flow$/.test(key);

export function applyDoc(key: string, target: unknown): void {
  const list = all[key];
  if (!list?.length || isLockedDoc(key) || target === null || typeof target !== "object") return;
  bases.set(key, cloneJson(target));
  applyOverrides(target, list);
}

/** The built-in (unedited) version of a document, for the admin editors. */
export const codeBase = <T,>(key: string, current: T): T => (bases.has(key) ? (bases.get(key) as T) : current);

export function applyRecord(prefix: string, record: Record<string, unknown>): void {
  for (const key of Object.keys(record)) applyDoc(`${prefix}:${key}`, record[key]);
}

export function applyList<T>(prefix: string, list: readonly T[], keyOf: (item: T) => string): void {
  for (const item of list) applyDoc(`${prefix}:${keyOf(item)}`, item);
}

/** Per-page title / description / H1 / canonical edits; creates the entry when the page had none. */
export function applySeo(record: Record<string, object>): void {
  for (const key of Object.keys(all)) {
    if (!key.startsWith("seo:") || isLockedDoc(key) || !all[key]?.length) continue;
    const path = key.slice(4);
    bases.set(key, cloneJson(record[path] ?? {}));
    record[path] ??= {};
    applyOverrides(record[path], all[key] ?? []);
  }
}
