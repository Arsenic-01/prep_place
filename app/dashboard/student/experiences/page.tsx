import { connection } from "next/server";
import Link from "next/link";
import { Building2, MessageSquareText } from "lucide-react";

import { getInterviewExperiences } from "@/actions/experience.actions";
import { ExperienceForm } from "@/components/student/experience-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { PageHeader } from "@/components/layout/page-header";

export const instant = false;

export default async function StudentExperiencesPage({
  searchParams,
}: {
  searchParams: Promise<{ companyId?: string }>;
}) {
  await connection();
  const { companyId } = await searchParams;
  const parsedCompanyId = companyId ? Number(companyId) : undefined;
  const { companies, experiences, migrationRequired } =
    await getInterviewExperiences(
      parsedCompanyId && Number.isFinite(parsedCompanyId)
        ? parsedCompanyId
        : undefined,
    );

  return (
    <div className="max-w-5xl mx-auto w-full flex flex-col gap-7 pb-12">
      <PageHeader
        eyebrow="Peer Knowledge Base"
        title="Interview Question Bank"
        description="Real OA, Technical, and HR questions submitted by students, organized by company and round type."
      />

      {migrationRequired && (
        <Alert variant="warning">
          <AlertTitle>Database migration required</AlertTitle>
          <AlertDescription>
            Run <code>drizzle/002_superadmin_and_enhancements.sql</code> in your
            Supabase SQL Editor to enable the Interview Question Bank.
          </AlertDescription>
        </Alert>
      )}

      <ExperienceForm companies={companies} />

      {/* Company Filter Pills */}
      {companies.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/student/experiences">
            <Button
              size="sm"
              variant={!parsedCompanyId ? "default" : "outline"}
            >
              All Companies
            </Button>
          </Link>
          {companies.map((c) => (
            <Link
              key={c.id}
              href={`/dashboard/student/experiences?companyId=${c.id}`}
            >
              <Button
                size="sm"
                variant={parsedCompanyId === c.id ? "default" : "outline"}
              >
                {c.name}
              </Button>
            </Link>
          ))}
        </div>
      )}

      {experiences.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-muted/20 p-12 text-center text-sm text-muted-foreground">
          <MessageSquareText className="size-8 mx-auto mb-2 opacity-35" />
          No interview experiences posted yet. Be the first to share!
        </div>
      ) : (
        <div className="space-y-4">
          {experiences.map((exp) => (
            <Card key={exp.id} className="surface-elevated rounded-2xl">
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{exp.roleTitle}</CardTitle>
                    <CardDescription className="flex items-center gap-1.5 text-xs mt-0.5">
                      <Building2 className="size-3.5" />
                      {exp.companyName} · Shared by {exp.authorName} ·{" "}
                      {new Date(exp.createdAt).toLocaleDateString()}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline" className="capitalize text-[10px]">
                      {exp.roundType.replaceAll("_", " ")}
                    </Badge>
                    <Badge
                      variant={
                        exp.difficulty === "hard"
                          ? "destructive"
                          : exp.difficulty === "easy"
                            ? "secondary"
                            : "outline"
                      }
                      className="capitalize text-[10px]"
                    >
                      {exp.difficulty}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <Separator />
              <CardContent className="pt-4 space-y-3">
                <pre className="text-sm whitespace-pre-wrap font-sans leading-relaxed">
                  {exp.questions}
                </pre>
                {exp.tips && (
                  <p className="text-xs text-muted-foreground border-l-2 border-primary/40 pl-3">
                    <strong className="text-foreground">Tip:</strong> {exp.tips}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
