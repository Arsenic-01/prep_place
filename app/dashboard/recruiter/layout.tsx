import { connection } from "next/server";
import { requireRecruiterContext } from "@/lib/auth";

export const instant = false;

export default async function RecruiterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const { membership } = await requireRecruiterContext();

  return (
    <div className="flex-1 min-w-0 p-6 md:p-8 max-w-[1600px] mx-auto w-full">
      {!membership && (
        <div className="mb-6 rounded-md bg-destructive/10 p-4 text-destructive border border-destructive/20">
          <strong>Action Required:</strong> Your recruiter account is not linked
          to a company yet. Please ask the College TPO / Placement Admin to
          assign you to your company.
        </div>
      )}
      {children}
    </div>
  );
}
