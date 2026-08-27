import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, type AuthUser } from "@/lib/auth";
import { can, type Permission } from "@/lib/permissions";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Lightweight CSRF defense: our own client always sends this header on
 * mutating requests. A cross-site form post cannot set custom headers, and a
 * cross-origin fetch would need a CORS preflight we never allow, so a
 * missing header means the request did not originate from our own app. */
export function assertSameOriginRequest(req: NextRequest) {
  const marker = req.headers.get("x-udb-client");
  if (marker !== "1") {
    throw new ApiError(403, "Request rejected (missing client marker).");
  }
}

export async function requireApiUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "غير مصرح / Unauthorized");
  return user;
}

export async function requireApiPermission(permission: Permission): Promise<AuthUser> {
  const user = await requireApiUser();
  if (!can(user, permission)) {
    throw new ApiError(403, "لا تملك صلاحية كافية / Insufficient permission");
  }
  return user;
}

/** Wrap a route handler with unified error handling so every API route
 * returns a consistent JSON error shape instead of leaking stack traces. */
export function withErrorHandling(
  handler: (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>
) {
  return async (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      if (err instanceof ApiError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      console.error("[api] unhandled error", err);
      return NextResponse.json(
        { error: "حدث خطأ غير متوقع في الخادم / Unexpected server error" },
        { status: 500 }
      );
    }
  };
}
