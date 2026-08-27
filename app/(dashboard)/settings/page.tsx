import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { SettingsView } from "@/components/settings/settings-view";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!can(user, "SETTINGS_MANAGE") && !can(user, "USERS_MANAGE") && !can(user, "AUDIT_LOG_VIEW")) {
    redirect("/dashboard");
  }
  return <SettingsView />;
}
