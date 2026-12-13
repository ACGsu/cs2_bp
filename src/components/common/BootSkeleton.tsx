export function BootSkeleton() {
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-4 py-4">
          <div className="h-6 w-36 rounded-none bg-wash/6 animate-pulse" />
          <div className="h-12 w-4/5 rounded-none bg-wash/8 animate-pulse" />
          <div className="h-20 w-full rounded-none bg-wash/5 animate-pulse" />
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="h-20 rounded-none bg-wash/5 animate-pulse" />
            <div className="h-20 rounded-none bg-wash/5 animate-pulse" />
            <div className="h-20 rounded-none bg-wash/5 animate-pulse" />
          </div>
        </div>
        <div className="lg:col-span-7">
          <div className="esports-panel rounded-none p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="h-7 w-44 rounded bg-wash/8 animate-pulse" />
              <div className="h-6 w-16 rounded bg-wash/6 animate-pulse" />
            </div>
            <div className="h-24 rounded-none bg-wash/5 animate-pulse" />
            <div className="h-12 rounded-none bg-wash/6 animate-pulse" />
            <div className="h-12 rounded-none bg-wash/6 animate-pulse" />
            <div className="h-12 rounded-none bg-accent/25 animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
