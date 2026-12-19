"use client";

import { useEffect, useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  createCompanyByAdmin,
  createPlacementDriveByAdmin,
} from "@/actions/admin.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type Company = { id: number; name: string };
type PublishedJob = { id: number; title: string; companyId: number };

export function CompanyDriveForms({
  companies,
  publishedJobs,
}: {
  companies: Company[];
  publishedJobs: PublishedJob[];
}) {
  const [compName, setCompName] = useState("");
  const [compIndustry, setCompIndustry] = useState("");
  const [compWebsite, setCompWebsite] = useState("");
  const [compDesc, setCompDesc] = useState("");
  const [savingComp, setSavingComp] = useState(false);

  const [driveCompanyId, setDriveCompanyId] = useState(
    companies[0] ? String(companies[0].id) : "",
  );
  const [driveJobId, setDriveJobId] = useState("");
  const [driveTitle, setDriveTitle] = useState("");
  const [driveDate, setDriveDate] = useState("");
  const [driveVenue, setDriveVenue] = useState("");
  const [driveMode, setDriveMode] = useState<"online" | "offline" | "hybrid">(
    "online",
  );
  const [driveDesc, setDriveDesc] = useState("");
  const [savingDrive, setSavingDrive] = useState(false);
  const [minDriveDate, setMinDriveDate] = useState("");

  useEffect(() => {
    const nowLocal = new Date();
    nowLocal.setMinutes(nowLocal.getMinutes() - nowLocal.getTimezoneOffset());
    setMinDriveDate(nowLocal.toISOString().slice(0, 16));
  }, []);

  useEffect(() => {
    if (!driveCompanyId && companies.length > 0) {
      setDriveCompanyId(String(companies[0].id));
    }
  }, [companies, driveCompanyId]);

  async function handleCreateCompany(e: React.FormEvent) {
    e.preventDefault();
    if (!compName.trim()) return;
    setSavingComp(true);
    try {
      const res = await createCompanyByAdmin({
        name: compName,
        industry: compIndustry,
        website: compWebsite,
        description: compDesc,
      });
      if (res.success) {
        toast.success("Company added!");
        setCompName("");
        setCompIndustry("");
        setCompWebsite("");
        setCompDesc("");
      } else {
        toast.error(res.error || "Failed to add company.");
      }
    } finally {
      setSavingComp(false);
    }
  }

  async function handleCreateDrive(e: React.FormEvent) {
    e.preventDefault();
    if (!driveCompanyId || !driveTitle.trim() || !driveDate) {
      toast.error("Company, drive title, and date are required.");
      return;
    }
    if (new Date(driveDate).getTime() < Date.now()) {
      toast.error("Please select a future date and time for the drive.");
      return;
    }
    setSavingDrive(true);
    try {
      const res = await createPlacementDriveByAdmin({
        companyId: Number(driveCompanyId),
        jobId: driveJobId ? Number(driveJobId) : undefined,
        title: driveTitle,
        description: driveDesc,
        driveDate,
        venue: driveVenue,
        driveMode,
      });
      if (res.success) {
        toast.success("Placement drive scheduled!");
        setDriveTitle("");
        setDriveDate("");
        setDriveVenue("");
        setDriveDesc("");
      } else {
        toast.error(res.error || "Failed to schedule drive.");
      }
    } finally {
      setSavingDrive(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Add Partner Company</CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5">
          <form onSubmit={handleCreateCompany} className="space-y-3">
            <Input
              placeholder="Company Name *"
              value={compName}
              onChange={(e) => setCompName(e.target.value)}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                placeholder="Industry (e.g. FinTech)"
                value={compIndustry}
                onChange={(e) => setCompIndustry(e.target.value)}
              />
              <Input
                placeholder="Website URL"
                value={compWebsite}
                onChange={(e) => setCompWebsite(e.target.value)}
              />
            </div>
            <Textarea
              placeholder="Company description..."
              value={compDesc}
              onChange={(e) => setCompDesc(e.target.value)}
            />
            <Button type="submit" disabled={savingComp || !compName.trim()}>
              {savingComp ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
              ) : (
                <Plus className="h-4 w-4 mr-1" />
              )}
              Add Company
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Schedule Placement Drive</CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5">
          <form onSubmit={handleCreateDrive} className="space-y-3">
            <select
              value={driveCompanyId}
              onChange={(e) => setDriveCompanyId(e.target.value)}
              className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm"
            >
              <option value="">Select Company *</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <Input
              placeholder="Drive Title (e.g. Campus Recruitment Drive 2026) *"
              value={driveTitle}
              onChange={(e) => setDriveTitle(e.target.value)}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                type="datetime-local"
                min={minDriveDate}
                value={driveDate}
                onChange={(e) => setDriveDate(e.target.value)}
              />
              <select
                value={driveMode}
                onChange={(e) =>
                  setDriveMode(
                    e.target.value as "online" | "offline" | "hybrid",
                  )
                }
                className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
              >
                <option value="online">Online</option>
                <option value="offline">Offline (On-Campus)</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                placeholder="Venue / Meeting Link"
                value={driveVenue}
                onChange={(e) => setDriveVenue(e.target.value)}
              />
              <select
                value={driveJobId}
                onChange={(e) => setDriveJobId(e.target.value)}
                className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
              >
                <option value="">Link to Job (Optional)</option>
                {publishedJobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>
            <Textarea
              placeholder="Drive instructions..."
              value={driveDesc}
              onChange={(e) => setDriveDesc(e.target.value)}
            />
            <Button type="submit" disabled={savingDrive}>
              {savingDrive ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
              ) : (
                <Plus className="h-4 w-4 mr-1" />
              )}
              Schedule Drive
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
