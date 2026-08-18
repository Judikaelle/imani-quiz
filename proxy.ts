import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";

// Next.js 16 renamed middleware.ts to proxy.ts (see node_modules/next/dist/docs
// .../file-conventions/proxy.md) — same mechanism, new name/export. Defaults
// to the Node.js runtime already (setting `runtime` here would throw), which
// is what lets verifySessionToken use node:crypto directly.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);

  if (pathname === "/login") {
    // Already signed in — no reason to show the login form again.
    if (session) return NextResponse.redirect(new URL("/", request.url));
    return NextResponse.next();
  }

  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Everything except static assets and Next's own internals — auth
    // gating on those would just break CSS/JS/image loading for no reason.
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
