/**
 * Server boot work.
 *
 * `next dev` compiles a route the first time it is requested, so the first
 * visit to each page costs one to seven seconds while every visit after it
 * costs about two hundred milliseconds. Reading through the library means
 * paying that toll twenty-seven times. This warms the routes before anyone
 * clicks one.
 *
 * Note what this file deliberately does NOT do: import the database.
 *
 * The app has middleware, so Next compiles this module for the edge runtime as
 * well as for Node. `src/db/index.ts` reaches `postgres`, which imports `net`,
 * `tls`, `crypto` and `stream` — none of which resolve on edge — so even a
 * dynamic `await import("@/db")` behind a `NEXT_RUNTIME` guard puts them in
 * the edge graph and fails the production build with four module-not-found
 * errors that name this file and explain nothing.
 *
 * The database still gets warmed, because the first prewarmed route that
 * touches it does the work. Warming it through HTTP instead of through an
 * import costs one extra request and keeps the edge bundle clean.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NODE_ENV !== "development") return;

  void prewarm();
}

/**
 * Every request carries the same session cookie deliberately. Without one the
 * middleware mints a fresh anonymous session per request and `requireUser`
 * writes a row for each, so warming sixteen routes would leave sixteen junk
 * users in the development database on every restart. Sharing one cookie
 * leaves exactly one, and it belongs to nobody.
 *
 * Failures are ignored throughout — this is an optimisation, and an
 * optimisation that can stop the server booting is not one.
 */
async function prewarm() {
  const port = process.env.PORT ?? "3000";
  const origin = `http://127.0.0.1:${port}`;

  const routes = [
    // Dashboard first: it is the heaviest route and the one that brings PGlite
    // up, which is several seconds of WASM boot nobody should pay for by
    // clicking a link.
    "/dashboard",
    "/",
    "/library",
    "/drills",
    "/journal",
    "/progress",
    "/prep",
    "/workshops",
    "/settings",
    "/simulator",
    "/onboarding",
    "/library/glossary",
    // One of each dynamic segment: compiling the segment compiles it for every
    // slug that shares it, so a single essay covers all twenty-seven.
    "/library/read/the-dichotomy-of-control",
    "/library/whats-mine",
    "/drills/task-sorter",
    "/workshops/meeting-the-family",
  ];

  let cookie: string;
  try {
    const { SESSION_COOKIE, sign } = await import("@/lib/session-cookie");
    cookie = `${SESSION_COOKIE}=${await sign(crypto.randomUUID())}`;
  } catch {
    return;
  }

  // Sequential on purpose. The dev compiler is single-threaded, so firing
  // sixteen requests at once makes every one of them slower and competes with
  // whatever the developer is actually doing in the browser.
  for (const route of routes) {
    try {
      await fetch(`${origin}${route}`, { headers: { cookie, "x-prewarm": "1" } });
    } catch {
      // Server not listening yet, or the route moved. Neither is worth a log
      // line on every boot.
    }
  }
}
