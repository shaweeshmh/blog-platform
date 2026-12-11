// Next.js hands a page its slug still URL-encoded when it isn't plain ASCII
// ("%D9%85..." for Arabic), while generateMetadata gets it decoded. Slugs never
// contain "%", so decoding one that is already decoded changes nothing.
export function decodeSlug(slug: string) {
  try {
    return decodeURIComponent(slug);
  } catch {
    // A broken escape like "%E0%A4%A" can't be a real slug.
    return slug;
  }
}
