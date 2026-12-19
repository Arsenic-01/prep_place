import { connection } from "next/server";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  getStudentByUserId,
  getUserProfileRecord,
  getUserRoles,
  pickPrimaryRole,
  requireAuthUser,
} from "@/lib/auth";

export const instant = false;

export default async function GlobalDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();

  const user = await requireAuthUser();

  const [roles, profile, studentData] = await Promise.all([
    getUserRoles(user.id),
    getUserProfileRecord(user.id),
    getStudentByUserId(user.id),
  ]);

  const primaryRole =
    pickPrimaryRole(roles.map((r) => r.roleName)) || "none";

  const userInfo = {
    email: user.email!,
    name: studentData?.name || profile?.displayName || "User",
    role: primaryRole,
    prn: studentData?.id ? `STU-${studentData.id}` : null,
    joinedAt: profile?.createdAt || new Date(),
  };

  return (
    <SidebarProvider>
      <AppSidebar user={userInfo} />
      <div className="flex-1 flex flex-col bg-background min-h-screen min-w-0 overflow-x-hidden">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-background/85 backdrop-blur-xl px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <SidebarTrigger className="rounded-lg" />
            <Separator orientation="vertical" className="h-5" />
            <Badge
              variant="secondary"
              className="capitalize text-[11px] font-medium px-2.5 py-0.5 rounded-full"
            >
              {primaryRole.replaceAll("_", " ")} Portal
            </Badge>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline text-xs text-muted-foreground truncate max-w-[200px]">
              {userInfo.email}
            </span>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 flex flex-col w-full min-w-0">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
