-- PrepPlace Realistic Campus Placement Seed Data (Run in Supabase SQL Editor)
-- Adds real-looking partner companies, 10 published roles with complementary
-- mandatory skills, academic cutoffs, branches, interview rounds, drives,
-- prerequisites, learning costs, and campus workshops.
-- Completely idempotent (uses ON CONFLICT / NOT EXISTS checks).

DO $$
DECLARE
  v_admin UUID;
  v_b_cse INT;
  v_b_it INT;
  v_b_ece INT;

  -- Company IDs
  c_razorpay INT;
  c_atlassian INT;
  c_phonepe INT;
  c_flipkart INT;
  c_postman INT;
  c_zoho INT;
  c_adobe INT;
  c_cred INT;

  -- Job IDs
  j_id INT;

  -- Helper variables for skills
  s_sql INT;
  s_python INT;
  s_dsa INT;
  s_react INT;
  s_ts INT;
  s_node INT;
  s_docker INT;
  s_k8s INT;
  s_aws INT;
  s_sysdesign INT;
  s_git INT;
  s_rest INT;
  s_ml INT;
  s_dbms INT;
  s_os INT;
  s_cn INT;
  s_java INT;
  s_spring INT;
BEGIN
  -- Pick any admin/recruiter/profile as created_by
  SELECT id INTO v_admin FROM public.user_profile ORDER BY created_at ASC LIMIT 1;

  -- Ensure core branches exist
  INSERT INTO public.branch (name) VALUES ('Computer Engineering'), ('Information Technology'), ('Electronics & Telecommunication')
  ON CONFLICT (name) DO NOTHING;

  SELECT id INTO v_b_cse FROM public.branch WHERE name ILIKE '%Computer%' LIMIT 1;
  SELECT id INTO v_b_it  FROM public.branch WHERE name ILIKE '%Information%' LIMIT 1;
  SELECT id INTO v_b_ece FROM public.branch WHERE name ILIKE '%Electron%' LIMIT 1;
  IF v_b_cse IS NULL THEN SELECT id INTO v_b_cse FROM public.branch ORDER BY id LIMIT 1; END IF;
  IF v_b_it  IS NULL THEN v_b_it := v_b_cse; END IF;
  IF v_b_ece IS NULL THEN v_b_ece := v_b_cse; END IF;

  -- Ensure rich skill catalog exists
  INSERT INTO public.skill (name, category) VALUES
    ('SQL', 'Database'),
    ('Python', 'Programming'),
    ('Data Structures', 'Core CS'),
    ('React', 'Frontend'),
    ('TypeScript', 'Frontend'),
    ('Node.js', 'Backend'),
    ('Docker', 'DevOps'),
    ('Kubernetes', 'DevOps'),
    ('AWS', 'Cloud'),
    ('System Design', 'Architecture'),
    ('Git', 'Tools'),
    ('REST APIs', 'Backend'),
    ('Machine Learning', 'AI/Data'),
    ('DBMS', 'Core CS'),
    ('Operating Systems', 'Core CS'),
    ('Computer Networks', 'Core CS'),
    ('Java', 'Programming'),
    ('Spring Boot', 'Backend')
  ON CONFLICT (name) DO NOTHING;

  SELECT id INTO s_sql FROM public.skill WHERE name = 'SQL';
  SELECT id INTO s_python FROM public.skill WHERE name = 'Python';
  SELECT id INTO s_dsa FROM public.skill WHERE name = 'Data Structures';
  SELECT id INTO s_react FROM public.skill WHERE name = 'React';
  SELECT id INTO s_ts FROM public.skill WHERE name = 'TypeScript';
  SELECT id INTO s_node FROM public.skill WHERE name = 'Node.js';
  SELECT id INTO s_docker FROM public.skill WHERE name = 'Docker';
  SELECT id INTO s_k8s FROM public.skill WHERE name = 'Kubernetes';
  SELECT id INTO s_aws FROM public.skill WHERE name = 'AWS';
  SELECT id INTO s_sysdesign FROM public.skill WHERE name = 'System Design';
  SELECT id INTO s_git FROM public.skill WHERE name = 'Git';
  SELECT id INTO s_rest FROM public.skill WHERE name = 'REST APIs';
  SELECT id INTO s_ml FROM public.skill WHERE name = 'Machine Learning';
  SELECT id INTO s_dbms FROM public.skill WHERE name = 'DBMS';
  SELECT id INTO s_os FROM public.skill WHERE name = 'Operating Systems';
  SELECT id INTO s_cn FROM public.skill WHERE name = 'Computer Networks';
  SELECT id INTO s_java FROM public.skill WHERE name = 'Java';
  SELECT id INTO s_spring FROM public.skill WHERE name = 'Spring Boot';

  -- Insert realistic companies
  INSERT INTO public.company (name, industry, website, description, is_active) VALUES
    ('Razorpay', 'FinTech & Payments', 'https://razorpay.com', 'Full-stack payments and banking platform powering Indian businesses.', true),
    ('Atlassian', 'Developer Software', 'https://www.atlassian.com', 'Collaboration and productivity software including Jira and Confluence.', true),
    ('PhonePe', 'Digital Payments', 'https://www.phonepe.com', 'High-throughput UPI, lending, and insurance platform serving 500M+ users.', true),
    ('Flipkart', 'E-Commerce', 'https://www.flipkart.com', 'India''s leading e-commerce and supply chain engineering organization.', true),
    ('Postman', 'API Platform', 'https://www.postman.com', 'Global API development, testing, and collaboration platform.', true),
    ('Zoho', 'Enterprise SaaS', 'https://www.zoho.com', 'Cloud business suite built across web, mobile, and infrastructure teams.', true),
    ('Adobe', 'Creative & Cloud Software', 'https://www.adobe.com', 'Digital media, experience cloud, and document engineering.', true),
    ('CRED', 'Consumer FinTech', 'https://cred.club', 'High-trust financial products and design-forward consumer engineering.', true)
  ON CONFLICT (name) DO NOTHING;

  SELECT id INTO c_razorpay  FROM public.company WHERE name = 'Razorpay';
  SELECT id INTO c_atlassian FROM public.company WHERE name = 'Atlassian';
  SELECT id INTO c_phonepe   FROM public.company WHERE name = 'PhonePe';
  SELECT id INTO c_flipkart  FROM public.company WHERE name = 'Flipkart';
  SELECT id INTO c_postman   FROM public.company WHERE name = 'Postman';
  SELECT id INTO c_zoho      FROM public.company WHERE name = 'Zoho';
  SELECT id INTO c_adobe     FROM public.company WHERE name = 'Adobe';
  SELECT id INTO c_cred      FROM public.company WHERE name = 'CRED';

  -- 1. Razorpay — Backend Software Engineer (₹18 LPA) — SQL + REST APIs + Node.js
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE title = 'Backend Software Engineer' AND company_id = c_razorpay) THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (
      c_razorpay,
      'Backend Software Engineer',
      'Build resilient payment settlement APIs, webhook retry pipelines, and high-concurrency merchant dashboards. Work closely with risk and banking platform engineers.',
      1800000, now() + interval '28 days', 'published', v_admin, v_admin, now()
    ) RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.50, 75, 75, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_sql, true, 3),
      (j_id, s_rest, true, 3),
      (j_id, s_node, true, 3),
      (j_id, s_docker, false, 2);
    INSERT INTO public.interview_round (job_id, round_number, name, round_type, instructions, created_by) VALUES
      (j_id, 1, 'Online Coding Assessment', 'online_test', '2 DSA medium-hard problems + 10 SQL/DBMS MCQs (90 mins).', v_admin),
      (j_id, 2, 'Backend Machine Coding', 'technical', 'Design and implement a minimal REST payment service with clean DB schema.', v_admin),
      (j_id, 3, 'Hiring Manager & HR', 'hr', 'Engineering ownership, past projects, and culture fit.', v_admin);
    INSERT INTO public.placement_drive (company_id, job_id, title, description, drive_date, venue, drive_mode, status, created_by)
    VALUES (c_razorpay, j_id, 'Razorpay Campus Hiring Drive', 'Pre-placement talk followed by online coding test.', now() + interval '14 days', 'Main Auditorium / Zoom', 'hybrid', 'upcoming', v_admin);
  END IF;

  -- 2. Atlassian — Software Engineer (Grad) (₹24 LPA) — DSA + System Design + Java
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE title = 'Software Engineer (Grad)' AND company_id = c_atlassian) THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (
      c_atlassian,
      'Software Engineer (Grad)',
      'Join Jira or Confluence core platform teams to design distributed collaboration features used by millions of engineering teams worldwide.',
      2400000, now() + interval '35 days', 'published', v_admin, v_admin, now()
    ) RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 8.00, 80, 80, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_dsa, true, 4),
      (j_id, s_sysdesign, true, 3),
      (j_id, s_java, true, 3),
      (j_id, s_git, false, 2);
    INSERT INTO public.interview_round (job_id, round_number, name, round_type, instructions, created_by) VALUES
      (j_id, 1, 'Coding & Problem Solving', 'online_test', 'Data structures, graph traversal, and complexity analysis.', v_admin),
      (j_id, 2, 'Code Design Round', 'technical', 'OOP design, modularity, edge cases, and unit testability.', v_admin),
      (j_id, 3, 'Values Interview', 'hr', 'Teamwork, communication, and Atlassian values.', v_admin);
  END IF;

  -- 3. PhonePe — Data Analyst (₹11 LPA) — SQL + Python
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE title = 'Data Analyst' AND company_id = c_phonepe) THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (
      c_phonepe,
      'Data Analyst',
      'Analyze transaction funnels, merchant retention cohorts, and fraud indicators across UPI and lending products using SQL and Python.',
      1100000, now() + interval '21 days', 'published', v_admin, v_admin, now()
    ) RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.00, 70, 70, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it), (j_id, v_b_ece) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_sql, true, 3),
      (j_id, s_python, true, 3),
      (j_id, s_dbms, false, 2);
    INSERT INTO public.interview_round (job_id, round_number, name, round_type, instructions, created_by) VALUES
      (j_id, 1, 'SQL & Aptitude Test', 'online_test', 'Joins, window functions, CTEs, and probability questions.', v_admin),
      (j_id, 2, 'Case Study & Python', 'technical', 'Real-world funnel drop analysis using Python notebooks.', v_admin);
  END IF;

  -- 4. Flipkart — ML Engineer Intern/FTE (₹19 LPA) — SQL + Python + Machine Learning
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE title = 'Machine Learning Engineer' AND company_id = c_flipkart) THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (
      c_flipkart,
      'Machine Learning Engineer',
      'Build search ranking, demand forecasting, and recommendation pipelines over large-scale e-commerce clickstream datasets.',
      1900000, now() + interval '30 days', 'published', v_admin, v_admin, now()
    ) RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.80, 75, 75, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_python, true, 4),
      (j_id, s_sql, true, 3),
      (j_id, s_ml, true, 3),
      (j_id, s_docker, false, 2);
    INSERT INTO public.interview_round (job_id, round_number, name, round_type, instructions, created_by) VALUES
      (j_id, 1, 'ML & Python Assessment', 'online_test', 'Statistics, pandas manipulation, and coding questions.', v_admin),
      (j_id, 2, 'ML Depth Interview', 'technical', 'Feature engineering, evaluation metrics, and project walkthrough.', v_admin);
    INSERT INTO public.placement_drive (company_id, job_id, title, description, drive_date, venue, drive_mode, status, created_by)
    VALUES (c_flipkart, j_id, 'Flipkart Analytics & ML Drive', 'Online screening followed by virtual panel interviews.', now() + interval '19 days', 'Online Assessment Portal', 'online', 'upcoming', v_admin);
  END IF;

  -- 5. Postman — Frontend Engineer (₹16 LPA) — React + TypeScript + REST APIs
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE title = 'Frontend Engineer' AND company_id = c_postman) THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (
      c_postman,
      'Frontend Engineer',
      'Craft fast, accessible API workspace interfaces used daily by 30M+ developers. Focus on performance, state management, and web standards.',
      1600000, now() + interval '26 days', 'published', v_admin, v_admin, now()
    ) RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.00, 70, 70, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it), (j_id, v_b_ece) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_react, true, 3),
      (j_id, s_ts, true, 3),
      (j_id, s_rest, true, 2),
      (j_id, s_git, true, 2);
    INSERT INTO public.interview_round (job_id, round_number, name, round_type, instructions, created_by) VALUES
      (j_id, 1, 'Frontend Task', 'online_test', 'Build a small interactive API explorer component.', v_admin),
      (j_id, 2, 'UI Architecture Round', 'technical', 'React rendering, accessibility, and TypeScript typing.', v_admin);
  END IF;

  -- 6. Zoho — Software Developer (₹8.5 LPA) — Low cutoff, great baseline target
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE title = 'Software Developer' AND company_id = c_zoho) THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (
      c_zoho,
      'Software Developer',
      'Work across full-stack enterprise web products with strong emphasis on core programming, database modeling, and problem-solving fundamentals.',
      850000, now() + interval '18 days', 'published', v_admin, v_admin, now()
    ) RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 6.00, 60, 60, 1);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it), (j_id, v_b_ece) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_sql, true, 2),
      (j_id, s_dbms, true, 2),
      (j_id, s_java, false, 2);
    INSERT INTO public.interview_round (job_id, round_number, name, round_type, instructions, created_by) VALUES
      (j_id, 1, 'Aptitude & C/Java Output', 'online_test', 'Core logic, loops, and SQL queries.', v_admin),
      (j_id, 2, 'Application Development', 'technical', 'Console-based OOP application built in 2 hours.', v_admin);
  END IF;

  -- 7. Adobe — Cloud Platform Engineer (₹21 LPA) — Docker + Kubernetes + AWS
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE title = 'Cloud Platform Engineer' AND company_id = c_adobe) THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (
      c_adobe,
      'Cloud Platform Engineer',
      'Automate container orchestration, CI/CD observability, and multi-region Kubernetes clusters powering Creative Cloud microservices.',
      2100000, now() + interval '32 days', 'published', v_admin, v_admin, now()
    ) RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.50, 75, 75, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_docker, true, 3),
      (j_id, s_k8s, true, 3),
      (j_id, s_aws, true, 3),
      (j_id, s_os, false, 2),
      (j_id, s_cn, false, 2);
    INSERT INTO public.interview_round (job_id, round_number, name, round_type, instructions, created_by) VALUES
      (j_id, 1, 'Systems & Cloud Assessment', 'online_test', 'Linux internals, networking, and container fundamentals.', v_admin),
      (j_id, 2, 'Infrastructure Deep Dive', 'technical', 'Kubernetes scaling, CI/CD pipelines, and AWS networking.', v_admin);
  END IF;

  -- 8. CRED — Backend Engineer (Spring Boot) (₹20 LPA) — Java + Spring Boot + SQL + System Design
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE title = 'Backend Engineer (Java)' AND company_id = c_cred) THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (
      c_cred,
      'Backend Engineer (Java)',
      'Own core credit ledger services, distributed event processing, and ultra-low-latency APIs engineered for reliability and financial accuracy.',
      2000000, now() + interval '24 days', 'published', v_admin, v_admin, now()
    ) RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.50, 75, 75, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_java, true, 3),
      (j_id, s_spring, true, 3),
      (j_id, s_sql, true, 3),
      (j_id, s_sysdesign, false, 2);
    INSERT INTO public.interview_round (job_id, round_number, name, round_type, instructions, created_by) VALUES
      (j_id, 1, 'Coding & SQL Screening', 'online_test', 'Backend logic, concurrency basics, and relational queries.', v_admin),
      (j_id, 2, 'LLD & Spring Architecture', 'technical', 'Transaction handling, idempotency, and DB indexing.', v_admin);
  END IF;

  -- 9. PhonePe — Full Stack Engineer (₹15 LPA) — React + Node.js + SQL + REST APIs
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE title = 'Full Stack Engineer' AND company_id = c_phonepe) THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (
      c_phonepe,
      'Full Stack Engineer',
      'Develop internal operations consoles, merchant onboarding flows, and reporting services end-to-end across React, Node.js, and PostgreSQL.',
      1500000, now() + interval '22 days', 'published', v_admin, v_admin, now()
    ) RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.00, 70, 70, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_react, true, 3),
      (j_id, s_node, true, 3),
      (j_id, s_sql, true, 3),
      (j_id, s_rest, false, 2);
  END IF;

  -- 10. Razorpay — Associate DevOps Engineer (₹13 LPA) — Docker + AWS + Git
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE title = 'Associate DevOps Engineer' AND company_id = c_razorpay) THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (
      c_razorpay,
      'Associate DevOps Engineer',
      'Support deployment automation, infrastructure-as-code, and container security across AWS production environments.',
      1300000, now() + interval '27 days', 'published', v_admin, v_admin, now()
    ) RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 6.50, 65, 65, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it), (j_id, v_b_ece) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_docker, true, 2),
      (j_id, s_aws, true, 2),
      (j_id, s_git, true, 2);
  END IF;

  -- Seed realistic prerequisite graph & learning costs (only if migration 003 applied)
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'skill_prerequisite') THEN
    INSERT INTO public.skill_prerequisite (skill_id, prerequisite_skill_id, min_required_level) VALUES
      (s_k8s, s_docker, 2),
      (s_spring, s_java, 3),
      (s_ml, s_python, 3),
      (s_rest, s_node, 2),
      (s_sysdesign, s_dbms, 2)
    ON CONFLICT DO NOTHING;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'skill_learning_cost') THEN
    INSERT INTO public.skill_learning_cost (skill_id, from_level, to_level, estimated_hours, source) VALUES
      (s_sql, 0, 3, 10, 'curated'),
      (s_python, 0, 3, 14, 'curated'),
      (s_git, 0, 2, 4, 'curated'),
      (s_rest, 0, 3, 8, 'curated'),
      (s_docker, 0, 3, 10, 'curated'),
      (s_k8s, 0, 3, 14, 'curated'),
      (s_aws, 0, 3, 12, 'curated'),
      (s_react, 0, 3, 14, 'curated'),
      (s_ts, 0, 3, 8, 'curated'),
      (s_node, 0, 3, 10, 'curated'),
      (s_java, 0, 3, 14, 'curated'),
      (s_spring, 0, 3, 12, 'curated'),
      (s_sysdesign, 0, 3, 16, 'curated'),
      (s_ml, 0, 3, 18, 'curated')
    ON CONFLICT DO NOTHING;
  END IF;
END $$;
