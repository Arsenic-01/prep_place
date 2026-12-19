import {
  pgTable,
  serial,
  integer,
  bigint,
  smallint,
  text,
  boolean,
  numeric,
  timestamp,
  uuid,
  char,
  primaryKey,
  unique,
} from "drizzle-orm/pg-core";

// ─── Users and roles ─────────────────────────────────────────

export const userProfile = pgTable("user_profile", {
  id: uuid("id").primaryKey(),
  displayName: text("display_name"),
  phone: text("phone"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const userRole = pgTable(
  "user_role",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => userProfile.id, { onDelete: "cascade" }),
    roleName: text("role_name").notNull(),
    assignedBy: uuid("assigned_by").references(() => userProfile.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.roleName] })],
);

// ─── Academic master data ────────────────────────────────────

export const branch = pgTable("branch", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
});

export const skill = pgTable("skill", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  category: text("category"),
});

export const company = pgTable("company", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  industry: text("industry"),
  website: text("website"),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── Students and skills ─────────────────────────────────────

export const student = pgTable("student", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  branchId: integer("branch_id")
    .notNull()
    .references(() => branch.id, { onDelete: "restrict" }),
  graduationYear: integer("graduation_year").notNull(),
  cgpa: numeric("cgpa", { precision: 4, scale: 2 }),
  tenthPct: numeric("tenth_pct", { precision: 5, scale: 2 }),
  twelfthPct: numeric("twelfth_pct", { precision: 5, scale: 2 }),
  backlogs: smallint("backlogs").notNull().default(0),
  userId: uuid("user_id").references(() => userProfile.id, {
    onDelete: "set null",
  }),
});

export const studentSkill = pgTable(
  "student_skill",
  {
    studentId: integer("student_id")
      .notNull()
      .references(() => student.id, { onDelete: "cascade" }),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skill.id, { onDelete: "cascade" }),
    proficiency: smallint("proficiency").notNull(),
    source: text("source").notNull().default("manual"),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.skillId] })],
);

export const studentResume = pgTable("student_resume", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id")
    .notNull()
    .references(() => student.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url").notNull(),
  fileType: text("file_type").notNull(),
  ocrRawText: text("ocr_raw_text"),
  ocrStatus: text("ocr_status").notNull().default("pending"),
  isPrimary: boolean("is_primary").notNull().default(true),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const project = pgTable("project", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id")
    .notNull()
    .references(() => student.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
});

export const projectSkill = pgTable(
  "project_skill",
  {
    projectId: integer("project_id")
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skill.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.projectId, t.skillId] })],
);

// ─── Companies and recruiters ────────────────────────────────

export const companyRecruiter = pgTable(
  "company_recruiter",
  {
    companyId: integer("company_id")
      .notNull()
      .references(() => company.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => userProfile.id, { onDelete: "cascade" }),
    accessLevel: text("access_level").notNull().default("recruiter"),
    membershipStatus: text("membership_status").notNull().default("invited"),
    invitedBy: uuid("invited_by").references(() => userProfile.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.companyId, t.userId] })],
);

// ─── Jobs and eligibility ────────────────────────────────────

export const job = pgTable("job", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .notNull()
    .references(() => company.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  ctc: numeric("ctc", { precision: 12, scale: 2 }),
  deadline: timestamp("deadline", { withTimezone: true }).notNull(),
  status: text("status").notNull().default("draft"),
  createdBy: uuid("created_by").references(() => userProfile.id, {
    onDelete: "set null",
  }),
  approvedBy: uuid("approved_by").references(() => userProfile.id, {
    onDelete: "set null",
  }),
  rejectionReason: text("rejection_reason"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const eligibilityRules = pgTable("eligibility_rules", {
  jobId: integer("job_id")
    .primaryKey()
    .references(() => job.id, { onDelete: "cascade" }),
  minCgpa: numeric("min_cgpa", { precision: 4, scale: 2 }),
  minTenthPct: numeric("min_tenth_pct", { precision: 5, scale: 2 }),
  minTwelfthPct: numeric("min_twelfth_pct", { precision: 5, scale: 2 }),
  maxBacklogs: smallint("max_backlogs"),
});

export const jobBranch = pgTable(
  "job_branch",
  {
    jobId: integer("job_id")
      .notNull()
      .references(() => job.id, { onDelete: "cascade" }),
    branchId: integer("branch_id")
      .notNull()
      .references(() => branch.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.jobId, t.branchId] })],
);

export const jobSkill = pgTable(
  "job_skill",
  {
    jobId: integer("job_id")
      .notNull()
      .references(() => job.id, { onDelete: "cascade" }),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skill.id, { onDelete: "cascade" }),
    isMandatory: boolean("is_mandatory").notNull().default(false),
    minimumProficiency: smallint("minimum_proficiency").notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.jobId, t.skillId] })],
);

