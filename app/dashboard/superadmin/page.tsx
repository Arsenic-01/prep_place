import { connection } from "next/server";
import Link from "next/link";
import {
  Users,
  Briefcase,
  Building2,
  Database,
  Award,
  FileText,
  Calendar,
  MessageSquareText,
} from "lucide-react";

import { getSuperAdminOverview } from "@/actions/superadmin.actions";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/layout/stat-card";
import { cn } from "cn";

export const instant = false;

export default async function SuperAdminOverviewPage() {
  await connection();
  const data = await getSuperAdminOverview();

  return (
    <div className="flex flex-col gap-7 pb-12">
      <PageHeader
        eyebrow="System Superuser"
        title="Super Admin Console"
        description="Full CRUD access across all user accounts, role assignments, student records, companies, job listings, drives, and master data."
        actions={
          <>
            <Link
              href="/dashboard/superadmin/users"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Manage Users
            </Link>
            <Link
              href="/dashboard/superadmin/jobs"
              className={cn(buttonVariants({ size: "sm" }))}
            >
              Manage Jobs
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="User Profiles" value={data.totalUsers} icon={Users} tone="primary" />
        <StatCard title="Students" value={data.totalStudents} icon={Users} tone="sky" />
        <StatCard title="Companies" value={data.totalCompanies} icon={Building2} tone="violet" />
        <StatCard
          title="Job Listings"
          value={data.totalJobs}
          hint={`${data.publishedJobs} published`}
          icon={Briefcase}
          tone="emerald"
        />
        <StatCard title="Applications" value={data.totalApplications} icon={FileText} tone="primary" />
        <StatCard
          title="Offers"
          value={data.totalOffers}
          hint={`${data.acceptedOffers} accepted`}
          icon={Award}
          tone="emerald"
        />
        <StatCard title="Drives" value={data.totalDrives} icon={Calendar} tone="amber" />
        <StatCard
          title="Question Bank"
          value={data.totalExperiences}
          icon={MessageSquareText}
          tone="sky"
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card className="surface-elevated rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base">Role Distribution</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["super_admin", data.roleCounts.super_admin],
              ["placement_admin", data.roleCounts.placement_admin],
              ["recruiter", data.roleCounts.recruiter],
              ["student", data.roleCounts.student],
            ].map(([role, count]) => (
              <div
                key={String(role)}
                className="rounded-xl border bg-muted/25 p-3 flex items-center justify-between"
              >
                <Badge variant="outline" className="font-mono text-[10px]">
                  {role}
                </Badge>
                <span className="font-bold tabular-nums">{count}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="surface-elevated rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Database className="size-4 text-primary" />
              Master Tables &amp; Quick Links
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl border bg-muted/25 p-3">
              <span>Branches / Skills</span>
              <span className="font-mono font-semibold">
                {data.totalBranches} / {data.totalSkills}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/dashboard/superadmin/users"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                Users &amp; Roles CRUD
              </Link>
              <Link
                href="/dashboard/superadmin/jobs"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                Jobs &amp; Companies CRUD
              </Link>
              <Link
                href="/dashboard/superadmin/data"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                Branches, Skills &amp; Drives
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
