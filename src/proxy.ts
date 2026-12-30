import { NextResponse, type NextRequest } from "next/server";
/** First gate only: sends visitors without a session cookie to the login page. Every page and action checks the real session again. */
export function proxy(req: NextRequest) {
  if (req.nextUrl.pathname === "/admin/login") return NextResponse.next();
  if (req.cookies.has("__Host-admin") || req.cookies.has("admin_session")) return NextResponse.next();
  return NextResponse.redirect(new URL("/admin/login", req.url));
}
export const config = { matcher: ["/admin", "/admin/:path*"] };
