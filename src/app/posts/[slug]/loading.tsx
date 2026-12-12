// Laid out like the post page: back link, title, author, the likes and
// comments bar, then a few paragraphs.
export default function PostLoading() {
  return (
    <main role="status" className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
      <span className="sr-only">Loading post</span>
      <div className="h-4 w-32 skeleton rounded" />
      <div className="mt-8 space-y-3">
        <div className="h-9 w-11/12 skeleton rounded-lg sm:h-10" />
        <div className="h-9 w-2/3 skeleton rounded-lg sm:h-10" />
      </div>
      <div className="mt-6 flex items-center gap-3">
        <div className="size-10 skeleton rounded-full" />
        <div className="space-y-2">
          <div className="h-4 w-36 skeleton rounded" />
          <div className="h-3.5 w-28 skeleton rounded" />
        </div>
      </div>
      <div className="mt-6 flex min-h-13 items-center gap-5 border-y border-line py-2">
        <div className="h-5 w-16 skeleton rounded" />
        <div className="h-5 w-24 skeleton rounded" />
      </div>
      <div className="mt-10 space-y-8">
        {[
          ["w-full", "w-full", "w-11/12", "w-3/5"],
          ["w-full", "w-10/12", "w-full", "w-2/5"],
        ].map((lines, i) => (
          <div key={i} className="space-y-3.5">
            {lines.map((width, j) => (
              <div key={j} className={`h-4.5 skeleton rounded ${width}`} />
            ))}
          </div>
        ))}
      </div>
    </main>
  );
}
