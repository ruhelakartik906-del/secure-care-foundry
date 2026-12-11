import { absUrl } from "./site-url";
import { socialImagePath } from "./social-images";
import { pageSeo } from "@/data/page-seo";
import { robotsContent } from "./seo";

export function blogSeo(rawTitle: string, rawDescription: string, path: string, image?: string, article = false, opts: { canonical?: string | undefined; noindex?: boolean | undefined } = {}) {
  // Dashboard edits for this page, when there are any.
  const copy = pageSeo[path];
  const title = copy?.title ?? rawTitle;
  const description = copy?.description ?? rawDescription;
  const canonical = absUrl(copy?.canonical || opts.canonical || path);
  const socialImage = absUrl(socialImagePath(path));
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: article ? "article" : "website" },
      { property: "og:url", content: canonical },
      { name: "twitter:card", content: socialImage ? "summary_large_image" : "summary" },
      ...(socialImage ? [
        { property: "og:image", content: socialImage },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:image", content: socialImage },
      ] : []),
      ...(opts.noindex ? [{ name: "robots", content: robotsContent(false, true) }] : []),
    ],
    links: [{ rel: "canonical", href: canonical }],
  };
}