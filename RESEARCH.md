# From Skill Gaps to Job Eligibility: A Constraint-Based Optimization Approach for Campus Recruitment

## 1. Research Problem & Gap

Traditional campus placement portals and skill-recommendation systems rank missing skills using **frequency** (how many jobs mention a skill), **textual similarity** (TF-IDF / embedding match), or **single-skill greedy coverage**. These heuristics suffer from three practical shortcomings:

1. **Ignoring Hard Restrictions:** Recommending Python to a student with `6.5` CGPA for a role requiring `8.0` CGPA wastes preparation time because the student remains ineligible.
2. **Missing Complementary Skill Combinations:** When Job A requires `{SQL}`, Job B requires `{Python}`, and Jobs C & D require `{SQL, Python}`, single-skill greedy selection evaluates each skill in isolation and misses the synergistic jump from `1 → 4` unlocked jobs.
3. **Ignoring Institutional Constraints:** Colleges have bounded training hours, workshop budgets, seat capacities, and branch fairness goals — and must prioritize students currently eligible for **zero** jobs.

**Research Question:** Given limited student learning time and institutional training resources, how can a placement platform maximize the number of students who become eligible for recruitment opportunities while satisfying academic, skill, prerequisite, deadline, capacity, and placement policy constraints?

---

## 2. Proposed Methodology & Architecture

PrepPlace extends its existing Next.js 16 + Drizzle ORM + Supabase PostgreSQL system with three interconnected modules:

1. **Module 1 — Explainable Eligibility Engine (`lib/eligibility.ts`)**
   - Classifies every failed student-job constraint into 7 types: `actionable_skill_gap`, `academic_restriction`, `branch_restriction`, `placement_policy_restriction`, `deadline_restriction`, `prerequisite_restriction`, and `missing_information`.
   - Suppresses skill recommendations when a non-resolvable hard restriction blocks the job.
   - Separates **already hired/accepted** jobs from policy-blocked jobs so accepted roles never appear as `Not Eligible`.
   - Computes minimal prerequisite-closed improvement sets, estimated preparation hours, and deadline feasibility.

2. **Module 2 — Minimum Skill Acquisition Optimizer (`lib/learning-optimizer.ts` + optional `ml_service/optimizer.py`)**
   - Uses **Exact Branch-and-Bound** (for ≤18 candidate skills) with a **synergy-aware greedy fallback** for larger instances, plus an optional Google OR-Tools CP-SAT formulation (`ml_service/optimizer.py`).
   - Enforces prerequisite DAG ordering via Kahn's topological sort, deadline feasibility, budget limits, academic/branch cutoffs, and placement policy rules.
   - Supports **Maximum Eligible Jobs** (`weight = 1`) and **Salary-Weighted CTC** objectives, with secondary tie-break minimizing total learning hours.
   - Explicitly separates **projected eligibility** from **verified eligibility** (watching videos does not auto-verify skills).

3. **Module 3 — Institutional Workshop Optimizer (`lib/cohort-optimizer.ts`)**
   - Retains K-Means cohort clustering and Greedy Weighted Set Cover as baselines.
   - Adds `optimizeWorkshopsConstraintBased()` supporting complementary workshop pairs, 2-opt swap refinement, training budgets, total hours, seat capacity limits, branch fairness disparity reporting, and priority enrollment for zero-eligible students.

---

## 3. Mathematical Formulation (Module 2)

Let $S$ be candidate missing skills (with learning hours $h_s$ and prerequisite set $P(s)$), and $J$ be jobs passing academic, branch, and placement policy constraints (with weight $w_j$, mandatory skill closure $R_j \subseteq S$, and available hours before deadline $D_j$).

Decision variables:
- $x_s \in \{0, 1\}$: acquire skill $s$ to its target proficiency
- $y_j \in \{0, 1\}$: unlock eligibility for job $j$

