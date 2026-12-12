import { BrushStroke } from "@/components/illustrations";
import { type Category, categoryName } from "@/lib/categories";
import { CategoryNav } from "./category-nav";

/** The category's name and the row of categories, at the top of its page. */
export function CategoryHeader({ category }: { category: Category }) {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">
        <span className="relative isolate -ml-4 inline-block px-4 py-2">
          <BrushStroke />
          {categoryName(category)}
        </span>
      </h1>
      <CategoryNav current={category} />
    </>
  );
}
