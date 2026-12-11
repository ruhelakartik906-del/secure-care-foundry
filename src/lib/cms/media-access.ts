// Decides which dashboard images may leave the private "media" bucket without a sign-in:
// only files that published website content refers to as "/cms-media/<path>".
const SAFE_PATH = /^[A-Za-z0-9][A-Za-z0-9/_.-]*\.(?:webp|png|jpe?g|gif)$/;

export const isSafeMediaPath = (path: string) => SAFE_PATH.test(path) && !path.includes("..") && !path.includes("//");

/** True only when the published content snapshot refers to exactly this file. */
export function isPublishedMedia(snapshot: unknown, path: string): boolean {
  if (!isSafeMediaPath(path)) return false;
  const text = JSON.stringify(snapshot ?? null);
  const found = [...text.matchAll(/\/cms-media\/([A-Za-z0-9/_.-]+\.(?:webp|png|jpe?g|gif))/g)].map((m) => m[1]);
  return found.includes(path);
}
