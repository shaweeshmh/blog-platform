// Shaped like the post cards, so nothing jumps when the real ones arrive.
export function PostListSkeleton() {
  return (
    <div role="status" className="divide-y divide-line">
      <span className="sr-only">Loading posts</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="py-8">
          <div className="flex items-center gap-3">
            <div className="size-8 skeleton rounded-full" />
            <div className="space-y-2">
              <div className="h-3.5 w-32 skeleton rounded" />
              <div className="h-3 w-24 skeleton rounded" />
            </div>
          </div>
          <div className="mt-5 h-7 w-3/4 skeleton rounded-md" />
          <div className="mt-4 space-y-3">
            <div className="h-4 skeleton rounded" />
            <div className="h-4 w-5/6 skeleton rounded" />
          </div>
          <div className="mt-5 flex gap-5">
            <div className="h-4 w-9 skeleton rounded" />
            <div className="h-4 w-9 skeleton rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}
