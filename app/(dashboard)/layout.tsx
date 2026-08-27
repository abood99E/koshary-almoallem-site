import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getEffectivePermissions } from "@/lib/permissions";
import { SessionProvider } from "@/components/session-provider";
import { Sidebar } from "@/components/sidebar";
import { MobileNav } from "@/components/mobile-nav";
import { DashboardHeader } from "@/components/dashboard-header";

export default async function DashboardGroupLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");

  const permissions = Array.from(getEffectivePermissions(user));

  return (
    <SessionProvider
      user={{ id: user.id, name: user.name, username: user.username, role: user.role }}
      permissions={permissions}
    >
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <DashboardHeader />
          <main className="flex-1 px-4 py-5 pb-24 md:px-6 md:py-6 md:pb-6 print:p-0">{children}</main>
        </div>
      </div>
      <MobileNav />
    </SessionProvider>
  );
}
