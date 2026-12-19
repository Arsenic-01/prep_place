import { connection } from "next/server";
import { requireRole } from "@/lib/auth";

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  await requireRole(["placement_admin", "super_admin"]);

  return (
    <div className="flex-1 min-w-0 p-6 md:p-8 max-w-[1600px] mx-auto w-full">
      {children}
    </div>
  );
}
