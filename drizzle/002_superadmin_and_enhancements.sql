-- PrepPlace Migration 002:
--   1. Allow 'super_admin' role in user_role_role_name_check
--   2. DB-driven placement_policy table
--   3. Company-wise interview_experience question bank table
--   4. PostgreSQL AFTER UPDATE trigger on application -> application_status_history
-- Run in Supabase SQL Editor.

-- 1. Extend user_role CHECK constraint to include super_admin
ALTER TABLE public.user_role
  DROP CONSTRAINT IF EXISTS user_role_role_name_check;
ALTER TABLE public.user_role
  ADD CONSTRAINT user_role_role_name_check
  CHECK (role_name IN ('student', 'placement_admin', 'recruiter', 'super_admin'));

-- 2. DB-driven placement policy (configurable by TPO / Super Admin)
CREATE TABLE IF NOT EXISTS public.placement_policy (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  min_ctc_multiplier NUMERIC(4, 2) NOT NULL DEFAULT 1.00
    CHECK (min_ctc_multiplier >= 1.00 AND min_ctc_multiplier <= 10.00),
  max_accepted_offers SMALLINT NOT NULL DEFAULT 2
    CHECK (max_accepted_offers >= 1 AND max_accepted_offers <= 10),
  allow_same_ctc_upgrade BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_by UUID REFERENCES public.user_profile(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.placement_policy (name, min_ctc_multiplier, max_accepted_offers, allow_same_ctc_upgrade, is_active)
VALUES ('Default Campus Policy', 1.00, 2, true, true)
ON CONFLICT (name) DO NOTHING;

-- 3. Company-wise interview question bank
CREATE TABLE IF NOT EXISTS public.interview_experience (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES public.company(id) ON DELETE CASCADE,
  student_id INTEGER REFERENCES public.student(id) ON DELETE SET NULL,
  role_title TEXT NOT NULL,
  round_type TEXT NOT NULL DEFAULT 'technical'
    CHECK (round_type IN ('online_test', 'technical', 'hr', 'group_discussion', 'other')),
  difficulty TEXT NOT NULL DEFAULT 'medium'
    CHECK (difficulty IN ('easy', 'medium', 'hard')),
  questions TEXT NOT NULL,
  tips TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_interview_experience_company_id
  ON public.interview_experience(company_id);

-- 4. PostgreSQL AFTER UPDATE trigger: auto-audit application.status changes
-- Even direct SQL UPDATEs on public.application will now record history automatically.
CREATE OR REPLACE FUNCTION public.log_application_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.application_status_history (
      application_id,
      old_status,
      new_status,
      changed_by,
      note
    )
    VALUES (
      NEW.id,
      OLD.status,
      NEW.status,
      NULL,
      'Logged automatically by PostgreSQL trigger'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_application_status_audit ON public.application;
CREATE TRIGGER trg_application_status_audit
AFTER UPDATE OF status ON public.application
FOR EACH ROW
EXECUTE FUNCTION public.log_application_status_change();

-- Example: promote an Auth user to super_admin (replace email after creating user in Supabase Auth)
-- INSERT INTO public.user_profile (id, display_name)
-- SELECT id, 'Super Admin' FROM auth.users WHERE email = 'superadmin@prepplace.edu'
-- ON CONFLICT (id) DO NOTHING;
-- INSERT INTO public.user_role (user_id, role_name)
-- SELECT id, 'super_admin' FROM auth.users WHERE email = 'superadmin@prepplace.edu'
-- ON CONFLICT (user_id, role_name) DO NOTHING;
