"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  getSuperAdminJobsCompaniesData,
  superDeleteCompanyAction,
  superDeleteJobAction,
  superUpsertCompanyAction,
  superUpsertJobAction,
} from "@/actions/superadmin.actions";
import { queryKeys } from "@/lib/query-keys";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Company = {
  id: number;
  name: string;
  industry: string | null;
  website: string | null;
  isActive: boolean;
};

type Job = {
  id: number;
  companyId: number;
  companyName: string;
  title: string;
  description: string | null;
  ctc: string | null;
  deadline: Date;
  status: string;
  applicantCount: number;
};

export function JobsCompaniesCrudClient({
  jobs: initialJobs,
  companies: initialCompanies,
}: {
  jobs: Job[];
  companies: Company[];
}) {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: queryKeys.superAdmin.jobsCompanies(),
    queryFn: () => getSuperAdminJobsCompaniesData(),
    initialData: {
      jobs: initialJobs,
      companies: initialCompanies as Awaited<ReturnType<typeof getSuperAdminJobsCompaniesData>>["companies"],
    },
  });
  const jobs = data.jobs;
  const companies = data.companies;

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.superAdmin.all });

  // Job form
  const [editJobId, setEditJobId] = useState<number | undefined>();
  const [jCompanyId, setJCompanyId] = useState(
    companies[0] ? String(companies[0].id) : "",
  );
  const [jTitle, setJTitle] = useState("");
  const [jCtc, setJCtc] = useState("");
  const [jDeadline, setJDeadline] = useState("");
  const [jStatus, setJStatus] = useState("published");
  const [jDesc, setJDesc] = useState("");
  const [savingJob, setSavingJob] = useState(false);

  // Company form
  const [editCompId, setEditCompId] = useState<number | undefined>();
  const [cName, setCName] = useState("");
  const [cIndustry, setCIndustry] = useState("");
  const [cWebsite, setCWebsite] = useState("");
  const [cActive, setCActive] = useState(true);
  const [savingComp, setSavingComp] = useState(false);

  function startEditJob(j: Job) {
    setEditJobId(j.id);
    setJCompanyId(String(j.companyId));
    setJTitle(j.title);
    setJCtc(j.ctc ?? "");
    const d = new Date(j.deadline);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    setJDeadline(d.toISOString().slice(0, 16));
    setJStatus(j.status);
    setJDesc(j.description ?? "");
  }

  function resetJobForm() {
    setEditJobId(undefined);
    setJTitle("");
    setJCtc("");
    setJDeadline("");
    setJStatus("published");
    setJDesc("");
  }

  async function handleSaveJob(e: React.FormEvent) {
    e.preventDefault();
    if (!jCompanyId || !jTitle.trim() || !jDeadline) {
      toast.error("Company, title, and deadline are required.");
      return;
    }
    setSavingJob(true);
    try {
      const res = await superUpsertJobAction({
        id: editJobId,
        companyId: Number(jCompanyId),
        title: jTitle,
        description: jDesc,
        ctc: jCtc,
        deadline: jDeadline,
        status: jStatus,
      });
      if (res.success) {
        toast.success(editJobId ? "Job updated." : "Job created.");
        resetJobForm();
        await invalidate();
      } else toast.error(res.error);
    } finally {
      setSavingJob(false);
    }
  }

  function startEditCompany(c: Company) {
    setEditCompId(c.id);
    setCName(c.name);
    setCIndustry(c.industry ?? "");
    setCWebsite(c.website ?? "");
    setCActive(c.isActive);
  }

  function resetCompanyForm() {
    setEditCompId(undefined);
    setCName("");
    setCIndustry("");
    setCWebsite("");
    setCActive(true);
  }

  async function handleSaveCompany(e: React.FormEvent) {
    e.preventDefault();
    if (!cName.trim()) {
      toast.error("Company name is required.");
      return;
    }
    setSavingComp(true);
    try {
      const res = await superUpsertCompanyAction({
        id: editCompId,
        name: cName,
        industry: cIndustry,
        website: cWebsite,
        isActive: cActive,
      });
      if (res.success) {
        toast.success(editCompId ? "Company updated." : "Company created.");
        resetCompanyForm();
        await invalidate();
      } else toast.error(res.error);
    } finally {
      setSavingComp(false);
    }
  }

  return (
    <Tabs defaultValue="jobs" className="w-full">
      <TabsList>
        <TabsTrigger value="jobs">Job Listings ({jobs.length})</TabsTrigger>
        <TabsTrigger value="companies">Companies ({companies.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="jobs" className="space-y-6">
        <Card className="surface-elevated rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base">
              {editJobId ? `Edit Job #${editJobId}` : "Create Job Listing"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveJob} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <select
                  value={jCompanyId}
                  onChange={(e) => setJCompanyId(e.target.value)}
                  className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <Input
                  placeholder="Job Title *"
                  value={jTitle}
                  onChange={(e) => setJTitle(e.target.value)}
                />
                <Input
                  type="number"
                  min="0"
                  placeholder="CTC (INR)"
                  value={jCtc}
                  onChange={(e) => setJCtc(e.target.value)}
                />
                <select
                  value={jStatus}
                  onChange={(e) => setJStatus(e.target.value)}
                  className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
                >
                  <option value="draft">draft</option>
                  <option value="pending_approval">pending_approval</option>
                  <option value="published">published</option>
                  <option value="rejected">rejected</option>
                  <option value="closed">closed</option>
                  <option value="archived">archived</option>
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  type="datetime-local"
                  value={jDeadline}
                  onChange={(e) => setJDeadline(e.target.value)}
                />
                <Textarea
                  placeholder="Job description..."
                  value={jDesc}
                  onChange={(e) => setJDesc(e.target.value)}
                  className="min-h-8"
                />
              </div>
              <div className="flex justify-end gap-2">
                {editJobId && (
                  <Button type="button" variant="outline" onClick={resetJobForm}>
                    Cancel
                  </Button>
                )}
                <Button type="submit" disabled={savingJob}>
                  {savingJob ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : editJobId ? (
                    "Update Job"
                  ) : (
                    "Create Job"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="surface-elevated rounded-2xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Job</TableHead>
                <TableHead>CTC</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Applicants</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((j) => (
                <TableRow key={j.id}>
                  <TableCell>
                    <p className="font-semibold text-sm">{j.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {j.companyName} · Due{" "}
                      {new Date(j.deadline).toLocaleDateString()}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs font-mono">
                    {j.ctc ? `₹${Number(j.ctc).toLocaleString()}` : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        j.status === "published"
                          ? "default"
                          : j.status === "rejected"
                            ? "destructive"
                            : "secondary"
                      }
                      className="text-[10px]"
                    >
                      {j.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">{j.applicantCount}</TableCell>
                  <TableCell>
                    <div className="flex gap-1.5">
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => startEditJob(j)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="icon-xs"
                        variant="destructive"
                        onClick={async () => {
                          if (!confirm(`Delete job "${j.title}"?`)) return;
                          const r = await superDeleteJobAction(j.id);
                          if (r.success) {
                            toast.success("Job deleted.");
                            await invalidate();
                          } else toast.error(r.error);
                        }}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </TabsContent>

      <TabsContent value="companies" className="space-y-6">
        <Card className="surface-elevated rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base">
              {editCompId ? `Edit Company #${editCompId}` : "Create Company"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSaveCompany}
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-center"
            >
              <Input
                placeholder="Company Name *"
                value={cName}
                onChange={(e) => setCName(e.target.value)}
              />
              <Input
                placeholder="Industry"
                value={cIndustry}
                onChange={(e) => setCIndustry(e.target.value)}
              />
              <Input
                placeholder="Website URL"
                value={cWebsite}
                onChange={(e) => setCWebsite(e.target.value)}
              />
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={cActive}
                  onChange={(e) => setCActive(e.target.checked)}
                />
                Active
              </label>
              <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2">
                {editCompId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetCompanyForm}
                  >
                    Cancel
                  </Button>
                )}
                <Button type="submit" disabled={savingComp}>
                  {savingComp ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : editCompId ? (
                    "Update Company"
                  ) : (
                    "Create Company"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="surface-elevated rounded-2xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead>Industry</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {companies.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <p className="font-semibold text-sm">{c.name}</p>
                    {c.website && (
                      <p className="text-xs text-muted-foreground">
                        {c.website}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">{c.industry ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={c.isActive ? "secondary" : "outline"}>
                      {c.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1.5">
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => startEditCompany(c)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="icon-xs"
                        variant="destructive"
                        onClick={async () => {
                          if (!confirm(`Delete company "${c.name}" and its jobs?`))
                            return;
                          const r = await superDeleteCompanyAction(c.id);
                          if (r.success) {
                            toast.success("Company deleted.");
                            await invalidate();
                          } else toast.error(r.error);
                        }}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
