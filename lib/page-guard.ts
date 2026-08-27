import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser, type AuthUser } from "@/lib/auth";
import { can, type Permission } from "@/lib/permissions";

/** Server-Component guard: enforces auth + permission on a page, independent
 * of the middleware's optimistic check and of the sidebar simply hiding a
 * link. Call at the top of any protected page. */
export async function requirePagePermission(permission?: Permission): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (permission && !can(user, permission)) redirect("/dashboard");
  return user;
}
