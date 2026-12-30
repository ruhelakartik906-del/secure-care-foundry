import { sitemapXml } from "./lib/sitemap";
import { SITE_URL } from "./lib/site-url";
import { canIndexHost, guardIndexingHtml } from "./lib/indexing-guard";
import { cities, cityPath } from "@/data/cities";
import { compliance, comparisons } from "@/data/resources";
import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { products, modularOtOptions } from "./data/products";
import { locations } from "./data/locations";
import { hospitalOtPath, hospitalOtDestination } from "./lib/retired-pages";
import { withSecurityHeaders } from "./lib/security-headers";
import { activeRedirects } from "./lib/cms/redirects";
import { staticPaths } from "./lib/static-pages";
import { legacyRedirect } from "./lib/legacy-redirects";

// Redirects managed in the admin dashboard (same list as public/.htaccess and vercel.json).
let cmsRedirects: Map<string, { to: string; code: number }> | undefined;
function cmsRedirect(pathname: string) {
  cmsRedirects ??= new Map(activeRedirects(staticPaths()).map((r) => [r.from, { to: r.to, code: r.code }]));
  return cmsRedirects.get(pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname);
}

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

const SITE_ORIGIN = SITE_URL;
const CANONICAL_HOST = "www.unicaremedicalsolutions.com";


const permanent = (to: string, code = 301) => new Response(null, { status: code, headers: { location: to, "cache-control": "public, max-age=3600" } });


function withHeader(response: Response, name: string, value: string): Response {
  const headers = new Headers(response.headers);
  headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

const siteServer = {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);
      // Old-website addresses: one permanent hop to the current page (canonical host in production).
      const legacy = legacyRedirect(url.pathname);
      if (legacy) {
        const live = [CANONICAL_HOST, "unicaremedicalsolutions.com", "secure-care-foundry.lovable.app"].includes(url.hostname);
        return permanent(live ? `${SITE_ORIGIN}${legacy}` : legacy);
      }
      // Retire only the published duplicate; leave preview and production rendering untouched.
      // The admin server routes (/api/public/*) stay reachable there for the static live site's dashboard.
      if (url.hostname === "secure-care-foundry.lovable.app" && !url.pathname.startsWith("/api/public/")) {
        return permanent(`${SITE_ORIGIN}${url.pathname}${url.search}`);
      }
      if (url.pathname.replace(/\/+$/, "") === hospitalOtPath) return permanent(`${hospitalOtDestination}${url.search}`);
      const isProdHost = [CANONICAL_HOST, "unicaremedicalsolutions.com"].includes(url.hostname);
      // apex → www, http → https (production domain only, never preview/localhost)
      if (isProdHost && (url.hostname !== CANONICAL_HOST || url.protocol === "http:")) {
        return permanent(`${SITE_ORIGIN}${url.pathname}${url.search}`);
      }

      if (url.pathname === "/robots.txt") {
        const txt = `User-agent: *\nAllow: /\nDisallow: /search\nDisallow: /admin\nDisallow: /private/\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
        return new Response(txt, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
      }
      if (url.pathname === "/sitemap.xml" || url.pathname === "/sitemap-index.xml") {
        return new Response(sitemapXml(), { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=900" } });
      }

      if (url.pathname === "/projects" || url.pathname === "/projects/") return permanent("/products");

      const prerendering = typeof process !== "undefined" && process.env["TSS_PRERENDERING"] === "true";
      const isPage = !prerendering && request.method === "GET" && !/\.[a-z0-9]{2,5}$/i.test(url.pathname) && !url.pathname.startsWith("/_") && !url.pathname.startsWith("/api/") && !url.pathname.startsWith("/assets/");
      if (isPage) {
        const moved = cmsRedirect(url.pathname);
        if (moved) return permanent(moved.to, moved.code);
        // one URL convention: no trailing slash
        if (url.pathname.length > 1 && url.pathname.endsWith("/")) return permanent(`${url.pathname.replace(/\/+$/, "")}${url.search}`);
        // flat & singular location URLs → canonical nested plural URLs
        const flat = url.pathname.match(/^\/(modular-operation-theatre|medical-gas-pipeline)-manufacturers?-in-([a-z-]+)$/);
        if (flat && locations.some((l) => l.slug === flat[2])) return permanent(`/${flat[1]}-manufacturers-in/${flat[2]}`);
        const singular = url.pathname.match(/^\/(modular-operation-theatre|medical-gas-pipeline)-manufacturer\/([a-z-]+)$/);
        if (singular) return permanent(`/${singular[1]}-manufacturers-in/${singular[2]}`);
        if (/^\/(blog|reset-password)(\/|$)/.test(url.pathname)) return new Response(null, { status: 301, headers: { location: "/" } });
      }
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const rendered = await normalizeCatastrophicSsrResponse(response);
      // The admin section is client-rendered and must never be indexed on any host.
      const normalized = /^\/admin(\/|$)/.test(url.pathname) ? withHeader(rendered, "X-Robots-Tag", "noindex, nofollow") : rendered;
      if (!prerendering && !canIndexHost(url.hostname)) {
        const headers = new Headers(normalized.headers);
        headers.set("X-Robots-Tag", "noindex, nofollow");
        if (headers.get("content-type")?.includes("text/html")) {
          headers.delete("content-length");
          return new Response(guardIndexingHtml(await normalized.text(), url.hostname), { status: normalized.status, statusText: normalized.statusText, headers });
        }
        return new Response(normalized.body, { status: normalized.status, statusText: normalized.statusText, headers });
      }
      return normalized;
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    return withSecurityHeaders(await siteServer.fetch(request, env, ctx));
  },
};
