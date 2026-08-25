/**
 * Streamed immediately while a page's data resolves.
 *
 * This matters more here than in most apps: on the PGlite development backend
 * the very first request pays roughly thirteen seconds of WASM start-up, and
 * without a loading state that is thirteen seconds of blank white — which
 * reads as broken rather than as slow. Hosted Postgres connects in
 * milliseconds and this is never seen.
 */
export default function Loading() {
  return (
    <div className="animate-pulse">
      <div className="h-3 w-24 rounded shimmer mb-3" />
      <div className="h-8 w-72 rounded shimmer mb-2" />
      <div className="h-4 w-96 max-w-full rounded shimmer mb-9" />
      <div className="h-28 w-full rounded-[var(--radius-card)] shimmer mb-8" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-9">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-[var(--radius-card)] shimmer" />
        ))}
      </div>
      <div className="grid lg:grid-cols-[1.35fr_1fr] gap-9">
        <div className="h-64 rounded-[var(--radius-card)] shimmer" />
        <div className="h-64 rounded-[var(--radius-card)] shimmer" />
      </div>
    </div>
  );
}