export const jobReview = pgTable("job_review", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  jobId: integer("job_id")
    .notNull()
    .references(() => job.id, { onDelete: "cascade" }),
  reviewerId: uuid("reviewer_id").references(() => userProfile.id, {
    onDelete: "set null",
  }),
  decision: text("decision").notNull(),
  comments: text("comments"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── Applications and history ────────────────────────────────

export const application = pgTable(
  "application",
  {
    id: serial("id").primaryKey(),
    studentId: integer("student_id")
      .notNull()
      .references(() => student.id, { onDelete: "cascade" }),
    jobId: integer("job_id")
      .notNull()
      .references(() => job.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("submitted"),
    appliedAt: timestamp("applied_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique().on(t.studentId, t.jobId)],
);

export const applicationStatusHistory = pgTable("application_status_history", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  applicationId: integer("application_id")
    .notNull()
    .references(() => application.id, { onDelete: "cascade" }),
  oldStatus: text("old_status"),
  newStatus: text("new_status").notNull(),
  changedBy: uuid("changed_by").references(() => userProfile.id, {
    onDelete: "set null",
  }),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});


// ─── Interviews ──────────────────────────────────────────────

export const interviewRound = pgTable(
  "interview_round",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    jobId: integer("job_id")
      .notNull()
      .references(() => job.id, { onDelete: "cascade" }),
    roundNumber: smallint("round_number").notNull(),
    name: text("name").notNull(),
    roundType: text("round_type").notNull().default("other"),
    instructions: text("instructions"),
    createdBy: uuid("created_by").references(() => userProfile.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique().on(t.jobId, t.roundNumber)],
);

export const interview = pgTable(
  "interview",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    applicationId: integer("application_id")
      .notNull()
      .references(() => application.id, { onDelete: "cascade" }),
    interviewRoundId: bigint("interview_round_id", { mode: "number" })
      .notNull()
      .references(() => interviewRound.id, { onDelete: "cascade" }),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    interviewMode: text("interview_mode").notNull().default("online"),
    meetingUrl: text("meeting_url"),
    location: text("location"),
    status: text("status").notNull().default("scheduled"),
    result: text("result").notNull().default("pending"),
    score: numeric("score", { precision: 5, scale: 2 }),
    feedback: text("feedback"),
    createdBy: uuid("created_by").references(() => userProfile.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique().on(t.applicationId, t.interviewRoundId)],
);

// ─── Offers ──────────────────────────────────────────────────

export const offer = pgTable("offer", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  applicationId: integer("application_id")
    .notNull()
    .references(() => application.id, { onDelete: "cascade" }),
  version: smallint("version").notNull().default(1),
  annualCtc: numeric("annual_ctc", { precision: 12, scale: 2 }).notNull(),
  currency: char("currency", { length: 3 }).notNull().default("INR"),
  offeredAt: timestamp("offered_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  status: text("status").notNull().default("pending"),
  respondedAt: timestamp("responded_at", { withTimezone: true }),
  offerLetterUrl: text("offer_letter_url"),
  notes: text("notes"),
  createdBy: uuid("created_by").references(() => userProfile.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── Prep & Learning Resources ───────────────────────────────

export const learningResource = pgTable("learning_resource", {
  id: serial("id").primaryKey(),
  skillId: integer("skill_id")
    .notNull()
    .references(() => skill.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  resourceType: text("resource_type").notNull().default("article"),
  url: text("url").notNull(),
  difficulty: text("difficulty").notNull().default("beginner"),
  estimatedHours: smallint("estimated_hours"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});


// ─── Placement Drives / Upcoming Opportunities ───────────────

export const placementDrive = pgTable("placement_drive", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .notNull()
    .references(() => company.id, { onDelete: "cascade" }),
  jobId: integer("job_id").references(() => job.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  description: text("description"),
  driveDate: timestamp("drive_date", { withTimezone: true }).notNull(),
  venue: text("venue"),
  driveMode: text("drive_mode").notNull().default("online"),
  status: text("status").notNull().default("upcoming"),
  createdBy: uuid("created_by").references(() => userProfile.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});


// ─── Closed-Loop Prep Feedback (YouTube Lectures) ────────────

export const prepInteraction = pgTable(
  "prep_interaction",
  {
    id: serial("id").primaryKey(),
    studentId: integer("student_id")
      .notNull()
      .references(() => student.id, { onDelete: "cascade" }),
    videoId: text("video_id").notNull(),
    videoTitle: text("video_title").notNull(),
    videoUrl: text("video_url").notNull(),
    channel: text("channel"),
    topic: text("topic").notNull(),
    status: text("status").notNull().default("watched"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique().on(t.studentId, t.videoId)],
);

// ─── DB-Driven Placement Policy ──────────────────────────────

export const placementPolicy = pgTable("placement_policy", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  minCtcMultiplier: numeric("min_ctc_multiplier", { precision: 4, scale: 2 })
    .notNull()
    .default("1.00"),
  maxAcceptedOffers: smallint("max_accepted_offers").notNull().default(2),
  allowSameCtcUpgrade: boolean("allow_same_ctc_upgrade").notNull().default(true),
  isActive: boolean("is_active").notNull().default(true),
  updatedBy: uuid("updated_by").references(() => userProfile.id, {
    onDelete: "set null",
  }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── Company-Wise Interview Question Bank ────────────────────

export const interviewExperience = pgTable("interview_experience", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .notNull()
    .references(() => company.id, { onDelete: "cascade" }),
  studentId: integer("student_id").references(() => student.id, {
    onDelete: "set null",
  }),
  roleTitle: text("role_title").notNull(),
  roundType: text("round_type").notNull().default("technical"),
  difficulty: text("difficulty").notNull().default("medium"),
  questions: text("questions").notNull(),
  tips: text("tips"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── Research Optimization & Explainable Eligibility Tables ──

export const skillPrerequisite = pgTable(
  "skill_prerequisite",
  {
    skillId: integer("skill_id")
      .notNull()
      .references(() => skill.id, { onDelete: "cascade" }),
    prerequisiteSkillId: integer("prerequisite_skill_id")
      .notNull()
      .references(() => skill.id, { onDelete: "cascade" }),
    minRequiredLevel: smallint("min_required_level").notNull().default(2),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.skillId, t.prerequisiteSkillId] })],
);

export const skillLearningCost = pgTable(
  "skill_learning_cost",
  {
    id: serial("id").primaryKey(),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skill.id, { onDelete: "cascade" }),
    fromLevel: smallint("from_level").notNull(),
    toLevel: smallint("to_level").notNull(),
    estimatedHours: numeric("estimated_hours", { precision: 5, scale: 1 }).notNull(),
    source: text("source").notNull().default("curated"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique().on(t.skillId, t.fromLevel, t.toLevel)],
);

export const eligibilityEvaluation = pgTable("eligibility_evaluation", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  studentId: integer("student_id")
    .notNull()
    .references(() => student.id, { onDelete: "cascade" }),
  jobId: integer("job_id")
    .notNull()
    .references(() => job.id, { onDelete: "cascade" }),
  isEligible: boolean("is_eligible").notNull(),
  hasHardBlocker: boolean("has_hard_blocker").notNull().default(false),
  estimatedResolutionHours: numeric("estimated_resolution_hours", {
    precision: 6,
    scale: 1,
  })
    .notNull()
    .default("0"),
  deadlineFeasible: boolean("deadline_feasible").notNull().default(true),
  evaluatedAt: timestamp("evaluated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const eligibilityFailure = pgTable("eligibility_failure", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  evaluationId: bigint("evaluation_id", { mode: "number" })
    .notNull()
    .references(() => eligibilityEvaluation.id, { onDelete: "cascade" }),
  constraintType: text("constraint_type").notNull(),
  label: text("label").notNull(),
  requiredValue: text("required_value").notNull(),
  currentValue: text("current_value").notNull(),
  difference: text("difference"),
  isActionable: boolean("is_actionable").notNull().default(false),
  estimatedHours: numeric("estimated_hours", { precision: 5, scale: 1 })
    .notNull()
    .default("0"),
  feasibleBeforeDeadline: boolean("feasible_before_deadline")
    .notNull()
    .default(false),
  skillId: integer("skill_id").references(() => skill.id, {
    onDelete: "set null",
  }),
});

export const learningPlan = pgTable("learning_plan", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  studentId: integer("student_id")
    .notNull()
    .references(() => student.id, { onDelete: "cascade" }),
  learningBudgetHours: numeric("learning_budget_hours", {
    precision: 5,
    scale: 1,
  }).notNull(),
  dailyHours: numeric("daily_hours", { precision: 4, scale: 1 }).notNull(),
  objectiveMode: text("objective_mode").notNull().default("job_count"),
  algorithmUsed: text("algorithm_used").notNull(),
  currentEligibleCount: integer("current_eligible_count").notNull().default(0),
  projectedEligibleCount: integer("projected_eligible_count")
    .notNull()
    .default(0),
  totalEstimatedHours: numeric("total_estimated_hours", {
    precision: 6,
    scale: 1,
  })
    .notNull()
    .default("0"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const learningPlanSkill = pgTable(
  "learning_plan_skill",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    planId: bigint("plan_id", { mode: "number" })
      .notNull()
      .references(() => learningPlan.id, { onDelete: "cascade" }),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skill.id, { onDelete: "cascade" }),
    sequenceOrder: smallint("sequence_order").notNull(),
    fromLevel: smallint("from_level").notNull(),
    targetLevel: smallint("target_level").notNull(),
    estimatedHours: numeric("estimated_hours", {
      precision: 5,
      scale: 1,
    }).notNull(),
    isPrerequisite: boolean("is_prerequisite").notNull().default(false),
    progressStatus: text("progress_status").notNull().default("planned"),
  },
  (t) => [unique().on(t.planId, t.skillId)],
);

export const workshop = pgTable("workshop", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  instructor: text("instructor"),
  durationHours: numeric("duration_hours", { precision: 5, scale: 1 }).notNull(),
  capacity: integer("capacity").notNull(),
  costInr: numeric("cost_inr", { precision: 10, scale: 2 })
    .notNull()
    .default("0"),
  scheduledStart: timestamp("scheduled_start", { withTimezone: true }),
  scheduledEnd: timestamp("scheduled_end", { withTimezone: true }),
  status: text("status").notNull().default("planned"),
  createdBy: uuid("created_by").references(() => userProfile.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const workshopSkill = pgTable(
  "workshop_skill",
  {
    workshopId: integer("workshop_id")
      .notNull()
      .references(() => workshop.id, { onDelete: "cascade" }),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skill.id, { onDelete: "cascade" }),
    targetLevel: smallint("target_level").notNull(),
  },
  (t) => [primaryKey({ columns: [t.workshopId, t.skillId] })],
);

export const workshopEnrollment = pgTable(
  "workshop_enrollment",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    workshopId: integer("workshop_id")
      .notNull()
      .references(() => workshop.id, { onDelete: "cascade" }),
    studentId: integer("student_id")
      .notNull()
      .references(() => student.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("enrolled"),
    enrolledAt: timestamp("enrolled_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [unique().on(t.workshopId, t.studentId)],
);

export const skillAssessment = pgTable("skill_assessment", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  studentId: integer("student_id")
    .notNull()
    .references(() => student.id, { onDelete: "cascade" }),
  skillId: integer("skill_id")
    .notNull()
    .references(() => skill.id, { onDelete: "cascade" }),
  assessedLevel: smallint("assessed_level").notNull(),
  score: numeric("score", { precision: 5, scale: 2 }),
  assessmentType: text("assessment_type").notNull().default("quiz"),
  verifiedBy: uuid("verified_by").references(() => userProfile.id, {
    onDelete: "set null",
  }),
  assessedAt: timestamp("assessed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const optimizationRun = pgTable("optimization_run", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  runType: text("run_type").notNull(),
  algorithmName: text("algorithm_name").notNull(),
  executionTimeMs: numeric("execution_time_ms", { precision: 10, scale: 2 })
    .notNull()
    .default("0"),
  triggeredBy: uuid("triggered_by").references(() => userProfile.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
