/**
 * Per-route loading boundary.
 *
 * Navigation was taking 1.5-2.5s of server render before anything changed on
 * screen — every app route is force-dynamic and queries the database. With
 * only a group-level boundary, a click felt like nothing had happened. A
 * boundary on each route means the skeleton paints immediately and the delay
 * reads as loading rather than as a broken button.
 */
export default function Loading() {
  return (
    <div className="animate-pulse">
      <div className="h-7 w-48 rounded-lg shimmer mb-2.5" />
      <div className="h-4 w-72 max-w-full rounded shimmer mb-9" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-[var(--radius-card)] shimmer" />
        ))}
      </div>
      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6">
        <div className="h-72 rounded-[var(--radius-card)] shimmer" />
        <div className="h-72 rounded-[var(--radius-card)] shimmer" />
      </div>
    </div>
  );
}