Objective:
$$\max \sum_{j \in J} w_j y_j - \varepsilon \sum_{s \in S} h_s x_s$$

Subject to:
- **Learning budget:** $\sum_{s \in S} h_s x_s \le B$
- **Job skill conjunction:** $y_j \le x_s \quad \forall j \in J,\ \forall s \in R_j$
- **Prerequisite DAG:** $x_s \le x_p \quad \forall s \in S,\ \forall p \in P(s)$
- **Deadline feasibility:** $y_j \sum_{s \in R_j} h_s \le D_j \quad \forall j \in J$

---

## 4. Database Design (`drizzle/003_research_optimization_schema.sql`)

Non-destructive migration adding **11 normalized tables**, triggers, and **3 SQL views**:
- `skill_prerequisite` — includes `prevent_skill_prerequisite_cycle()` recursive-CTE trigger enforcing DAG acyclicity.
- `skill_learning_cost` — hours between proficiency levels (`from_level < to_level`).
- `eligibility_evaluation` & `eligibility_failure` — auditable constraint-level history.
- `learning_plan` & `learning_plan_skill` — persisted student roadmaps with progress state separate from verification.
- `workshop`, `workshop_skill`, `workshop_enrollment` — includes `prevent_workshop_overbooking()` trigger using `SELECT ... FOR UPDATE` row locking to prevent race-condition overbooking.
- `skill_assessment` — verified proficiency assessments.
- `optimization_run` — algorithm name, parameters, execution time, and summary.
- Views: `v_workshop_capacity_utilization`, `v_skill_unlock_potential`, `v_student_eligibility_summary`.

---

## 5. Actual Experimental Results

Generated by executing `scripts/benchmark.ts` against isolated synthetic seeded datasets (Mulberry32 PRNG; **3 trials × 100 students × 40 jobs × 16 skills** per budget, 70% correlated mandatory skill clusters). Raw outputs saved to [`benchmarks/results.json`](benchmarks/results.json) and [`benchmarks/results.csv`](benchmarks/results.csv).

### 5.1 Algorithm Comparison vs Learning Budget

| Budget (h) | Algorithm | Mean EG (±95% CI) | Learning Efficiency (jobs/h) | Student Coverage (%) | Opportunity Recovery Rate (%) | Avg Time (ms) |
| ---: | :--- | ---: | ---: | ---: | ---: | ---: |
| 10 | Random | 0.160 (±0.091) | 0.024 | 12.0 | 11.0 | 51.7 |
| 10 | Most Frequent Skills | 0.383 (±0.091) | 0.058 | 23.0 | 20.9 | 49.0 |
| 10 | TF-IDF Similarity | 0.343 (±0.066) | 0.053 | 20.7 | 18.7 | 43.3 |
| 10 | Greedy Weighted Set Cover | 0.310 (±0.160) | 0.049 | 21.3 | 19.8 | 45.4 |
| **10** | **Proposed Constraint-Aware** | **0.980 (±0.030)** | **0.232** | **51.0** | **49.1** | **32.4** |
| 20 | Random | 0.570 (±0.215) | 0.043 | 30.7 | 27.6 | 44.6 |
| 20 | Most Frequent Skills | 0.940 (±0.049) | 0.072 | 40.0 | 37.6 | 41.9 |
| 20 | TF-IDF Similarity | 0.877 (±0.095) | 0.067 | 38.0 | 35.4 | 40.9 |
| 20 | Greedy Weighted Set Cover | 0.953 (±0.077) | 0.073 | 42.3 | 39.4 | 39.8 |
| **20** | **Proposed Constraint-Aware** | **2.363 (±0.724)** | **0.212** | **69.0** | **66.9** | **26.7** |
| 40 | Random | 1.313 (±0.335) | 0.051 | 53.3 | 52.3 | 46.6 |
| 40 | Most Frequent Skills | 2.663 (±0.969) | 0.105 | 67.3 | 65.5 | 48.1 |
| 40 | TF-IDF Similarity | 2.853 (±1.229) | 0.112 | 68.3 | 66.6 | 49.3 |
| 40 | Greedy Weighted Set Cover | 3.037 (±1.201) | 0.123 | 68.3 | 66.6 | 41.7 |
| **40** | **Proposed Constraint-Aware** | **4.677 (±0.798)** | **0.198** | **70.0** | **68.3** | **41.2** |
| 60 | Random | 1.420 (±0.521) | 0.037 | 59.7 | 58.6 | 40.1 |
| 60 | Most Frequent Skills | 2.417 (±0.606) | 0.064 | 69.7 | 67.9 | 37.4 |
| 60 | TF-IDF Similarity | 2.327 (±0.542) | 0.061 | 68.3 | 66.5 | 41.2 |
| 60 | Greedy Weighted Set Cover | 2.563 (±0.925) | 0.069 | 69.0 | 67.1 | 46.1 |
| **60** | **Proposed Constraint-Aware** | **5.283 (±0.526)** | **0.145** | **70.0** | **68.2** | **51.6** |

