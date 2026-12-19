import { connection } from "next/server";
import { requireStudentContext } from "@/lib/auth";

export const instant = false;

export default async function StudentDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const { student: studentProfile } = await requireStudentContext();

  return (
    <div className="flex-1 min-w-0 p-6 md:p-8 max-w-[1600px] mx-auto w-full">
      {!studentProfile && (
        <div className="mb-6 rounded-md bg-destructive/10 p-4 text-destructive border border-destructive/20">
          <strong>Action Required:</strong> Your student profile is incomplete.
          You will not be able to apply for jobs until you fill out your
          academic details.
        </div>
      )}
      {children}
    </div>
  );
}
