-- PrepPlace Advanced DBMS & Closed-Loop Prep Migration
-- Run in Supabase SQL Editor

-- 1. Closed-loop YouTube preparation interaction tracking
CREATE TABLE IF NOT EXISTS public.prep_interaction (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES public.student(id) ON DELETE CASCADE,
  video_id TEXT NOT NULL,
  video_title TEXT NOT NULL,
  video_url TEXT NOT NULL,
  channel TEXT,
  topic TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'watched'
    CHECK (status IN ('watched', 'helpful', 'cleared_round')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, video_id)
);

CREATE INDEX IF NOT EXISTS idx_prep_interaction_student_id
  ON public.prep_interaction(student_id);
CREATE INDEX IF NOT EXISTS idx_prep_interaction_topic_status
  ON public.prep_interaction(topic, status);

-- 2. SQL View: Branch-wise placement summary for TPO analytics
CREATE OR REPLACE VIEW public.branch_placement_summary AS
SELECT
  b.id AS branch_id,
  b.name AS branch_name,
  COUNT(DISTINCT s.id) AS total_students,
  COUNT(DISTINCT CASE WHEN a.status = 'hired' THEN s.id END) AS placed_students,
  COUNT(DISTINCT a.id) AS total_applications,
  ROUND(AVG(CASE WHEN o.status = 'accepted' THEN o.annual_ctc END), 2) AS avg_accepted_ctc,
  MAX(CASE WHEN o.status = 'accepted' THEN o.annual_ctc END) AS max_accepted_ctc
FROM public.branch b
LEFT JOIN public.student s ON s.branch_id = b.id
LEFT JOIN public.application a ON a.student_id = s.id
LEFT JOIN public.offer o ON o.application_id = a.id
GROUP BY b.id, b.name;

-- 3. Optional: enable pgvector for semantic embedding queries inside PostgreSQL
-- CREATE EXTENSION IF NOT EXISTS vector;
