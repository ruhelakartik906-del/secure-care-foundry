# Dashboard content at build time (`src/lib/cms`, `scripts/cms-build.ts`)

- A production build first calls `cms_public_snapshot()` with the publishable key and writes `src/data/cms/*.json`; on any failure the committed JSON stays, so a build never breaks and never needs a secret.
- `src/data/*` modules stay the fallback: each applies its overrides in place via `applyDoc`/`applyRecord`/`applyList`, so with no edits the output is byte-identical to the built-in content.
- `isLockedDoc` blocks every edit to the Laminar Air Flow page; redirects from the dashboard can never replace a live page (`activeRedirects`).
- `scripts/gen-static.ts` writes dashboard redirects into `.htaccess` and `vercel.json`; `src/server.ts` reads the same list.
- `scripts/cms-import.ts` is the one-time, idempotent copy of built-in content into the cms_ tables (needs server-side env keys; never overwrites rows).
- The `media` bucket has no anonymous read; the build copies images through `/api/public/cms-media/*`, which serves only files referenced by published content (`media-access.ts`), so drafts and unused uploads stay private.
