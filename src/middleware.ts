import { NextResponse, type NextRequest } from "next/server";

import { COOKIE_OPTIONS, SESSION_COOKIE, sign, verify } from "@/lib/session-cookie";

/**
 * Issue the anonymous session before the request reaches any page.
 *
 * §5.1 requires a visitor to reach a live simulation without being asked for
 * an account, which means everyone needs a session on their first request.
 * That has to happen here: Next.js only permits cookie writes from middleware,
 * server actions and route handlers — a server component that calls
 * `cookies().set()` throws, and the whole app 500s on first visit.
 *
 * Only the cookie is minted here. The database row is created lazily by
 * `requireUser()`, because middleware runs on the edge runtime and cannot
 * reach Postgres or PGlite.
 */
export async function middleware(request: NextRequest) {
  const existing = request.cookies.get(SESSION_COOKIE)?.value;
  if (await verify(existing)) return NextResponse.next();

  const userId = crypto.randomUUID();
  const value = await sign(userId);

  // Set on the request too, so the server component rendering *this* response
  // sees the new session rather than rendering signed-out and only picking it
  // up on the next navigation.
  const headers = new Headers(request.headers);
  const response = NextResponse.next({ request: { headers } });
  request.cookies.set(SESSION_COOKIE, value);

  response.cookies.set(SESSION_COOKIE, value, {
    ...COOKIE_OPTIONS,
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}

export const config = {
  matcher: [
    /*
     * Everything except static assets and the voice token route. Skipping
     * static files matters: a session cookie on every image request is pure
     * overhead, and the matcher is the cheapest place to avoid it.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2?)$).*)",
  ],
};
