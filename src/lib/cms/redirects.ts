import raw from "@/data/cms/redirects.json";

export type Redirect = { from: string; to: string; code: 301 | 302 };

const FROM = /^\/[A-Za-z0-9\-._~/]+$/;
const TO = /^(\/[A-Za-z0-9\-._~/?=&]*|https:\/\/[A-Za-z0-9\-._~/?=&:]+)$/;
const clean = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

export const isValidRedirect = (from: string, to: string) => FROM.test(from) && TO.test(to) && clean(from) !== clean(to) && !/^\/(admin|assets|images|fonts|og|cms-media)(\/|$)/.test(from);

/**
 * Redirects switched on in the admin dashboard when the website was built.
 * A redirect can never replace a page that is live (state, city, product and other pages stay reachable).
 */
export function activeRedirects(livePaths: readonly string[], list: unknown = raw): Redirect[] {
  const live = new Set(livePaths.map(clean));
  const seen = new Set<string>();
  const out: Redirect[] = [];
  for (const row of Array.isArray(list) ? (list as Record<string, unknown>[]) : []) {
    const from = clean(String(row["from"] ?? ""));
    const to = String(row["to"] ?? "");
    if (!isValidRedirect(from, to) || live.has(from) || seen.has(from)) continue;
    seen.add(from);
    out.push({ from, to, code: Number(row["code"]) === 302 ? 302 : 301 });
  }
  return out;
}
