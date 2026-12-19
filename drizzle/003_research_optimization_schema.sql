-- PrepPlace Migration 003: Research Optimization & Explainable Eligibility Schema
-- Non-destructive migration: adds 11 normalized tables, integrity triggers,
-- indexes, and 3 SQL analytics views. Safe to re-run.

-- 1. Skill prerequisite dependency graph (DAG enforced via trigger)
CREATE TABLE IF NOT EXISTS public.skill_prerequisite (
  skill_id INTEGER NOT NULL REFERENCES public.skill(id) ON DELETE CASCADE,
  prerequisite_skill_id INTEGER NOT NULL REFERENCES public.skill(id) ON DELETE CASCADE,
  min_required_level SMALLINT NOT NULL DEFAULT 2
    CHECK (min_required_level BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (skill_id, prerequisite_skill_id),
  CHECK (skill_id <> prerequisite_skill_id)
);

-- Trigger to prevent cyclic skill prerequisite graphs (e.g. A -> B -> A)
CREATE OR REPLACE FUNCTION public.prevent_skill_prerequisite_cycle()
RETURNS TRIGGER AS $$
DECLARE
  has_cycle BOOLEAN;
BEGIN
  WITH RECURSIVE deps AS (
    SELECT NEW.prerequisite_skill_id AS current_id
    UNION
    SELECT sp.prerequisite_skill_id
    FROM public.skill_prerequisite sp
    INNER JOIN deps d ON sp.skill_id = d.current_id
  )
  SELECT EXISTS (
    SELECT 1 FROM deps WHERE current_id = NEW.skill_id
  ) INTO has_cycle;

  IF has_cycle THEN
    RAISE EXCEPTION 'Cyclic skill prerequisite detected: % cannot depend on %',
      NEW.skill_id, NEW.prerequisite_skill_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_skill_prerequisite_cycle ON public.skill_prerequisite;
CREATE TRIGGER trg_prevent_skill_prerequisite_cycle
BEFORE INSERT OR UPDATE ON public.skill_prerequisite
FOR EACH ROW
EXECUTE FUNCTION public.prevent_skill_prerequisite_cycle();

-- 2. Estimated learning hours between proficiency levels
CREATE TABLE IF NOT EXISTS public.skill_learning_cost (
  id SERIAL PRIMARY KEY,
  skill_id INTEGER NOT NULL REFERENCES public.skill(id) ON DELETE CASCADE,
  from_level SMALLINT NOT NULL CHECK (from_level BETWEEN 0 AND 4),
  to_level SMALLINT NOT NULL CHECK (to_level BETWEEN 1 AND 5),
  estimated_hours NUMERIC(5, 1) NOT NULL CHECK (estimated_hours > 0 AND estimated_hours <= 500),
  source TEXT NOT NULL DEFAULT 'curated' CHECK (source IN ('curated', 'estimated', 'historical')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (skill_id, from_level, to_level),
  CHECK (from_level < to_level)
);

-- 3. Historical student-job eligibility evaluations
CREATE TABLE IF NOT EXISTS public.eligibility_evaluation (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES public.student(id) ON DELETE CASCADE,
  job_id INTEGER NOT NULL REFERENCES public.job(id) ON DELETE CASCADE,
  is_eligible BOOLEAN NOT NULL,
  has_hard_blocker BOOLEAN NOT NULL DEFAULT false,
  estimated_resolution_hours NUMERIC(6, 1) NOT NULL DEFAULT 0 CHECK (estimated_resolution_hours >= 0),
  deadline_feasible BOOLEAN NOT NULL DEFAULT true,
  policy_snapshot JSONB,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_eligibility_eval_student_job
  ON public.eligibility_evaluation(student_id, job_id, evaluated_at DESC);

-- 4. Individual failed constraints for explainable eligibility
CREATE TABLE IF NOT EXISTS public.eligibility_failure (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  evaluation_id BIGINT NOT NULL REFERENCES public.eligibility_evaluation(id) ON DELETE CASCADE,
  constraint_type TEXT NOT NULL CHECK (constraint_type IN (
    'actionable_skill_gap',
    'academic_restriction',
    'branch_restriction',
    'placement_policy_restriction',
    'deadline_restriction',
    'prerequisite_restriction',
    'missing_information'
  )),
  label TEXT NOT NULL,
  required_value TEXT NOT NULL,
  current_value TEXT NOT NULL,
  difference TEXT,
  is_actionable BOOLEAN NOT NULL DEFAULT false,
  estimated_hours NUMERIC(5, 1) NOT NULL DEFAULT 0,
  feasible_before_deadline BOOLEAN NOT NULL DEFAULT false,
  skill_id INTEGER REFERENCES public.skill(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_eligibility_failure_eval
  ON public.eligibility_failure(evaluation_id);

-- 5. Student optimization plans (Learning Roadmap)
CREATE TABLE IF NOT EXISTS public.learning_plan (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES public.student(id) ON DELETE CASCADE,
  learning_budget_hours NUMERIC(5, 1) NOT NULL CHECK (learning_budget_hours > 0),
  daily_hours NUMERIC(4, 1) NOT NULL CHECK (daily_hours > 0 AND daily_hours <= 16),
  objective_mode TEXT NOT NULL DEFAULT 'job_count'
    CHECK (objective_mode IN ('job_count', 'salary_weighted')),
  algorithm_used TEXT NOT NULL,
  current_eligible_count INTEGER NOT NULL DEFAULT 0,
  projected_eligible_count INTEGER NOT NULL DEFAULT 0,
  total_estimated_hours NUMERIC(6, 1) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_learning_plan_student
  ON public.learning_plan(student_id, created_at DESC);

-- 6. Individual ordered skills inside a learning plan
CREATE TABLE IF NOT EXISTS public.learning_plan_skill (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  plan_id BIGINT NOT NULL REFERENCES public.learning_plan(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES public.skill(id) ON DELETE CASCADE,
  sequence_order SMALLINT NOT NULL CHECK (sequence_order >= 1),
  from_level SMALLINT NOT NULL CHECK (from_level BETWEEN 0 AND 4),
  target_level SMALLINT NOT NULL CHECK (target_level BETWEEN 1 AND 5),
  estimated_hours NUMERIC(5, 1) NOT NULL CHECK (estimated_hours > 0),
  is_prerequisite BOOLEAN NOT NULL DEFAULT false,
  target_completion_date DATE,
  progress_status TEXT NOT NULL DEFAULT 'planned'
    CHECK (progress_status IN ('planned', 'studying', 'completed_self_reported', 'verified')),
  UNIQUE (plan_id, skill_id),
  CHECK (from_level < target_level)
);

-- 7. Institutional workshops
CREATE TABLE IF NOT EXISTS public.workshop (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  instructor TEXT,
  duration_hours NUMERIC(5, 1) NOT NULL CHECK (duration_hours > 0),
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  cost_inr NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (cost_inr >= 0),
  scheduled_start TIMESTAMPTZ,
  scheduled_end TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned', 'open', 'completed', 'cancelled')),
  created_by UUID REFERENCES public.user_profile(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Skills and proficiency gains covered by each workshop
CREATE TABLE IF NOT EXISTS public.workshop_skill (
  workshop_id INTEGER NOT NULL REFERENCES public.workshop(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES public.skill(id) ON DELETE CASCADE,
  target_level SMALLINT NOT NULL CHECK (target_level BETWEEN 1 AND 5),
  PRIMARY KEY (workshop_id, skill_id)
);

-- 9. Workshop enrollments (race-safe seat capacity enforcement via FOR UPDATE)
CREATE TABLE IF NOT EXISTS public.workshop_enrollment (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workshop_id INTEGER NOT NULL REFERENCES public.workshop(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES public.student(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'enrolled'
    CHECK (status IN ('enrolled', 'completed', 'dropped', 'waitlisted')),
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  UNIQUE (workshop_id, student_id)
);

CREATE OR REPLACE FUNCTION public.prevent_workshop_overbooking()
RETURNS TRIGGER AS $$
DECLARE
  ws_capacity INTEGER;
  enrolled_count INTEGER;
BEGIN
  IF NEW.status IN ('enrolled', 'completed') THEN
    SELECT capacity INTO ws_capacity
    FROM public.workshop
    WHERE id = NEW.workshop_id
    FOR UPDATE;

    SELECT count(*)::int INTO enrolled_count
    FROM public.workshop_enrollment
    WHERE workshop_id = NEW.workshop_id
      AND status IN ('enrolled', 'completed')
      AND id IS DISTINCT FROM NEW.id;

    IF enrolled_count >= ws_capacity THEN
      RAISE EXCEPTION 'Workshop % is at full capacity (%/% seats)',
        NEW.workshop_id, enrolled_count, ws_capacity;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_workshop_overbooking ON public.workshop_enrollment;
CREATE TRIGGER trg_prevent_workshop_overbooking
BEFORE INSERT OR UPDATE OF status ON public.workshop_enrollment
FOR EACH ROW
EXECUTE FUNCTION public.prevent_workshop_overbooking();

-- 10. Verified skill assessments (separate from self-reported videos/OCR)
CREATE TABLE IF NOT EXISTS public.skill_assessment (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES public.student(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES public.skill(id) ON DELETE CASCADE,
  assessed_level SMALLINT NOT NULL CHECK (assessed_level BETWEEN 1 AND 5),
  score NUMERIC(5, 2) CHECK (score BETWEEN 0 AND 100),
  assessment_type TEXT NOT NULL DEFAULT 'quiz'
    CHECK (assessment_type IN ('quiz', 'coding_test', 'faculty_review', 'workshop_exam', 'interview')),
  verified_by UUID REFERENCES public.user_profile(id) ON DELETE SET NULL,
  assessed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_skill_assessment_student
  ON public.skill_assessment(student_id, skill_id, assessed_at DESC);

-- 11. Optimization run log (reproducibility & algorithm benchmarking audit trail)
CREATE TABLE IF NOT EXISTS public.optimization_run (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  run_type TEXT NOT NULL CHECK (run_type IN ('student_roadmap', 'institutional_workshop', 'benchmark')),
  algorithm_name TEXT NOT NULL,
  parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
  results_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  execution_time_ms NUMERIC(10, 2) NOT NULL DEFAULT 0,
  triggered_by UUID REFERENCES public.user_profile(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── Analytics SQL Views ─────────────────────────────────────

CREATE OR REPLACE VIEW public.v_workshop_capacity_utilization AS
SELECT
  w.id AS workshop_id,
  w.title,
  w.capacity,
  w.duration_hours,
  w.cost_inr,
  w.status,
  count(we.id) FILTER (WHERE we.status IN ('enrolled', 'completed'))::int AS active_enrollments,
  count(we.id) FILTER (WHERE we.status = 'completed')::int AS completed_count,
  ROUND(
    (count(we.id) FILTER (WHERE we.status IN ('enrolled', 'completed'))::numeric / GREATEST(w.capacity, 1)) * 100,
    1
  ) AS utilization_pct
FROM public.workshop w
LEFT JOIN public.workshop_enrollment we ON we.workshop_id = w.id
GROUP BY w.id;

CREATE OR REPLACE VIEW public.v_skill_unlock_potential AS
SELECT
  s.id AS skill_id,
  s.name AS skill_name,
  s.category,
  count(DISTINCT js.job_id) FILTER (WHERE js.is_mandatory)::int AS mandatory_job_count,
  count(DISTINCT js.job_id) FILTER (WHERE NOT js.is_mandatory)::int AS optional_job_count,
  COALESCE(AVG(js.minimum_proficiency) FILTER (WHERE js.is_mandatory), 0)::numeric(3, 1) AS avg_required_level
FROM public.skill s
LEFT JOIN public.job_skill js ON js.skill_id = s.id
LEFT JOIN public.job j ON j.id = js.job_id AND j.status = 'published'
GROUP BY s.id;

CREATE OR REPLACE VIEW public.v_student_eligibility_summary AS
SELECT DISTINCT ON (ee.student_id, ee.job_id)
  ee.student_id,
  ee.job_id,
  ee.is_eligible,
  ee.has_hard_blocker,
  ee.estimated_resolution_hours,
  ee.deadline_feasible,
  ee.evaluated_at
FROM public.eligibility_evaluation ee
ORDER BY ee.student_id, ee.job_id, ee.evaluated_at DESC;
