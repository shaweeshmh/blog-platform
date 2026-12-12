// Laid out like the editor: the bar with Publish, the title, then the story.
export function PostFormSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading editor</span>
      <div className="-mx-4 flex items-center justify-between border-b border-line px-4 py-3">
        <div className="h-4 w-20 skeleton rounded" />
        <div className="flex gap-2">
          <div className="h-9 w-16 skeleton rounded-lg" />
          <div className="h-9 w-20 skeleton rounded-lg" />
        </div>
      </div>
      <div className="mt-10 h-10 w-2/3 skeleton rounded-lg" />
      <div className="mt-8 space-y-3.5">
        {["w-full", "w-full", "w-11/12", "w-3/5"].map((width, i) => (
          <div key={i} className={`h-4.5 skeleton rounded ${width}`} />
        ))}
      </div>
    </div>
  );
}