### 5.2 Ablation Study (Budget = 30h, 120 students, 40 jobs)

| Variant | Mean EG | Mean Hours Used | Efficiency (jobs/h) | Total Time (ms) |
| :--- | ---: | ---: | ---: | ---: |
| **Full Proposed Model** | **2.850** | **18.16** | **0.157** | 42.91 |
| Without Synergy (Single-Skill Greedy) | 1.258 | 6.94 | 0.181 | 37.01 |
| Without Deadlines | 2.858 | 18.16 | 0.157 | 43.73 |
| Without Prerequisites | 2.908 | 18.63 | 0.156 | 42.24 |
| Without Cost Tie-Break | 2.775 | 19.50 | 0.142 | 43.52 |

**Key Findings:**
- Removing **complementary skill combination modeling** drops mean eligibility gain from **2.850 → 1.258 (−55.9%)**, confirming the core hypothesis.
- At a realistic **20-hour budget**, the proposed optimizer unlocks **2.48× more jobs** than Greedy Weighted Set Cover (`2.363` vs `0.953`) and lifts **Opportunity Recovery Rate** from `39.4%` to `66.9%`.
- Removing the **minimum-hours tie-break** increases average learning time from `18.16h` → `19.50h` while lowering efficiency (`0.157` → `0.142`).

---

## 6. Limitations

- Synthetic benchmarks assume static job requirements and independent learning cost estimates per level.
- Exact Branch-and-Bound transitions to the synergy-aware greedy fallback above 18 candidate skills per student to guarantee sub-second web response times.
- Projected eligibility does not guarantee placement offers or interview selection; verified proficiency still requires assessment.
- Current institutional optimization models uniform workshop duration/cost per skill when `workshop` rows are not yet populated in the database.

---

## 7. Reproduction Instructions

1. Apply database migrations in Supabase SQL Editor:
   - `drizzle/003_research_optimization_schema.sql`
   - `drizzle/004_seed_realistic_jobs.sql` (realistic companies, 10 roles, prerequisites, learning costs)
2. Run unit tests:
   ```bash
   node -e "require('esbuild').buildSync({entryPoints:['tests/optimization.test.ts'],bundle:true,platform:'node',outfile:'scratch-test.cjs',alias:{'@':process.cwd()}})" && node --test scratch-test.cjs
   ```
3. Reproduce benchmark results (`benchmarks/results.json`, `benchmarks/results.csv`):
   ```bash
   node -e "require('esbuild').buildSync({entryPoints:['scripts/benchmark.ts'],bundle:true,platform:'node',outfile:'scratch-bench.cjs',alias:{'@':process.cwd()}})" && node scratch-bench.cjs
   ```
4. Optional Python CP-SAT solver: `pip install ortools` and import `solve_cp_sat` from `ml_service/optimizer.py`.
