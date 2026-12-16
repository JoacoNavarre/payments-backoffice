import { NextResponse, type NextRequest } from "next/server";
import { can, permissionForPath } from "@/lib/rbac";
import { SESSION_COOKIE, verifySession } from "@/lib/session-token";

/**
 * First line of defense: redirect anonymous users to /login and block routes
 * the role can't open. Pages and Server Actions check permissions again.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const user = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (!user) {
    const login = new URL("/login", request.url);
    if (pathname !== "/") login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }

  const needed = permissionForPath(pathname);
  if (needed && !can(user.role, needed)) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!login|forbidden|_next/static|_next/image|favicon.ico).*)"],
};
