import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

// NOTE: middleware runs on the Edge runtime, where the Prisma client cannot
// safely open a Postgres connection. This is therefore only a fast,
// *optimistic* gate — it just checks the session JWT's signature/expiry to
// bounce obviously-unauthenticated requests straight to /login. The
// authoritative check (session not revoked, user still active, permission
// checks) always happens server-side in Node.js via `getCurrentUser()` /
// `requireApiUser()` inside the actual page or API route before anything
// sensitive is read or written.

const PUBLIC_PATHS = [
  "/login",
  "/api/auth/login",
  "/api/auth/me",
  "/manifest.webmanifest",
  "/sw.js",
  "/offline.html",
  "/favicon.ico",
];

function isPublic(pathname: string) {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  if (pathname.startsWith("/icons/")) return true;
  if (pathname.startsWith("/api/icon/")) return true;
  if (pathname.startsWith("/_next/")) return true;
  return false;
}

async function hasValidLookingSession(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get("udb_session")?.value;
  if (!token) return false;
  const secret = process.env.AUTH_SECRET;
  if (!secret) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(secret));
    return true;
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/login") {
    if (await hasValidLookingSession(req)) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  }

  if (isPublic(pathname)) return NextResponse.next();

  const authenticated = await hasValidLookingSession(req);
  if (!authenticated) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/login", req.url);
    if (pathname !== "/") loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match everything except static files (_next/static, _next/image) and
     * well-known static assets. Handled explicitly for /icons and /_next in
     * isPublic() as well for clarity.
     */
    "/((?!_next/static|_next/image).*)",
  ],
};
