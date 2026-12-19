"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  changeMyPasswordAction,
  deleteMyAccountAction,
  sendPasswordResetEmailAction,
} from "@/actions/account.actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export function AccountSettingsClient({
  email,
  displayName,
  roleLabel,
  joinedAt,
}: {
  email: string;
  displayName: string;
  roleLabel: string;
  joinedAt: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Password form state
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPasswords, setShowPasswords] = React.useState(false);
  const [updatingPwd, setUpdatingPwd] = React.useState(false);
  const [sendingReset, setSendingReset] = React.useState(false);

  // Danger zone delete modal state
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [confirmText, setConfirmText] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);

  const canDelete =
    confirmText.trim().length > 0 &&
    confirmText.trim().toLowerCase() === email.toLowerCase();

  React.useEffect(() => {
    if (!deleteOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deleting) setDeleteOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteOpen, deleting]);

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setUpdatingPwd(true);
    try {
      const res = await changeMyPasswordAction({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (res.success) {
        toast.success("Password updated successfully.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        toast.error(res.error || "Could not update password.");
      }
    } finally {
      setUpdatingPwd(false);
    }
  }

  async function handleSendResetEmail() {
    setSendingReset(true);
    try {
      const res = await sendPasswordResetEmailAction();
      if (res.success) {
        toast.success(`Password reset link sent to ${email}.`);
      } else {
        toast.error(res.error || "Could not send reset email.");
      }
    } finally {
      setSendingReset(false);
    }
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!canDelete) return;
    setDeleting(true);
    try {
      const res = await deleteMyAccountAction(confirmText);
      if (res.success) {
        queryClient.clear();
        toast.success("Your account has been permanently deleted.");
        router.push("/login");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to delete account.");
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Account Summary */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Account Overview</CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5 grid gap-4 sm:grid-cols-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Display Name</p>
            <p className="font-medium mt-0.5">{displayName}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Email Address</p>
            <p className="font-medium mt-0.5 truncate">{email}</p>
          </div>
          <div className="flex items-start justify-between sm:block">
            <div>
              <p className="text-xs text-muted-foreground">Role</p>
              <Badge variant="secondary" className="mt-1 capitalize">
                {roleLabel}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Joined {new Date(joinedAt).toLocaleDateString()}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Change / Reset Password */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <CardTitle className="text-base flex items-center gap-2">
              <KeyRound className="size-4 text-primary" />
              Password &amp; Security
            </CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setShowPasswords((v) => !v)}
              className="text-xs text-muted-foreground"
            >
              {showPasswords ? (
                <>
                  <EyeOff className="size-3.5 mr-1" /> Hide
                </>
              ) : (
                <>
                  <Eye className="size-3.5 mr-1" /> Show
                </>
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Update your password by confirming your current one, or send a reset
            link to your email.
          </p>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5 space-y-5">
          <form onSubmit={handleUpdatePassword} className="space-y-4 max-w-md">
            <div className="space-y-1.5">
              <Label htmlFor="current-password" className="text-xs">
                Current password
              </Label>
              <Input
                id="current-password"
                type={showPasswords ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Enter current password"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="new-password" className="text-xs">
                  New password
                </Label>
                <Input
                  id="new-password"
                  type={showPasswords ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Min. 8 characters"
                  minLength={8}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm-password" className="text-xs">
                  Confirm new password
                </Label>
                <Input
                  id="confirm-password"
                  type={showPasswords ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  minLength={8}
                  required
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Button type="submit" size="sm" disabled={updatingPwd}>
                {updatingPwd ? (
                  <>
                    <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update password"
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={sendingReset}
                onClick={handleSendResetEmail}
              >
                {sendingReset ? (
                  <>
                    <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Mail className="size-3.5 mr-1.5" />
                    Send reset email
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Danger Zone — Supabase UI style */}
      <div className="space-y-2.5 pt-2">
        <div className="flex items-center gap-2 text-destructive">
          <ShieldAlert className="size-4" />
          <h2 className="text-sm font-semibold tracking-tight">Danger Zone</h2>
        </div>

        <Card className="rounded-2xl border-destructive/40 bg-destructive/[0.03] overflow-hidden">
          <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <p className="text-sm font-semibold text-foreground">
                Delete account
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Permanently remove your account, profile, assigned roles, and
                associated placement records. This action is irreversible and
                you will be signed out immediately.
              </p>
            </div>

            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="shrink-0"
              onClick={() => {
                setConfirmText("");
                setDeleteOpen(true);
              }}
            >
              <Trash2 className="size-3.5 mr-1.5" />
              Delete account
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Confirmation Modal */}
      {deleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setDeleteOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-destructive/35 bg-card text-card-foreground shadow-2xl overflow-hidden animate-in fade-in-0 zoom-in-95 duration-150">
            <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-border/70">
              <div className="space-y-1">
                <h3
                  id="delete-account-title"
                  className="text-base font-semibold flex items-center gap-2 text-destructive"
                >
                  <AlertTriangle className="size-4" />
                  Delete your account
                </h3>
                <p className="text-xs text-muted-foreground">
                  This action cannot be undone.
                </p>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleDeleteAccount} className="p-6 space-y-4">
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive leading-relaxed">
                Deleting <strong>{email}</strong> permanently removes your
                profile, role access, and linked student records (applications,
                skills, resumes, and projects).
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="delete-confirm-email" className="text-xs">
                  Type{" "}
                  <span className="font-mono font-semibold text-foreground select-all">
                    {email}
                  </span>{" "}
                  to confirm
                </Label>
                <Input
                  id="delete-confirm-email"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder={email}
                  autoFocus
                  autoComplete="off"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={deleting}
                  onClick={() => setDeleteOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  size="sm"
                  disabled={!canDelete || deleting}
                >
                  {deleting ? (
                    <>
                      <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    "I understand, delete account"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
