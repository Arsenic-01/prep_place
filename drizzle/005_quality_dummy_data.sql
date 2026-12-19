-- ============================================================
-- PrepPlace Quality Dummy Data Seed (Run in Supabase SQL Editor)
-- Companies: Google, Amazon, NVIDIA, Mastercard, Barclays,
--            Microsoft, Goldman Sachs, Atlassian, Razorpay, Infosys
-- Salaries:  ₹7.5 LPA to ₹60 LPA (mix of < 13 LPA, 15–25 LPA, 35–60 LPA)
-- Includes:  Branches, Skills, Companies, 14 Jobs + Rules + Branches +
--            Skills + Rounds, Placement Drives, 8 Student Personas with
--            Skills & Projects, Interview Question Bank, Learning Resources,
--            Skill Prerequisites, Learning Costs, and Campus Workshops.
-- Completely idempotent (safe to re-run).
-- ============================================================

DO $$
DECLARE
  v_admin UUID;
  v_b_cse INT;
  v_b_it INT;
  v_b_ece INT;

  -- Companies
  c_google INT;
  c_amazon INT;
  c_nvidia INT;
  c_mastercard INT;
  c_barclays INT;
  c_microsoft INT;
  c_goldman INT;
  c_atlassian INT;
  c_razorpay INT;
  c_infosys INT;

  -- Skills
  s_sql INT;
  s_python INT;
  s_cpp INT;
  s_cuda INT;
  s_java INT;
  s_spring INT;
  s_dsa INT;
  s_sysdesign INT;
  s_react INT;
  s_ts INT;
  s_node INT;
  s_rest INT;
  s_docker INT;
  s_k8s INT;
  s_aws INT;
  s_git INT;
  s_ml INT;
  s_dbms INT;
  s_os INT;
  s_cn INT;

  -- Helpers
  j_id INT;
  st_id INT;
  p_id INT;
  w_id INT;
