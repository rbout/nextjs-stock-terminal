import { NextResponse, type NextRequest } from "next/server";

import { loginPath, PATHNAME_HEADER } from "@/lib/redirect";

const PUBLIC_PATHS = ["/login", "/disclaimer"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Pages check the session itself (requireUserId). Don't redirect away from /login here: a dead cookie would loop.
  const hasSessionCookie = Boolean(request.cookies.get("session")?.value);
  const isPublicPath = PUBLIC_PATHS.some((path) => pathname.startsWith(path));

  if (!hasSessionCookie && !isPublicPath) {
    return NextResponse.redirect(new URL(loginPath(pathname), request.url));
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(PATHNAME_HEADER, pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
