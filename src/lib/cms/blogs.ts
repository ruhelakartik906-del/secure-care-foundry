type Post = { slug: string; publishedAt: string; sections: unknown[]; html?: string };

/** Drops null/empty fields the database sends so a dashboard post has the same shape as a built-in one. */
function tidy<T extends Post>(post: T): T {
  const out = {} as Record<string, unknown>;
  for (const [key, value] of Object.entries(post as Record<string, unknown>)) {
    if (value === null || value === undefined || value === "" || value === false) continue;
    if (Array.isArray(value) && value.length === 0 && key !== "sections") continue;
    out[key] = value;
  }
  if (!Array.isArray(out["sections"]) || out["html"]) out["sections"] = [];
  return out as T;
}

/** Built-in posts stay in place; a dashboard post with the same slug replaces it, new ones go first (newest first), removed ones disappear. */
export function mergeCmsBlogs<T extends Post>(code: readonly T[], cms: { posts: T[]; removed: string[] }): T[] {
  const posts = cms.posts.map(tidy);
  const bySlug = new Map(posts.map((post) => [post.slug, post]));
  const kept = code.filter((post) => !cms.removed.includes(post.slug) || bySlug.has(post.slug)).map((post) => bySlug.get(post.slug) ?? post);
  const codeSlugs = new Set(code.map((post) => post.slug));
  const added = posts.filter((post) => !codeSlugs.has(post.slug)).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return [...added, ...kept];
}

/** Adds ids to H2 headings of editor HTML and lists them for the table of contents. */
export function htmlHeadings(html: string, idOf: (heading: string) => string): { html: string; toc: string[] } {
  const toc: string[] = [];
  const out = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_m, inner: string) => {
    const label = inner.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").trim();
    if (!label) return `<h2>${inner}</h2>`;
    toc.push(label);
    return `<h2 id="${idOf(label)}">${inner}</h2>`;
  });
  return { html: out, toc };
}
