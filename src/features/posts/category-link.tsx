import Link from "next/link";
import { type Category, categoryName } from "@/lib/categories";

// The small label that names a post's category and opens its page.
export function CategoryLink({
  category,
  className = "",
}: {
  category: Category;
  className?: string;
}) {
  return (
    <Link
      href={`/categories/${category}`}
      // The whole page, like the links in CategoryNav.
      prefetch={true}
      className={`inline-block rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-bold text-brand-strong transition-colors hover:bg-brand hover:text-on-brand ${className}`}
    >
      {categoryName(category)}
    </Link>
  );
}
