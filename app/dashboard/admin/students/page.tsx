import { connection } from "next/server";
import { getAdminStudentsWithApplications } from "@/actions/admin.actions";
import { ExportCsvButton } from "@/components/recruiter/export-csv-button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";

export const instant = false;

export default async function AdminStudentsPage() {
  await connection();
  const students = await getAdminStudentsWithApplications();

  return (
    <div className="max-w-6xl mx-auto w-full flex flex-col gap-7 pb-12">
      <PageHeader
        eyebrow="TPO Student Roster"
        title="Students & Applications"
        description="Complete visibility into every registered student’s academics and which company drives they have applied to."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="rounded-full px-3 py-1">
              {students.length} Students
            </Badge>
            <ExportCsvButton
              filename="student-roster.csv"
              label="Export CSV"
              rows={students.map((s) => ({
                Name: s.name,
                Email: s.email,
                Branch: s.branchName,
                Batch: s.graduationYear,
                CGPA: s.cgpa ?? "",
                TenthPct: s.tenthPct ?? "",
                TwelfthPct: s.twelfthPct ?? "",
                Backlogs: s.backlogs,
                Applications: s.applications
                  .map((a) => `${a.companyName} - ${a.jobTitle} [${a.status}]`)
                  .join("; "),
              }))}
            />
          </div>
        }
      />

      {students.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-muted/20 p-12 text-center text-sm text-muted-foreground">
          No students registered yet.
        </div>
      ) : (
        <Card className="surface-elevated rounded-2xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Branch / Batch</TableHead>
                <TableHead>Academics</TableHead>
                <TableHead>Applied Jobs &amp; Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <p className="font-semibold text-sm">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.email}</p>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm font-medium">{s.branchName}</p>
                    <p className="text-xs text-muted-foreground">
                      Batch {s.graduationYear}
                    </p>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      <Badge variant="outline">
                        CGPA {s.cgpa ?? "N/A"}
                      </Badge>
                      <Badge variant="outline">
                        10th {s.tenthPct ? `${s.tenthPct}%` : "N/A"}
                      </Badge>
                      <Badge variant="outline">
                        12th {s.twelfthPct ? `${s.twelfthPct}%` : "N/A"}
                      </Badge>
                      <Badge
                        variant={s.backlogs > 0 ? "destructive" : "secondary"}
                      >
                        {s.backlogs} Backlogs
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    {s.applications.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {s.applications.map((a) => (
                          <div
                            key={a.id}
                            className="rounded-full border bg-muted/40 pl-2.5 pr-1 py-0.5 text-[11px] flex items-center gap-1.5"
                          >
                            <span className="font-semibold">{a.companyName}</span>
                            <span className="text-muted-foreground hidden sm:inline">
                              {a.jobTitle}
                            </span>
                            <Badge
                              variant={
                                a.status === "rejected" || a.status === "withdrawn"
                                  ? "destructive"
                                  : a.status === "hired" || a.status === "offered"
                                    ? "default"
                                    : "secondary"
                              }
                              className="capitalize text-[10px] h-4 px-1.5"
                            >
                              {a.status.replaceAll("_", " ")}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        No applications yet
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
