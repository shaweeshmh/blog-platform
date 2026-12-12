export function LikeButtonSkeleton() {
  return (
    <div role="status" className="flex h-9 items-center gap-3">
      <span className="sr-only">Loading likes</span>
      <div className="size-5 skeleton rounded-full" />
      <div className="h-4 w-12 skeleton rounded" />
    </div>
  );
}
