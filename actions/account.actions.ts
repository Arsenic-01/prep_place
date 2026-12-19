"use server";

import { cookies } from "next/headers";
import { eq, sql } from "drizzle-orm";

import { createClient } from "@/utils/supabase/server";
import { db } from "@/db";
import { student, userProfile } from "@/utils/drizzle/schema";
import { requireAuthUser } from "@/lib/auth";
import { CACHE_TAGS, invalidateTags } from "@/lib/cache-tags";

export async function changeMyPasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  const user = await requireAuthUser();

  if (!user.email) {
    return { success: false, error: "No email associated with this account." };
  }
  if (!input.currentPassword) {
    return { success: false, error: "Enter your current password." };
  }
  if (input.newPassword.length < 8) {
    return {
      success: false,
      error: "New password must be at least 8 characters.",
    };
  }
  if (input.newPassword !== input.confirmPassword) {
    return { success: false, error: "New passwords do not match." };
  }
  if (input.newPassword === input.currentPassword) {
    return {
      success: false,
      error: "New password must be different from your current password.",
    };
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Verify current password first before allowing update
  const { error: verifyErr } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: input.currentPassword,
  });
  if (verifyErr) {
    return { success: false, error: "Current password is incorrect." };
  }

  const { error: updateErr } = await supabase.auth.updateUser({
    password: input.newPassword,
  });
  if (updateErr) {
    return {
      success: false,
      error: updateErr.message || "Could not update password.",
    };
  }

  return { success: true };
}

export async function sendPasswordResetEmailAction() {
  const user = await requireAuthUser();
  if (!user.email) {
    return { success: false, error: "No email associated with this account." };
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/login`,
  });

  if (error) {
    return {
      success: false,
      error: error.message || "Could not send password reset email.",
    };
  }

  return { success: true };
}

export async function deleteMyAccountAction(confirmation: string) {
  const user = await requireAuthUser();
  const email = user.email ?? "";

  if (!email || confirmation.trim().toLowerCase() !== email.toLowerCase()) {
    return {
      success: false,
      error: "Please type your exact email address to confirm deletion.",
    };
  }

  try {
    // Clean up application-side data owned by this user
    await db.transaction(async (tx) => {
      await tx.delete(student).where(eq(student.userId, user.id));
      await tx.delete(userProfile).where(eq(userProfile.id, user.id));
    });

    // Also remove the Supabase Auth account when running with a privileged DB role
    try {
      await db.execute(
        sql`DELETE FROM auth.users WHERE id = ${user.id}::uuid`,
      );
    } catch (authDbErr) {
      console.warn(
        "Could not delete auth.users row via SQL (manual removal in Supabase Auth may be needed):",
        authDbErr instanceof Error ? authDbErr.message : authDbErr,
      );
    }

    // Sign out current session cookies
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    await supabase.auth.signOut();

    invalidateTags(
      CACHE_TAGS.users,
      CACHE_TAGS.userRole(user.id),
      CACHE_TAGS.userProfile(user.id),
      CACHE_TAGS.studentByUser(user.id),
      CACHE_TAGS.recruiterByUser(user.id),
      CACHE_TAGS.students,
      CACHE_TAGS.applications,
      CACHE_TAGS.offers,
      CACHE_TAGS.superAdminOverview,
      CACHE_TAGS.adminDashboard,
      CACHE_TAGS.studentDashboard,
      CACHE_TAGS.recruiterDashboard,
      CACHE_TAGS.analytics,
    );

    return { success: true };
  } catch (err) {
    console.error("deleteMyAccountAction error:", err);
    return {
      success: false,
      error: "Failed to delete account. Please try again or contact support.",
    };
  }
}
