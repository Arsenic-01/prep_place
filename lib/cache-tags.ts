import "server-only";
import { updateTag } from "next/cache";

/**
 * Centralized Next.js 16 Cache Component tags.
 * Pass these to `cacheTag(...)` inside `"use cache"` functions,
 * and purge them with `invalidateTags(...)` inside Server Actions
 * for instant read-your-own-writes invalidation.
 */
export const CACHE_TAGS = {
  users: "users",
  userRole: (userId: string) => `user-role:${userId}`,
  userProfile: (userId: string) => `user-profile:${userId}`,
  studentByUser: (userId: string) => `student-user:${userId}`,
  recruiterByUser: (userId: string) => `recruiter-user:${userId}`,
  students: "students",
  companies: "companies",
  jobs: "jobs",
  job: (jobId: number | string) => `job:${jobId}`,
  applications: "applications",
  offers: "offers",
  interviews: "interviews",
  drives: "drives",
  branches: "branches",
  skills: "skills",
  policy: "policy",
  experiences: "experiences",
  superAdminOverview: "superadmin-overview",
  adminDashboard: "admin-dashboard",
  recruiterDashboard: "recruiter-dashboard",
  studentDashboard: "student-dashboard",
  studentData: (studentId: number | string) => `student-data:${studentId}`,
  analytics: "analytics",
  prep: "prep",
} as const;

export function invalidateTags(...tags: string[]) {
  const unique = new Set(tags);
  for (const tag of unique) {
    updateTag(tag);
  }
}
