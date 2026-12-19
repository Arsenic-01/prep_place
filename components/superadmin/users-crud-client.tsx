"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, X, Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  assignRecruiterCompanyBySuperAdmin,
  assignRoleBySuperAdmin,
  deleteStudentBySuperAdmin,
  deleteUserProfileBySuperAdmin,
  getSuperAdminUsersData,
  removeRecruiterCompanyBySuperAdmin,
  removeRoleBySuperAdmin,
  updateUserProfileBySuperAdmin,
  upsertStudentBySuperAdmin,
} from "@/actions/superadmin.actions";
import { queryKeys } from "@/lib/query-keys";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

type UserItem = {
  id: string;
  displayName: string | null;
  phone: string | null;
  roles: string[];
  companies: { companyId: number; companyName: string }[];
};

type StudentItem = {
  id: number;
  name: string;
  email: string;
  branchId: number;
  graduationYear: number;
  cgpa: string | null;
  tenthPct: string | null;
  twelfthPct: string | null;
  backlogs: number;
  userId: string | null;
};

type Branch = { id: number; name: string };
type Company = { id: number; name: string };

export function UsersCrudClient({
  users: initialUsers,
  students: initialStudents,
  branches: initialBranches,
  companies: initialCompanies,
}: {
  users: UserItem[];
  students: StudentItem[];
  branches: Branch[];
  companies: Company[];
}) {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: queryKeys.superAdmin.users(),
    queryFn: () => getSuperAdminUsersData(),
    initialData: {
      users: initialUsers as Awaited<ReturnType<typeof getSuperAdminUsersData>>["users"],
      students: initialStudents as Awaited<ReturnType<typeof getSuperAdminUsersData>>["students"],
      branches: initialBranches,
      companies: initialCompanies as Awaited<ReturnType<typeof getSuperAdminUsersData>>["companies"],
    },
  });
  const users = data.users;
  const students = data.students;
  const branches = data.branches;
  const companies = data.companies;

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.superAdmin.all });

  const [busyId, setBusyId] = useState<string | null>(null);
  const [roleChoice, setRoleChoice] = useState<Record<string, string>>({});
  const [compChoice, setCompChoice] = useState<Record<string, string>>({});
  const [nameEdits, setNameEdits] = useState<Record<string, string>>({});

  // Student create/edit state
  const [editId, setEditId] = useState<number | undefined>();
  const [sName, setSName] = useState("");
  const [sEmail, setSEmail] = useState("");
  const [sBranch, setSBranch] = useState(branches[0] ? String(branches[0].id) : "");
  const [sYear, setSYear] = useState("2026");
  const [sCgpa, setSCgpa] = useState("");
  const [sTenth, setSTenth] = useState("");
  const [sTwelfth, setSTwelfth] = useState("");
  const [sBacklogs, setSBacklogs] = useState("0");
  const [sUserId, setSUserId] = useState("");
  const [savingStudent, setSavingStudent] = useState(false);

  async function handleSaveUser(u: UserItem) {
    setBusyId(u.id);
    try {
      const res = await updateUserProfileBySuperAdmin({
        userId: u.id,
        displayName: nameEdits[u.id] ?? u.displayName ?? "",
        phone: u.phone ?? "",
      });
      if (res.success) {
        toast.success("User updated.");
        await invalidate();
      } else toast.error(res.error || "Failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddRole(userId: string) {
    const role = (roleChoice[userId] || "student") as
      | "student"
      | "placement_admin"
      | "recruiter"
      | "super_admin";
    const res = await assignRoleBySuperAdmin({ userId, roleName: role });
    if (res.success) {
      toast.success(`Assigned ${role}`);
      await invalidate();
    } else toast.error(res.error || "Failed.");
  }

  async function handleRemoveRole(userId: string, roleName: string) {
    const res = await removeRoleBySuperAdmin({ userId, roleName });
    if (res.success) {
      toast.success(`Removed ${roleName}`);
      await invalidate();
    } else toast.error(res.error || "Failed.");
  }

  async function handleAssignCompany(userId: string) {
    const cid = compChoice[userId];
    if (!cid) return;
    const res = await assignRecruiterCompanyBySuperAdmin({
      userId,
      companyId: Number(cid),
    });
    if (res.success) {
      toast.success("Company assigned.");
      await invalidate();
    } else toast.error(res.error || "Failed.");
  }

  async function handleDeleteUser(userId: string) {
    if (!confirm("Delete this user_profile and cascade its roles?")) return;
    const res = await deleteUserProfileBySuperAdmin(userId);
    if (res.success) {
      toast.success("User profile deleted.");
      await invalidate();
    } else toast.error(res.error || "Failed.");
  }

  function startEditStudent(st: StudentItem) {
    setEditId(st.id);
    setSName(st.name);
    setSEmail(st.email);
    setSBranch(String(st.branchId));
    setSYear(String(st.graduationYear));
    setSCgpa(st.cgpa ?? "");
    setSTenth(st.tenthPct ?? "");
    setSTwelfth(st.twelfthPct ?? "");
    setSBacklogs(String(st.backlogs));
    setSUserId(st.userId ?? "");
  }

  function resetStudentForm() {
    setEditId(undefined);
    setSName("");
    setSEmail("");
    setSCgpa("");
    setSTenth("");
    setSTwelfth("");
    setSBacklogs("0");
    setSUserId("");
  }

  async function handleSaveStudent(e: React.FormEvent) {
    e.preventDefault();
    setSavingStudent(true);
    try {
      const res = await upsertStudentBySuperAdmin({
        id: editId,
        name: sName,
        email: sEmail,
        branchId: Number(sBranch),
        graduationYear: Number(sYear),
        cgpa: sCgpa,
        tenthPct: sTenth,
        twelfthPct: sTwelfth,
        backlogs: Number(sBacklogs),
        userId: sUserId || undefined,
      });
      if (res.success) {
        toast.success(editId ? "Student updated." : "Student created.");
        resetStudentForm();
        await invalidate();
      } else {
        toast.error(res.error || "Failed.");
      }
    } finally {
      setSavingStudent(false);
    }
  }

  return (
    <Tabs defaultValue="users" className="w-full">
      <TabsList>
        <TabsTrigger value="users">Users &amp; Roles ({users.length})</TabsTrigger>
        <TabsTrigger value="students">Students ({students.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="users">
        <Card className="surface-elevated rounded-2xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User Profile</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Recruiter Company</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="space-y-1.5 min-w-52">
                    <Input
                      value={nameEdits[u.id] ?? u.displayName ?? ""}
                      onChange={(e) =>
                        setNameEdits((prev) => ({
                          ...prev,
                          [u.id]: e.target.value,
                        }))
                      }
                      placeholder="Display name"
                      className="h-8 text-xs"
                    />
                    <p className="font-mono text-[10px] text-muted-foreground truncate max-w-48">
                      {u.id}
                    </p>
                  </TableCell>

                  <TableCell className="space-y-2 min-w-60">
                    <div className="flex flex-wrap gap-1">
                      {u.roles.map((r) => (
                        <Badge
                          key={r}
                          variant={r === "super_admin" ? "default" : "secondary"}
                          className="text-[10px] gap-1"
                        >
                          {r}
                          <button
                            type="button"
                            onClick={() => handleRemoveRole(u.id, r)}
                            className="hover:text-destructive cursor-pointer"
                          >
                            <X className="size-2.5" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                    <div className="flex gap-1.5">
                      <select
                        value={roleChoice[u.id] ?? "student"}
                        onChange={(e) =>
                          setRoleChoice((prev) => ({
                            ...prev,
                            [u.id]: e.target.value,
                          }))
                        }
                        className="h-7 rounded border border-input bg-background px-1.5 text-[11px]"
                      >
                        <option value="student">student</option>
                        <option value="recruiter">recruiter</option>
                        <option value="placement_admin">placement_admin</option>
                        <option value="super_admin">super_admin</option>
                      </select>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => handleAddRole(u.id)}
                      >
                        <Plus className="size-3" /> Role
                      </Button>
                    </div>
                  </TableCell>

                  <TableCell className="space-y-2 min-w-52">
                    <div className="flex flex-wrap gap-1">
                      {u.companies.map((c) => (
                        <Badge
                          key={c.companyId}
                          variant="outline"
                          className="text-[10px] gap-1"
                        >
                          {c.companyName}
                          <button
                            type="button"
                            onClick={() =>
                              removeRecruiterCompanyBySuperAdmin({
                                userId: u.id,
                                companyId: c.companyId,
                              }).then((r) => {
                                if (r.success) {
                                  toast.success("Removed.");
                                  invalidate();
                                } else {
                                  toast.error(r.error);
                                }
                              })
                            }
                            className="hover:text-destructive cursor-pointer"
                          >
                            <X className="size-2.5" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                    <div className="flex gap-1.5">
                      <select
                        value={compChoice[u.id] ?? ""}
                        onChange={(e) =>
                          setCompChoice((prev) => ({
                            ...prev,
                            [u.id]: e.target.value,
                          }))
                        }
                        className="h-7 rounded border border-input bg-background px-1.5 text-[11px] max-w-36"
                      >
                        <option value="">Assign company...</option>
                        {companies.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => handleAssignCompany(u.id)}
                      >
                        Link
                      </Button>
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="xs"
                        disabled={busyId === u.id}
                        onClick={() => handleSaveUser(u)}
                      >
                        Save
                      </Button>
                      <Button
                        size="icon-xs"
                        variant="destructive"
                        onClick={() => handleDeleteUser(u.id)}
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

      <TabsContent value="students" className="space-y-6">
        <Card className="surface-elevated rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base">
              {editId ? `Edit Student #${editId}` : "Create Student Record"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSaveStudent}
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              <Input
                placeholder="Full Name *"
                value={sName}
                onChange={(e) => setSName(e.target.value)}
              />
              <Input
                placeholder="Email *"
                type="email"
                value={sEmail}
                onChange={(e) => setSEmail(e.target.value)}
              />
              <select
                value={sBranch}
                onChange={(e) => setSBranch(e.target.value)}
                className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <Input
                placeholder="Grad Year"
                type="number"
                value={sYear}
                onChange={(e) => setSYear(e.target.value)}
              />
              <Input
                placeholder="CGPA (0-10)"
                type="number"
                step="0.01"
                min="0"
                max="10"
                value={sCgpa}
                onChange={(e) => setSCgpa(e.target.value)}
              />
              <Input
                placeholder="10th %"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={sTenth}
                onChange={(e) => setSTenth(e.target.value)}
              />
              <Input
                placeholder="12th %"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={sTwelfth}
                onChange={(e) => setSTwelfth(e.target.value)}
              />
              <Input
                placeholder="Backlogs"
                type="number"
                min="0"
                value={sBacklogs}
                onChange={(e) => setSBacklogs(e.target.value)}
              />
              <Input
                placeholder="Link Auth UUID (optional)"
                value={sUserId}
                onChange={(e) => setSUserId(e.target.value)}
                className="sm:col-span-2"
              />
              <div className="flex gap-2 sm:col-span-2 justify-end">
                {editId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetStudentForm}
                  >
                    Cancel
                  </Button>
                )}
                <Button type="submit" disabled={savingStudent}>
                  {savingStudent ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : editId ? (
                    "Update Student"
                  ) : (
                    "Create Student"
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
                <TableHead>Student</TableHead>
                <TableHead>Marks</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((st) => (
                <TableRow key={st.id}>
                  <TableCell>
                    <p className="font-semibold text-sm">{st.name}</p>
                    <p className="text-xs text-muted-foreground">{st.email}</p>
                  </TableCell>
                  <TableCell className="text-xs font-mono">
                    CGPA {st.cgpa ?? "—"} · 10th {st.tenthPct ?? "—"}% · 12th{" "}
                    {st.twelfthPct ?? "—"}% · BL {st.backlogs}
                  </TableCell>
                  <TableCell className="text-xs">{st.graduationYear}</TableCell>
                  <TableCell>
                    <div className="flex gap-1.5">
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => startEditStudent(st)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="icon-xs"
                        variant="destructive"
                        onClick={async () => {
                          if (!confirm(`Delete student ${st.name}?`)) return;
                          const r = await deleteStudentBySuperAdmin(st.id);
                          if (r.success) {
                            toast.success("Student deleted.");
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