BEGIN
  SELECT id INTO v_admin FROM public.user_profile ORDER BY created_at ASC LIMIT 1;

  -- 1. Branches
  INSERT INTO public.branch (name) VALUES
    ('Computer Engineering'),
    ('Information Technology'),
    ('Electronics & Telecommunication')
  ON CONFLICT (name) DO NOTHING;

  SELECT id INTO v_b_cse FROM public.branch WHERE name = 'Computer Engineering' LIMIT 1;
  SELECT id INTO v_b_it  FROM public.branch WHERE name = 'Information Technology' LIMIT 1;
  SELECT id INTO v_b_ece FROM public.branch WHERE name = 'Electronics & Telecommunication' LIMIT 1;

  -- 2. Skills Catalog (20 core placement skills)
  INSERT INTO public.skill (name, category) VALUES
    ('SQL', 'Database'),
    ('Python', 'Programming'),
    ('C++', 'Programming'),
    ('CUDA', 'GPU / Systems'),
    ('Java', 'Programming'),
    ('Spring Boot', 'Backend'),
    ('Data Structures', 'Core CS'),
    ('System Design', 'Architecture'),
    ('React', 'Frontend'),
    ('TypeScript', 'Frontend'),
    ('Node.js', 'Backend'),
    ('REST APIs', 'Backend'),
    ('Docker', 'DevOps'),
    ('Kubernetes', 'DevOps'),
    ('AWS', 'Cloud'),
    ('Git', 'Tools'),
    ('Machine Learning', 'Data / ML'),
    ('DBMS', 'Core CS'),
    ('Operating Systems', 'Core CS'),
    ('Computer Networks', 'Core CS')
  ON CONFLICT (name) DO NOTHING;

  SELECT id INTO s_sql FROM public.skill WHERE name = 'SQL';
  SELECT id INTO s_python FROM public.skill WHERE name = 'Python';
  SELECT id INTO s_cpp FROM public.skill WHERE name = 'C++';
  SELECT id INTO s_cuda FROM public.skill WHERE name = 'CUDA';
  SELECT id INTO s_java FROM public.skill WHERE name = 'Java';
  SELECT id INTO s_spring FROM public.skill WHERE name = 'Spring Boot';
  SELECT id INTO s_dsa FROM public.skill WHERE name = 'Data Structures';
  SELECT id INTO s_sysdesign FROM public.skill WHERE name = 'System Design';
  SELECT id INTO s_react FROM public.skill WHERE name = 'React';
  SELECT id INTO s_ts FROM public.skill WHERE name = 'TypeScript';
  SELECT id INTO s_node FROM public.skill WHERE name = 'Node.js';
  SELECT id INTO s_rest FROM public.skill WHERE name = 'REST APIs';
  SELECT id INTO s_docker FROM public.skill WHERE name = 'Docker';
  SELECT id INTO s_k8s FROM public.skill WHERE name = 'Kubernetes';
  SELECT id INTO s_aws FROM public.skill WHERE name = 'AWS';
  SELECT id INTO s_git FROM public.skill WHERE name = 'Git';
  SELECT id INTO s_ml FROM public.skill WHERE name = 'Machine Learning';
  SELECT id INTO s_dbms FROM public.skill WHERE name = 'DBMS';
  SELECT id INTO s_os FROM public.skill WHERE name = 'Operating Systems';
  SELECT id INTO s_cn FROM public.skill WHERE name = 'Computer Networks';

  -- 3. Companies
  INSERT INTO public.company (name, industry, website, description, is_active) VALUES
    ('Google', 'Search, Cloud & Systems', 'https://careers.google.com', 'Global technology company building Search, Cloud, Android, and distributed infrastructure.', true),
    ('Amazon', 'Cloud & E-Commerce', 'https://www.amazon.jobs', 'E-commerce, AWS cloud infrastructure, and logistics engineering at global scale.', true),
    ('NVIDIA', 'Semiconductors & GPU Computing', 'https://www.nvidia.com/en-us/about-nvidia/careers/', 'Accelerated computing, GPU architecture, CUDA platforms, and autonomous systems.', true),
    ('Mastercard', 'Payments & Cybersecurity', 'https://careers.mastercard.com', 'Global payments network focused on secure, low-latency financial transactions.', true),
    ('Barclays', 'Investment Banking & FinTech', 'https://home.barclays/careers/', 'Global financial services and Pune technology hub powering banking platforms.', true),
    ('Microsoft', 'Cloud & Developer Platforms', 'https://careers.microsoft.com', 'Enterprise software, Azure cloud, GitHub, and productivity engineering.', true),
    ('Goldman Sachs', 'Finance & Quantitative Engineering', 'https://www.goldmansachs.com/careers', 'Investment banking, trading platforms, and risk engineering systems.', true),
    ('Atlassian', 'Developer Collaboration', 'https://www.atlassian.com/company/careers', 'Maker of Jira, Confluence, and Bitbucket for software teams worldwide.', true),
    ('Razorpay', 'FinTech & Payments', 'https://razorpay.com/jobs/', 'Full-stack payment gateway and business banking platform in India.', true),
    ('Infosys', 'IT Services & Consulting', 'https://www.infosys.com/careers/', 'Digital transformation, cloud migration, and enterprise engineering services.', true)
  ON CONFLICT (name) DO NOTHING;

  SELECT id INTO c_google FROM public.company WHERE name = 'Google';
  SELECT id INTO c_amazon FROM public.company WHERE name = 'Amazon';
  SELECT id INTO c_nvidia FROM public.company WHERE name = 'NVIDIA';
  SELECT id INTO c_mastercard FROM public.company WHERE name = 'Mastercard';
  SELECT id INTO c_barclays FROM public.company WHERE name = 'Barclays';
  SELECT id INTO c_microsoft FROM public.company WHERE name = 'Microsoft';
  SELECT id INTO c_goldman FROM public.company WHERE name = 'Goldman Sachs';
  SELECT id INTO c_atlassian FROM public.company WHERE name = 'Atlassian';
  SELECT id INTO c_razorpay FROM public.company WHERE name = 'Razorpay';
  SELECT id INTO c_infosys FROM public.company WHERE name = 'Infosys';

  -- ============================================================
  -- 4. Job Listings (₹7.5 LPA to ₹60 LPA max)
  -- ============================================================

  -- [₹60 LPA] Google — Software Engineer L3 (Systems & Cloud)
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE company_id = c_google AND title = 'Software Engineer (L3)') THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (c_google, 'Software Engineer (L3)',
      'Design, implement, and scale distributed backend services across Google Search and Cloud infrastructure. Strong algorithmic problem solving and system reliability fundamentals required.',
      6000000, now() + interval '35 days', 'published', v_admin, v_admin, now())
    RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 8.20, 80, 80, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_dsa, true, 4), (j_id, s_sysdesign, true, 3), (j_id, s_cpp, true, 3), (j_id, s_os, false, 3);
    INSERT INTO public.interview_round (job_id, round_number, name, round_type, instructions, created_by) VALUES
      (j_id, 1, 'Online Coding Challenge', 'online_test', '2 hard graph/DP problems in 90 minutes.', v_admin),
      (j_id, 2, 'Technical Interview 1', 'technical', 'Algorithms, data structures, and runtime complexity.', v_admin),
      (j_id, 3, 'Technical Interview 2', 'technical', 'Large-scale system design and clean coding.', v_admin),
      (j_id, 4, 'Googleyness & Leadership', 'hr', 'Collaboration, ambiguity handling, and past impact.', v_admin);
    INSERT INTO public.placement_drive (company_id, job_id, title, description, drive_date, venue, drive_mode, status, created_by)
    VALUES (c_google, j_id, 'Google University Grad Hiring', 'Online assessment followed by virtual technical panels.', now() + interval '20 days', 'Google Meet / Online Judge', 'online', 'upcoming', v_admin);
  END IF;

  -- [₹55 LPA] NVIDIA — Systems & GPU Software Engineer
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE company_id = c_nvidia AND title = 'GPU Systems Software Engineer') THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (c_nvidia, 'GPU Systems Software Engineer',
      'Optimize CUDA kernels, memory bandwidth, and compiler pipelines for next-generation GPU computing platforms and deep learning runtimes.',
      5500000, now() + interval '38 days', 'published', v_admin, v_admin, now())
    RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 8.00, 75, 75, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it), (j_id, v_b_ece) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_cpp, true, 4), (j_id, s_cuda, true, 3), (j_id, s_os, true, 3), (j_id, s_python, false, 2);
    INSERT INTO public.interview_round (job_id, round_number, name, round_type, instructions, created_by) VALUES
      (j_id, 1, 'C++ & Computer Architecture Test', 'online_test', 'Pointers, concurrency, virtual memory, and OS concepts.', v_admin),
      (j_id, 2, 'Systems & GPU Deep Dive', 'technical', 'Parallel programming, cache locality, and CUDA basics.', v_admin);
    INSERT INTO public.placement_drive (company_id, job_id, title, description, drive_date, venue, drive_mode, status, created_by)
    VALUES (c_nvidia, j_id, 'NVIDIA Accelerated Computing Drive', 'Pre-placement talk and systems assessment.', now() + interval '24 days', 'Seminar Hall A / Hybrid', 'hybrid', 'upcoming', v_admin);
  END IF;

  -- [₹48 LPA] Microsoft — Software Engineer (Azure Core)
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE company_id = c_microsoft AND title = 'Software Engineer — Azure Core') THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (c_microsoft, 'Software Engineer — Azure Core',
      'Build control-plane microservices, container orchestration automation, and observability tooling powering Azure compute regions.',
      4800000, now() + interval '30 days', 'published', v_admin, v_admin, now())
    RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.80, 75, 75, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_dsa, true, 3), (j_id, s_docker, true, 3), (j_id, s_k8s, true, 2), (j_id, s_aws, false, 2);
  END IF;

  -- [₹42 LPA] Amazon — SDE I (Backend & Distributed Systems)
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE company_id = c_amazon AND title = 'SDE I — Backend Systems') THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (c_amazon, 'SDE I — Backend Systems',
      'Own end-to-end fulfillment and AWS service features from design docs to production monitoring. Strong focus on ownership, clean OOP, and scalable APIs.',
      4200000, now() + interval '26 days', 'published', v_admin, v_admin, now())
    RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.50, 75, 75, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it), (j_id, v_b_ece) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_dsa, true, 3), (j_id, s_java, true, 3), (j_id, s_aws, true, 2), (j_id, s_sysdesign, false, 2);
    INSERT INTO public.interview_round (job_id, round_number, name, round_type, instructions, created_by) VALUES
      (j_id, 1, 'Amazon Online Assessment', 'online_test', '2 coding questions + work simulation & leadership principles.', v_admin),
      (j_id, 2, 'DSA & LLD Loop', 'technical', 'Trees/graphs + object-oriented design.', v_admin),
      (j_id, 3, 'Bar Raiser & LP Round', 'hr', 'Amazon Leadership Principles behavioral scenarios.', v_admin);
    INSERT INTO public.placement_drive (company_id, job_id, title, description, drive_date, venue, drive_mode, status, created_by)
    VALUES (c_amazon, j_id, 'Amazon Campus SDE-1 Drive', 'Online assessment followed by 3 virtual loop rounds.', now() + interval '15 days', 'Online Assessment Portal', 'online', 'upcoming', v_admin);
  END IF;

  -- [₹35 LPA] Atlassian — Platform Software Engineer
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE company_id = c_atlassian AND title = 'Platform Software Engineer') THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (c_atlassian, 'Platform Software Engineer',
      'Engineer high-availability APIs and developer workflows across Jira and Confluence cloud infrastructure.',
      3500000, now() + interval '29 days', 'published', v_admin, v_admin, now())
    RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.50, 80, 75, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_java, true, 3), (j_id, s_spring, true, 3), (j_id, s_sql, true, 3), (j_id, s_sysdesign, false, 2);
  END IF;

  -- [₹28 LPA] Goldman Sachs — Engineering Analyst (Risk & Quant Tech)
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE company_id = c_goldman AND title = 'Engineering Analyst') THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (c_goldman, 'Engineering Analyst',
      'Build real-time risk analytics pipelines, regulatory reporting databases, and internal trading tools in Java, Python, and SQL.',
      2800000, now() + interval '23 days', 'published', v_admin, v_admin, now())
    RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.50, 80, 80, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it), (j_id, v_b_ece) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_sql, true, 3), (j_id, s_python, true, 3), (j_id, s_dsa, true, 3), (j_id, s_java, false, 2);
  END IF;

  -- [₹25 LPA] NVIDIA — Deep Learning Data Engineer
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE company_id = c_nvidia AND title = 'Applied ML Engineer') THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (c_nvidia, 'Applied ML Engineer',
      'Develop training data curation pipelines, evaluation harnesses, and Python inference benchmarks for computer vision and NLP models.',
      2500000, now() + interval '32 days', 'published', v_admin, v_admin, now())
    RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.50, 70, 70, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_python, true, 3), (j_id, s_sql, true, 3), (j_id, s_ml, true, 3), (j_id, s_docker, false, 2);
  END IF;

  -- [₹22 LPA] Mastercard — Software Engineer (Payments & APIs)
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE company_id = c_mastercard AND title = 'Software Engineer — Payments') THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (c_mastercard, 'Software Engineer — Payments',
      'Build ISO-8583 transaction routing services, fraud-scoring APIs, and Spring Boot microservices at Mastercard Pune Technology Center.',
      2200000, now() + interval '25 days', 'published', v_admin, v_admin, now())
    RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.00, 75, 75, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it), (j_id, v_b_ece) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_java, true, 3), (j_id, s_spring, true, 2), (j_id, s_sql, true, 3), (j_id, s_rest, false, 2);
    INSERT INTO public.interview_round (job_id, round_number, name, round_type, instructions, created_by) VALUES
      (j_id, 1, 'Coding & SQL Assessment', 'online_test', 'Arrays, strings, SQL joins, and REST principles.', v_admin),
      (j_id, 2, 'Java & System Design', 'technical', 'OOP, Spring Boot lifecycle, and database transactions.', v_admin);
    INSERT INTO public.placement_drive (company_id, job_id, title, description, drive_date, venue, drive_mode, status, created_by)
    VALUES (c_mastercard, j_id, 'Mastercard Pune Campus Drive', 'On-campus PPT followed by technical interviews.', now() + interval '12 days', 'Main Auditorium', 'offline', 'upcoming', v_admin);
  END IF;

  -- [₹18 LPA] Razorpay — Full Stack Engineer
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE company_id = c_razorpay AND title = 'Full Stack Product Engineer') THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (c_razorpay, 'Full Stack Product Engineer',
      'Ship merchant checkout dashboards, reporting APIs, and billing workflows across React, TypeScript, Node.js, and PostgreSQL.',
      1800000, now() + interval '27 days', 'published', v_admin, v_admin, now())
    RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.00, 75, 70, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_react, true, 3), (j_id, s_ts, true, 2), (j_id, s_node, true, 3), (j_id, s_sql, true, 2);
  END IF;

  -- [₹12.5 LPA] Barclays — Technology Analyst (Graduate Program)
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE company_id = c_barclays AND title = 'Technology Analyst') THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (c_barclays, 'Technology Analyst',
      'Join Barclays Pune engineering teams delivering resilient core banking services, SQL reporting warehouses, and automated testing pipelines.',
      1250000, now() + interval '19 days', 'published', v_admin, v_admin, now())
    RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 6.80, 70, 70, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it), (j_id, v_b_ece) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_sql, true, 3), (j_id, s_java, true, 2), (j_id, s_dbms, true, 2), (j_id, s_git, false, 2);
    INSERT INTO public.interview_round (job_id, round_number, name, round_type, instructions, created_by) VALUES
      (j_id, 1, 'Aptitude & Coding Test', 'online_test', 'Quant, logical reasoning, SQL queries, and 2 coding tasks.', v_admin),
      (j_id, 2, 'Technical & Values Interview', 'technical', 'DBMS normalization, OOP basics, and RISE values.', v_admin);
    INSERT INTO public.placement_drive (company_id, job_id, title, description, drive_date, venue, drive_mode, status, created_by)
    VALUES (c_barclays, j_id, 'Barclays Graduate Analyst Drive', 'Pre-placement talk and campus screening.', now() + interval '10 days', 'Placement Cell Hall', 'offline', 'upcoming', v_admin);
  END IF;

  -- [₹11 LPA] Amazon — Cloud Support Associate
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE company_id = c_amazon AND title = 'Cloud Support Associate') THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (c_amazon, 'Cloud Support Associate',
      'Troubleshoot networking, Linux OS, and container workloads for AWS enterprise customers worldwide.',
      1100000, now() + interval '21 days', 'published', v_admin, v_admin, now())
    RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 6.50, 65, 65, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it), (j_id, v_b_ece) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_os, true, 2), (j_id, s_cn, true, 2), (j_id, s_aws, true, 2), (j_id, s_docker, false, 2);
  END IF;

  -- [₹9.5 LPA] Infosys — Specialist Programmer
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE company_id = c_infosys AND title = 'Specialist Programmer') THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (c_infosys, 'Specialist Programmer',
      'Full-stack application development, API integration, and SQL optimization for global enterprise clients.',
      950000, now() + interval '17 days', 'published', v_admin, v_admin, now())
    RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 6.50, 65, 65, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it), (j_id, v_b_ece) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_sql, true, 2), (j_id, s_python, true, 2), (j_id, s_git, false, 2);
  END IF;

  -- [₹7.5 LPA] Mastercard — Data Operations Analyst
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE company_id = c_mastercard AND title = 'Data Operations Analyst') THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (c_mastercard, 'Data Operations Analyst',
      'Maintain transaction data quality pipelines, run SQL reconciliation reports, and automate monitoring dashboards using Python.',
      750000, now() + interval '20 days', 'published', v_admin, v_admin, now())
    RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 6.00, 60, 60, 1);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it), (j_id, v_b_ece) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_sql, true, 2), (j_id, s_python, true, 2);
  END IF;

  -- [₹16 LPA] Barclays — Cloud & DevOps Engineer (Docker + AWS + SQL)
  IF NOT EXISTS (SELECT 1 FROM public.job WHERE company_id = c_barclays AND title = 'Cloud & DevOps Engineer') THEN
    INSERT INTO public.job (company_id, title, description, ctc, deadline, status, created_by, approved_by, published_at)
    VALUES (c_barclays, 'Cloud & DevOps Engineer',
      'Automate containerized CI/CD deployments, Kubernetes cluster health, and database migration tooling across regulated cloud zones.',
      1600000, now() + interval '28 days', 'published', v_admin, v_admin, now())
    RETURNING id INTO j_id;
    INSERT INTO public.eligibility_rules (job_id, min_cgpa, min_tenth_pct, min_twelfth_pct, max_backlogs) VALUES (j_id, 7.00, 70, 70, 0);
    INSERT INTO public.job_branch (job_id, branch_id) VALUES (j_id, v_b_cse), (j_id, v_b_it) ON CONFLICT DO NOTHING;
    INSERT INTO public.job_skill (job_id, skill_id, is_mandatory, minimum_proficiency) VALUES
      (j_id, s_docker, true, 3), (j_id, s_k8s, true, 2), (j_id, s_aws, true, 3), (j_id, s_git, true, 2);
  END IF;

  -- ============================================================
  -- 5. Realistic Dummy Student Personas + Skills + Projects
  -- ============================================================

  -- Student 1: Top Priority (high CGPA, strong 10th/12th, rich skills & 3 projects)
  INSERT INTO public.student (email, name, branch_id, graduation_year, cgpa, tenth_pct, twelfth_pct, backlogs)
  VALUES ('aarav.sharma@prepplace.edu', 'Aarav Sharma', v_b_cse, 2026, 9.18, 95.4, 94.2, 0)
  ON CONFLICT (email) DO NOTHING;
  SELECT id INTO st_id FROM public.student WHERE email = 'aarav.sharma@prepplace.edu';
  INSERT INTO public.student_skill (student_id, skill_id, proficiency, source) VALUES
    (st_id, s_dsa, 5, 'manual'), (st_id, s_sysdesign, 4, 'manual'), (st_id, s_cpp, 4, 'manual'),
    (st_id, s_java, 4, 'manual'), (st_id, s_spring, 3, 'manual'), (st_id, s_sql, 4, 'manual'),
    (st_id, s_python, 4, 'manual'), (st_id, s_docker, 3, 'manual'), (st_id, s_k8s, 3, 'manual'),
    (st_id, s_aws, 3, 'manual'), (st_id, s_git, 5, 'manual'), (st_id, s_os, 4, 'manual')
  ON CONFLICT DO NOTHING;
  IF NOT EXISTS (SELECT 1 FROM public.project WHERE student_id = st_id AND title = 'Distributed Task Queue') THEN
    INSERT INTO public.project (student_id, title, description)
    VALUES (st_id, 'Distributed Task Queue', 'Built a fault-tolerant job scheduler in C++, Docker, and PostgreSQL handling 10k jobs/min.')
    RETURNING id INTO p_id;
    INSERT INTO public.project_skill (project_id, skill_id) VALUES (p_id, s_cpp), (p_id, s_docker), (p_id, s_sql) ON CONFLICT DO NOTHING;
  END IF;

  -- Student 2: Fair-Chance Candidate (lower 10th = 67%, strong 12th = 91%, CGPA 8.75, strong projects!)
  INSERT INTO public.student (email, name, branch_id, graduation_year, cgpa, tenth_pct, twelfth_pct, backlogs)
  VALUES ('priya.patel@prepplace.edu', 'Priya Patel', v_b_cse, 2026, 8.75, 67.0, 91.2, 0)
  ON CONFLICT (email) DO NOTHING;
  SELECT id INTO st_id FROM public.student WHERE email = 'priya.patel@prepplace.edu';
  INSERT INTO public.student_skill (student_id, skill_id, proficiency, source) VALUES
    (st_id, s_react, 4, 'manual'), (st_id, s_ts, 4, 'manual'), (st_id, s_node, 4, 'manual'),
    (st_id, s_sql, 4, 'manual'), (st_id, s_python, 4, 'manual'), (st_id, s_rest, 4, 'manual'),
    (st_id, s_docker, 3, 'manual'), (st_id, s_git, 4, 'manual'), (st_id, s_ml, 3, 'manual')
  ON CONFLICT DO NOTHING;
  IF NOT EXISTS (SELECT 1 FROM public.project WHERE student_id = st_id AND title = 'Real-Time Fraud Dashboard') THEN
    INSERT INTO public.project (student_id, title, description)
    VALUES (st_id, 'Real-Time Fraud Dashboard', 'Full-stack payments anomaly monitor using React, TypeScript, Node.js, SQL, and Python ML scoring.')
    RETURNING id INTO p_id;
    INSERT INTO public.project_skill (project_id, skill_id) VALUES (p_id, s_react), (p_id, s_ts), (p_id, s_node), (p_id, s_sql), (p_id, s_python) ON CONFLICT DO NOTHING;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.project WHERE student_id = st_id AND title = 'Containerized API Gateway') THEN
    INSERT INTO public.project (student_id, title, description)
    VALUES (st_id, 'Containerized API Gateway', 'Rate-limited REST API gateway deployed with Docker and PostgreSQL logging.')
    RETURNING id INTO p_id;
    INSERT INTO public.project_skill (project_id, skill_id) VALUES (p_id, s_rest), (p_id, s_docker), (p_id, s_sql) ON CONFLICT DO NOTHING;
  END IF;

  -- Student 3: Complementary Skill Gap Persona (needs SQL + Python to unlock multiple roles!)
  INSERT INTO public.student (email, name, branch_id, graduation_year, cgpa, tenth_pct, twelfth_pct, backlogs)
  VALUES ('rohan.deshmukh@prepplace.edu', 'Rohan Deshmukh', v_b_it, 2026, 7.85, 82.0, 81.5, 0)
  ON CONFLICT (email) DO NOTHING;
  SELECT id INTO st_id FROM public.student WHERE email = 'rohan.deshmukh@prepplace.edu';
  INSERT INTO public.student_skill (student_id, skill_id, proficiency, source) VALUES
    (st_id, s_git, 3, 'manual'), (st_id, s_dbms, 2, 'manual'), (st_id, s_java, 2, 'manual')
  ON CONFLICT DO NOTHING;

  -- Student 4: IT Frontend Builder missing SQL & Node
  INSERT INTO public.student (email, name, branch_id, graduation_year, cgpa, tenth_pct, twelfth_pct, backlogs)
  VALUES ('ananya.kulkarni@prepplace.edu', 'Ananya Kulkarni', v_b_it, 2026, 8.10, 86.0, 84.0, 0)
  ON CONFLICT (email) DO NOTHING;
  SELECT id INTO st_id FROM public.student WHERE email = 'ananya.kulkarni@prepplace.edu';
  INSERT INTO public.student_skill (student_id, skill_id, proficiency, source) VALUES
    (st_id, s_react, 4, 'manual'), (st_id, s_ts, 3, 'manual'), (st_id, s_git, 4, 'manual'), (st_id, s_rest, 3, 'manual')
  ON CONFLICT DO NOTHING;

  -- Student 5: ECE Systems Candidate (NVIDIA / Cloud focus)
  INSERT INTO public.student (email, name, branch_id, graduation_year, cgpa, tenth_pct, twelfth_pct, backlogs)
  VALUES ('kabir.verma@prepplace.edu', 'Kabir Verma', v_b_ece, 2026, 8.40, 88.0, 87.5, 0)
  ON CONFLICT (email) DO NOTHING;
  SELECT id INTO st_id FROM public.student WHERE email = 'kabir.verma@prepplace.edu';
  INSERT INTO public.student_skill (student_id, skill_id, proficiency, source) VALUES
    (st_id, s_cpp, 4, 'manual'), (st_id, s_os, 3, 'manual'), (st_id, s_cn, 3, 'manual'), (st_id, s_python, 3, 'manual')
  ON CONFLICT DO NOTHING;

  -- Student 6: Academic Hard-Blocker Persona (6.2 CGPA, 1 active backlog)
  INSERT INTO public.student (email, name, branch_id, graduation_year, cgpa, tenth_pct, twelfth_pct, backlogs)
  VALUES ('siddharth.nair@prepplace.edu', 'Siddharth Nair', v_b_ece, 2026, 6.20, 68.0, 70.0, 1)
  ON CONFLICT (email) DO NOTHING;
  SELECT id INTO st_id FROM public.student WHERE email = 'siddharth.nair@prepplace.edu';
  INSERT INTO public.student_skill (student_id, skill_id, proficiency, source) VALUES
    (st_id, s_sql, 2, 'manual'), (st_id, s_python, 2, 'manual'), (st_id, s_git, 3, 'manual')
  ON CONFLICT DO NOTHING;

  -- ============================================================
  -- 6. Curated Learning Resources
  -- ============================================================
  IF NOT EXISTS (SELECT 1 FROM public.learning_resource WHERE title = 'PostgreSQL & SQL Window Functions Deep Dive') THEN
    INSERT INTO public.learning_resource (skill_id, title, resource_type, url, difficulty, estimated_hours) VALUES
      (s_sql, 'PostgreSQL & SQL Window Functions Deep Dive', 'video', 'https://www.postgresql.org/docs/current/tutorial-window.html', 'intermediate', 6),
      (s_python, 'Python for Data & Backend Interviews', 'article', 'https://docs.python.org/3/tutorial/', 'beginner', 10),
      (s_dsa, 'NeetCode DSA Roadmap', 'practice', 'https://neetcode.io/roadmap', 'intermediate', 20),
      (s_docker, 'Docker Official Getting Started Guide', 'article', 'https://docs.docker.com/get-started/', 'beginner', 8),
      (s_k8s, 'Kubernetes Basics Interactive Tutorial', 'article', 'https://kubernetes.io/docs/tutorials/kubernetes-basics/', 'intermediate', 10),
      (s_sysdesign, 'System Design Primer (Open Source)', 'article', 'https://github.com/donnemartin/system-design-primer', 'advanced', 16),
      (s_cuda, 'NVIDIA CUDA C++ Programming Guide', 'article', 'https://docs.nvidia.com/cuda/cuda-c-programming-guide/', 'advanced', 18),
      (s_spring, 'Spring Boot Quickstart & REST APIs', 'article', 'https://spring.io/guides', 'intermediate', 10);
  END IF;

  -- ============================================================
  -- 7. Interview Question Bank (if migration 002 applied)
  -- ============================================================
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'interview_experience') THEN
    IF NOT EXISTS (SELECT 1 FROM public.interview_experience WHERE company_id = c_google AND role_title = 'Software Engineer (L3)') THEN
      INSERT INTO public.interview_experience (company_id, role_title, round_type, difficulty, questions, tips) VALUES
        (c_google, 'Software Engineer (L3)', 'technical', 'hard',
          '1. Find shortest path in a grid with at most K obstacle eliminations.\n2. Design a rate limiter supporting sliding window counters across regions.',
          'Think aloud clearly, validate edge cases before coding, and discuss space/time trade-offs.'),
        (c_amazon, 'SDE I — Backend Systems', 'technical', 'medium',
          '1. Rotten oranges (multi-source BFS).\n2. Design a parking lot with vehicle types and payment strategies.\n3. Tell me about a time you disagreed with a teammate (Leadership Principles).',
          'Prepare 4–5 concrete STAR stories mapped to Amazon Leadership Principles.'),
        (c_nvidia, 'GPU Systems Software Engineer', 'technical', 'hard',
          '1. Explain virtual memory page faults and TLB misses.\n2. How does warp divergence impact CUDA kernel throughput?\n3. Implement a thread-safe ring buffer in C++.',
          'Revise OS memory layout, cache coherence, and C++ atomics/move semantics.'),
        (c_mastercard, 'Software Engineer — Payments', 'online_test', 'medium',
          '1. Write a SQL query finding duplicate transactions within 2 minutes for the same card.\n2. Explain ACID isolation levels and idempotency keys in payment APIs.',
          'Know PostgreSQL window functions (LAG/LEAD) and Spring @Transactional rollback rules.'),
        (c_barclays, 'Technology Analyst', 'technical', 'easy',
          '1. Normalize an unnormalized banking table up to 3NF/BCNF.\n2. Difference between clustered and non-clustered indexes.\n3. Reverse linked list in groups of K.',
          'Strong core DBMS and OOP fundamentals matter more than exotic algorithms here.');
    END IF;
  END IF;

  -- ============================================================
  -- 8. Skill Prerequisites, Learning Costs & Workshops (if migration 003 applied)
  -- ============================================================
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'skill_prerequisite') THEN
    INSERT INTO public.skill_prerequisite (skill_id, prerequisite_skill_id, min_required_level) VALUES
      (s_cuda, s_cpp, 3),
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
      (s_cpp, 0, 3, 16, 'curated'),
      (s_cuda, 0, 3, 20, 'curated'),
      (s_java, 0, 3, 14, 'curated'),
      (s_spring, 0, 3, 12, 'curated'),
      (s_dsa, 0, 3, 20, 'curated'),
      (s_sysdesign, 0, 3, 16, 'curated'),
      (s_react, 0, 3, 14, 'curated'),
      (s_ts, 0, 3, 8, 'curated'),
      (s_node, 0, 3, 10, 'curated'),
      (s_rest, 0, 3, 8, 'curated'),
      (s_docker, 0, 3, 10, 'curated'),
      (s_k8s, 0, 3, 14, 'curated'),
      (s_aws, 0, 3, 12, 'curated'),
      (s_git, 0, 2, 4, 'curated'),
      (s_ml, 0, 3, 18, 'curated'),
      (s_dbms, 0, 3, 10, 'curated'),
      (s_os, 0, 3, 12, 'curated'),
      (s_cn, 0, 3, 10, 'curated')
    ON CONFLICT DO NOTHING;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'workshop') THEN
    IF NOT EXISTS (SELECT 1 FROM public.workshop WHERE title = 'SQL & Query Optimization Bootcamp') THEN
      INSERT INTO public.workshop (title, description, instructor, duration_hours, capacity, cost_inr, scheduled_start, scheduled_end, status, created_by)
      VALUES ('SQL & Query Optimization Bootcamp', 'Hands-on joins, window functions, indexing, and execution plans.', 'Prof. A. Kulkarni', 6, 40, 8000, now() + interval '5 days', now() + interval '6 days', 'open', v_admin)
      RETURNING id INTO w_id;
      INSERT INTO public.workshop_skill (workshop_id, skill_id, target_level) VALUES (w_id, s_sql, 3) ON CONFLICT DO NOTHING;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.workshop WHERE title = 'Python for Placement & Data Pipelines') THEN
      INSERT INTO public.workshop (title, description, instructor, duration_hours, capacity, cost_inr, scheduled_start, scheduled_end, status, created_by)
      VALUES ('Python for Placement & Data Pipelines', 'Problem solving, pandas data wrangling, and scripting interviews.', 'Prof. M. Joshi', 6, 40, 8000, now() + interval '7 days', now() + interval '8 days', 'open', v_admin)
      RETURNING id INTO w_id;
      INSERT INTO public.workshop_skill (workshop_id, skill_id, target_level) VALUES (w_id, s_python, 3) ON CONFLICT DO NOTHING;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.workshop WHERE title = 'Docker & Kubernetes Hands-On Lab') THEN
      INSERT INTO public.workshop (title, description, instructor, duration_hours, capacity, cost_inr, scheduled_start, scheduled_end, status, created_by)
      VALUES ('Docker & Kubernetes Hands-On Lab', 'Containerization, compose stacks, deployments, and cloud basics.', 'Industry Guest Mentor', 8, 30, 12000, now() + interval '9 days', now() + interval '10 days', 'open', v_admin)
      RETURNING id INTO w_id;
      INSERT INTO public.workshop_skill (workshop_id, skill_id, target_level) VALUES (w_id, s_docker, 3), (w_id, s_k8s, 2) ON CONFLICT DO NOTHING;
    END IF;
  END IF;
END $$;
