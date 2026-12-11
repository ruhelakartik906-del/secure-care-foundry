import { describe, expect, it } from "vitest";
import { isPublishedMedia, isSafeMediaPath } from "@/lib/cms/media-access";

const snapshot = { blogs: [{ image: "/cms-media/2026/12/ot-room-abc.webp", html: '<img src="/cms-media/2026/12/inline-1.webp">' }], overrides: [] };

describe("image library access without sign-in", () => {
  it("serves only images that published content uses", () => {
    expect(isPublishedMedia(snapshot, "2026/12/ot-room-abc.webp")).toBe(true);
    expect(isPublishedMedia(snapshot, "2026/12/inline-1.webp")).toBe(true);
    expect(isPublishedMedia(snapshot, "2026/12/draft-only.webp")).toBe(false);
    expect(isPublishedMedia(snapshot, "2026/12/ot-room-abc")).toBe(false);
    expect(isPublishedMedia(null, "2026/12/ot-room-abc.webp")).toBe(false);
  });
  it("refuses unsafe file paths", () => {
    expect(isSafeMediaPath("../secret.webp")).toBe(false);
    expect(isSafeMediaPath("a/../b.webp")).toBe(false);
    expect(isSafeMediaPath("/abs.webp")).toBe(false);
    expect(isSafeMediaPath("2026/12/x.webp")).toBe(true);
  });
});
