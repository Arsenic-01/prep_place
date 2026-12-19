import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { eq } from "drizzle-orm";

import { createClient } from "@/utils/supabase/server";
import { userRole } from "@/utils/drizzle/schema";
import { db } from "@/db";
import { pickPrimaryRole } from "@/lib/auth";

export const instant = false;

export default async function DashboardRoutingController() {
  await connection();

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return redirect("/login");
  }

  const roles = await db
    .select()
    .from(userRole)
    .where(eq(userRole.userId, user.id));

  if (!roles || roles.length === 0) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-background text-foreground">
        <h2 className="text-2xl font-semibold">Account Pending</h2>
        <p className="mt-2 text-muted-foreground">
          No role has been assigned to your account yet. Please contact
          administration.
        </p>
      </div>
    );
  }

  const primaryRole =
    pickPrimaryRole(roles.map((r) => r.roleName)) ?? roles[0].roleName;

  switch (primaryRole) {
    case "super_admin":
      return redirect("/dashboard/superadmin");
    case "student":
      return redirect("/dashboard/student");
    case "placement_admin":
      return redirect("/dashboard/admin");
    case "recruiter":
      return redirect("/dashboard/recruiter");
    default:
      return (
        <div className="flex h-screen flex-col items-center justify-center bg-background text-foreground">
          <h2 className="text-2xl font-semibold">Unauthorized access</h2>
          <p className="mt-2 text-muted-foreground">
            Your role "{primaryRole}" is not recognized by the system.
          </p>
        </div>
      );
  }
}
