import { useId } from "react";
import { type Category, CATEGORY_SLUGS, categoryName } from "@/lib/categories";

// Radio buttons drawn as chips. They're still real radio buttons, so the
// arrow keys move between them and the form sends the chosen one.
export function CategoryPicker({
  defaultValue,
  error,
}: {
  defaultValue?: Category;
  error?: string;
}) {
  const errorId = useId();

  return (
    // The error belongs to the group, so screen readers read it with the
    // group's name.
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="text-sm font-bold text-muted">Category</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {CATEGORY_SLUGS.map((slug) => (
          <label
            key={slug}
            className="cursor-pointer rounded-full border border-line px-3.5 py-1.5 text-sm font-bold text-muted transition-colors hover:border-muted hover:text-fg has-checked:border-brand has-checked:bg-brand has-checked:text-on-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
          >
            <input
              type="radio"
              name="category"
              value={slug}
              defaultChecked={slug === defaultValue}
              className="sr-only"
            />
            {categoryName(slug)}
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
