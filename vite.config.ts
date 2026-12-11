// @lovable.dev/vite-tanstack-config already includes tanstackStart, viteReact, tailwindcss, tsConfigPaths,
// nitro, VITE_* env injection and @ alias — do NOT add them manually.
import { readFileSync } from "node:fs";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { prepareCms } from "./scripts/cms-build";

// Production builds first pull the published dashboard content and refresh the page list, sitemap and redirect rules.
if (process.argv.includes("build")) await prepareCms();
const pages = JSON.parse(readFileSync("prerender-pages.json", "utf8")) as string[];

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
    // Every public page is rendered to static HTML at build time (Hostinger static hosting).
    // "/admin" is only an empty client shell (root layout, no admin content) so static hosts can serve /admin/* deep links.
    pages: pages.map((path) => (path === "/admin" ? { path, prerender: { headers: { "X-TSS_SHELL": "true" } } } : { path })),
    prerender: { enabled: true, autoStaticPathsDiscovery: false },
  },
});
