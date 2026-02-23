export default function VehicleDetailLoading() {
  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Back button skeleton */}
      <div className="mb-6 h-9 w-32 animate-pulse rounded-lg bg-muted" />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        {/* Photo gallery skeleton */}
        <div className="lg:col-span-3">
          <div className="aspect-[16/9] animate-pulse rounded-2xl bg-muted" />
          <div className="mt-3 flex gap-2 overflow-hidden">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="size-16 shrink-0 animate-pulse rounded-lg bg-muted sm:size-20"
              />
            ))}
          </div>
        </div>

        {/* Details skeleton */}
        <div className="space-y-6 lg:col-span-2">
          {/* Title */}
          <div className="space-y-2">
            <div className="h-7 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-8 w-1/3 animate-pulse rounded bg-muted" />
          </div>

          {/* Badges */}
          <div className="flex gap-2">
            <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
            <div className="h-6 w-24 animate-pulse rounded-full bg-muted" />
          </div>

          {/* Specs card */}
          <div className="space-y-3 rounded-2xl border p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex justify-between">
                <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                <div className="h-4 w-32 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>

          {/* Dealer card */}
          <div className="space-y-2 rounded-2xl border p-4">
            <div className="h-5 w-40 animate-pulse rounded bg-muted" />
            <div className="h-4 w-32 animate-pulse rounded bg-muted" />
          </div>
        </div>
      </div>
    </div>
  );
}
