/**
 * Centralized TanStack Query keys for client-side caching & invalidation.
 */
export const queryKeys = {
  superAdmin: {
    all: ["superadmin"] as const,
    overview: () => ["superadmin", "overview"] as const,
    users: () => ["superadmin", "users"] as const,
    jobsCompanies: () => ["superadmin", "jobs-companies"] as const,
    masterData: () => ["superadmin", "master-data"] as const,
  },
  admin: {
    all: ["admin"] as const,
    dashboard: () => ["admin", "dashboard"] as const,
    jobs: () => ["admin", "jobs"] as const,
    students: () => ["admin", "students"] as const,
    companies: () => ["admin", "companies"] as const,
    analytics: () => ["admin", "analytics"] as const,
  },
  recruiter: {
    all: ["recruiter"] as const,
    dashboard: () => ["recruiter", "dashboard"] as const,
    jobs: () => ["recruiter", "jobs"] as const,
    applicants: (jobId?: number) => ["recruiter", "applicants", jobId ?? "all"] as const,
  },
  student: {
    all: ["student"] as const,
    dashboard: () => ["student", "dashboard"] as const,
    jobs: () => ["student", "jobs"] as const,
    jobDetail: (id: number) => ["student", "job", id] as const,
    applications: () => ["student", "applications"] as const,
    experiences: (companyId?: number) => ["student", "experiences", companyId ?? "all"] as const,
    prep: () => ["student", "prep"] as const,
  },
} as const;
