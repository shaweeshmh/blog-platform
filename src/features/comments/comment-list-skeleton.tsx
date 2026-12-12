export function CommentListSkeleton() {
  return (
    <div role="status" className="divide-y divide-line border-t border-line">
      <span className="sr-only">Loading comments</span>
      {[0, 1].map((i) => (
        <div key={i} className="py-5">
          <div className="flex items-center gap-3">
            <div className="size-8 skeleton rounded-full" />
            <div className="h-4 w-28 skeleton rounded" />
            <div className="h-3.5 w-20 skeleton rounded" />
          </div>
          <div className="mt-2 space-y-2.5 pl-11">
            <div className="h-4 w-4/5 skeleton rounded" />
            <div className="h-4 w-1/2 skeleton rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}
