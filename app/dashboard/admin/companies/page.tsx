import { connection } from "next/server";
import { Building2, MapPin } from "lucide-react";
import { getAdminCompaniesAndDrives } from "@/actions/admin.actions";
import { CompanyDriveForms } from "@/components/admin/company-drive-forms";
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

export default async function AdminCompaniesPage() {
  await connection();
  const { companies, drives, publishedJobs } =
    await getAdminCompaniesAndDrives();

  return (
    <div className="max-w-6xl mx-auto w-full flex flex-col gap-7 pb-12">
      <PageHeader
        eyebrow="Partner Management"
        title="Companies & Placement Drives"
        description="Onboard recruiting companies and schedule upcoming campus drives for students."
      />

      <CompanyDriveForms companies={companies} publishedJobs={publishedJobs} />

      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">
          Partner Companies ({companies.length})
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {companies.map((c) => (
            <Card
              key={c.id}
              className="surface-elevated rounded-2xl p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                  <Building2 className="size-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm truncate">{c.name}</h3>
                  <p className="text-xs text-muted-foreground truncate">
                    {c.industry || "Technology Partner"}
                  </p>
                </div>
              </div>
              <Badge variant={c.isActive ? "secondary" : "outline"} className="shrink-0">
                {c.isActive ? "Active" : "Inactive"}
              </Badge>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">
          Scheduled Drives ({drives.length})
        </h2>
        {drives.length > 0 ? (
          <Card className="surface-elevated rounded-2xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Drive</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Date &amp; Time</TableHead>
                  <TableHead>Mode / Venue</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drives.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-semibold text-sm">
                      {d.title}
                    </TableCell>
                    <TableCell className="text-sm">{d.companyName}</TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(d.driveDate).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-xs">
                        <Badge variant="outline" className="capitalize">
                          {d.driveMode}
                        </Badge>
                        {d.venue && (
                          <span className="text-muted-foreground flex items-center gap-1">
                            <MapPin className="size-3" /> {d.venue}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="capitalize">
                        {d.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        ) : (
          <div className="rounded-2xl border border-dashed bg-muted/20 p-10 text-center text-sm text-muted-foreground">
            No placement drives scheduled yet.
          </div>
        )}
      </section>
    </div>
  );
}
