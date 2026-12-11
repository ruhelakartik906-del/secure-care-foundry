/** Small helpers shared by the website build and the admin editors: field-level differences between two JSON trees. */
export type Path = (string | number)[];
export type Override = [Path, unknown];

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const unsafe = (seg: string | number) => seg === "__proto__" || seg === "constructor" || seg === "prototype";

/** Lists the smallest set of [path, value] changes that turn `base` into `next` (null = field removed). */
export function diffDoc(base: unknown, next: unknown, path: Path = [], out: Override[] = []): Override[] {
  if (isObj(base) && isObj(next)) {
    for (const key of new Set([...Object.keys(base), ...Object.keys(next)])) diffDoc(base[key], next[key], [...path, key], out);
    return out;
  }
  if (Array.isArray(base) && Array.isArray(next) && base.length === next.length) {
    base.forEach((item, i) => diffDoc(item, next[i], [...path, i], out));
    return out;
  }
  if (JSON.stringify(base ?? null) !== JSON.stringify(next ?? null)) out.push([path, next ?? null]);
  return out;
}

/** Applies [path, value] changes to `target` in place. */
export function applyOverrides(target: unknown, overrides: readonly Override[]): void {
  for (const [path, value] of overrides) {
    if (!Array.isArray(path) || path.some(unsafe)) continue;
    if (path.length === 0) {
      if (Array.isArray(target) && Array.isArray(value)) target.splice(0, target.length, ...value);
      else if (isObj(target) && isObj(value)) { for (const k of Object.keys(target)) delete target[k]; Object.assign(target, value); }
      continue;
    }
    let cur = target as Record<string | number, unknown>;
    let ok = true;
    for (let i = 0; i < path.length - 1; i++) {
      const seg = path[i] as string | number;
      let next = cur[seg];
      if (next === null || typeof next !== "object") {
        if (next !== undefined && next !== null) { ok = false; break; }
        next = typeof path[i + 1] === "number" ? [] : {};
        cur[seg] = next;
      }
      cur = next as Record<string | number, unknown>;
    }
    if (!ok) continue;
    const last = path[path.length - 1] as string | number;
    if (value === null && !Array.isArray(cur)) delete cur[last];
    else cur[last] = value;
  }
}

export const cloneJson = <T,>(value: T): T => (value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T));
