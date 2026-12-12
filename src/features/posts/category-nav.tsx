import Link from "next/link";
import { type Category, CATEGORY_SLUGS, categoryName } from "@/lib/categories";

// "All" and one link per category. The page being shown is marked with
// aria-current, which screen readers announce and the styles pick up.
export function CategoryNav({ current }: { current?: Category }) {
  const links = [
    { href: "/", name: "All", active: current === undefined },
    ...CATEGORY_SLUGS.map((slug) => ({
      href: `/categories/${slug}`,
      name: categoryName(slug),
      active: slug === current,
    })),
  ];

  return (
    <nav aria-label="Categories" className="mt-4">
      <ul className="flex flex-wrap gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              // A category page depends on its slug from the top down, so the
              // default prefetch, which skips anything tied to the URL, leaves
              // nothing to show until the click. Category pages are all
              // prerendered, so prefetching the whole page comes from the CDN.
              prefetch={true}
              aria-current={link.active ? "page" : undefined}
              className="inline-block rounded-full border border-line px-3.5 py-1.5 text-sm font-bold text-muted transition-colors hover:border-muted hover:text-fg aria-[current=page]:border-brand aria-[current=page]:bg-brand aria-[current=page]:text-on-brand"
            >
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
