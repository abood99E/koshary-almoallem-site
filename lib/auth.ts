import "server-only";
import { cookies, headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import type { Role } from "@prisma/client";

const SESSION_COOKIE = "udb_session";
const SESSION_LIFETIME_SECONDS = 60 * 60 * 12; // 12 hours
const BCRYPT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MINUTES = 15;

function getSecretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "AUTH_SECRET is missing or too short. Set a long random value in your environment variables."
    );
  }
  return new TextEncoder().encode(secret);
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/** Basic password strength check enforced on creation/change. */
export function isPasswordStrongEnough(plain: string): boolean {
  if (plain.length < 8) return false;
  const hasLetter = /[a-zA-Z؀-ۿ]/.test(plain);
  const hasDigit = /\d/.test(plain);
  return hasLetter && hasDigit;
}

export interface AuthUser {
  id: string;
  name: string;
  username: string;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  permissionOverrides: unknown;
}

async function getRequestMeta() {
  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    undefined;
  const userAgent = h.get("user-agent") || undefined;
  return { ip, userAgent };
}

/** Create a DB-backed session and set the httpOnly cookie for the response. */
export async function createSession(userId: string) {
  const { ip, userAgent } = await getRequestMeta();
  const secret = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_LIFETIME_SECONDS * 1000);

  const session = await prisma.session.create({
    data: {
      userId,
      tokenHash: sha256(secret),
      ip,
      userAgent,
      expiresAt,
    },
  });

  const token = await new SignJWT({ sid: session.id, sec: secret })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(getSecretKey());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_LIFETIME_SECONDS,
  });

  return session;
}

export async function destroyCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  cookieStore.delete(SESSION_COOKIE);
  if (!token) return;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const sid = payload.sid as string | undefined;
    if (sid) {
      await prisma.session.update({
        where: { id: sid },
        data: { revokedAt: new Date() },
      }).catch(() => undefined);
    }
  } catch {
    // token already invalid — nothing to revoke
  }
}

/** Revoke every active session for a user (used on password change / deactivation). */
export async function revokeAllSessionsForUser(userId: string) {
  await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/** Resolve the currently authenticated user from the request cookie, if any. */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  let payload;
  try {
    ({ payload } = await jwtVerify(token, getSecretKey()));
  } catch {
    return null;
  }

  const sid = payload.sid as string | undefined;
  const sec = payload.sec as string | undefined;
  if (!sid || !sec) return null;

  const session = await prisma.session.findUnique({
    where: { id: sid },
    include: { user: true },
  });

  if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
  if (session.tokenHash !== sha256(sec)) return null;
  if (!session.user.isActive) return null;

  const user = session.user;
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
    permissionOverrides: user.permissionOverrides,
  };
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    const err = new Error("UNAUTHORIZED");
    err.name = "UNAUTHORIZED";
    throw err;
  }
  return user;
}

// ---------------------------------------------------------------------------
// Brute-force protection
// ---------------------------------------------------------------------------

export async function isLockedOut(username: string): Promise<boolean> {
  const since = new Date(Date.now() - LOCKOUT_WINDOW_MINUTES * 60 * 1000);
  const recentFailures = await prisma.loginAttempt.count({
    where: { username: username.toLowerCase(), success: false, createdAt: { gte: since } },
  });
  return recentFailures >= MAX_FAILED_ATTEMPTS;
}

export async function recordLoginAttempt(
  username: string,
  success: boolean,
  userId?: string
) {
  const { ip } = await getRequestMeta();
  await prisma.loginAttempt.create({
    data: { username: username.toLowerCase(), success, ip, userId },
  });
}

export { SESSION_COOKIE, LOCKOUT_WINDOW_MINUTES, MAX_FAILED_ATTEMPTS };
