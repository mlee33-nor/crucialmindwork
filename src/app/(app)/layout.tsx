import { Sidebar } from "@/components/shell";

/**
 * The signed-in shell.
 *
 * Deliberately synchronous. It previously awaited `requireUser()` and then
 * `drillStreak()` — two sequential database round trips, the second of which
 * reads four hundred drill rows — before rendering a single pixel, including
 * the sidebar. On PGlite that is most of a second, and it lands *before* the
 * page's own loading boundary can paint, so a click produced no visible
 * response at all. It reads as a broken button rather than as a slow one.
 *
 * Nothing here needs the database. The session cookie is minted in middleware,
 * pages call `requireUser()` themselves, and the streak belongs on the screens
 * that already load it. So the shell paints instantly and only the page
 * content suspends behind its skeleton.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--color-canvas)]">
      <Sidebar />
      <main className="lg:pl-[264px]">
        <div className="mx-auto max-w-6xl px-6 sm:px-10 py-10 lg:py-14">{children}</div>
      </main>
    </div>
  );
}
