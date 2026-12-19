/**
 * Optional Google OR-Tools CP-SAT solver for Module 2:
 * Minimum Skill Acquisition for Maximum Job Eligibility.
 *
 * Install: pip install ortools
 * Next.js remains 100% functional without this service (uses exact TypeScript B&B).
 */
from __future__ import annotations
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple


@dataclass
class SkillItem:
    skill_id: int
    name: str
    hours: float
    prerequisites: List[int]


@dataclass
class JobItem:
    job_id: int
    weight: float
    required_skills: List[int]
    deadline_hours: float


def solve_cp_sat(
    skills: List[SkillItem],
    jobs: List[JobItem],
    budget_hours: float,
) -> Dict:
    """
    Binary Integer Program via OR-Tools CP-SAT:
      Variables:
        x_s in {0, 1}  — acquire skill s
        y_j in {0, 1}  — unlock job j
      Objective:
        Maximize sum(weight_j * y_j) - eps * sum(hours_s * x_s)
      Constraints:
        sum(hours_s * x_s) <= budget_hours
        y_j <= x_s                   for all s in required_skills(j)
        x_s <= x_p                   for all p in prerequisites(s)
        sum(hours_s * x_s for s in req(j)) * y_j <= deadline_hours_j
    """
    try:
        from ortools.sat.python import cp_model
    except ImportError as exc:
        raise RuntimeError(
            "ortools is not installed. Run: pip install ortools"
        ) from exc

    model = cp_model.CpModel()
    scale = 10  # scale floats to integer tenths

    x = {s.skill_id: model.NewBoolVar(f"skill_{s.skill_id}") for s in skills}
    y = {j.job_id: model.NewBoolVar(f"job_{j.job_id}") for j in jobs}
    skill_hours = {s.skill_id: max(1, int(round(s.hours * scale))) for s in skills}

    # Budget constraint
    model.Add(
        sum(skill_hours[s.skill_id] * x[s.skill_id] for s in skills)
        <= int(round(budget_hours * scale))
    )

    # All mandatory skills must be acquired to unlock job j
    for j in jobs:
        for sid in j.required_skills:
            if sid in x:
                model.Add(y[j.job_id] <= x[sid])
        # Deadline feasibility for job j
        req_cost = sum(skill_hours.get(sid, 0) for sid in j.required_skills)
        if req_cost > int(round(j.deadline_hours * scale)):
            model.Add(y[j.job_id] == 0)

    # Prerequisite DAG constraints
    for s in skills:
        for pid in s.prerequisites:
            if pid in x:
                model.Add(x[s.skill_id] <= x[pid])

    # Lexicographic-like weighted objective (secondary: minimize total hours)
    total_hours_ub = sum(skill_hours.values()) + 1
    model.Maximize(
        sum(int(round(j.weight * 1000)) * total_hours_ub * y[j.job_id] for j in jobs)
        - sum(skill_hours[s.skill_id] * x[s.skill_id] for s in skills)
    )

    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 10.0
    status = solver.Solve(model)

    if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        return {
            "status": "infeasible",
            "selected_skills": [],
            "unlocked_jobs": [],
            "total_hours": 0.0,
        }

    selected = [s.skill_id for s in skills if solver.Value(x[s.skill_id]) == 1]
    unlocked = [j.job_id for j in jobs if solver.Value(y[j.job_id]) == 1]
    total_h = sum(s.hours for s in skills if s.skill_id in selected)

    return {
        "status": "optimal" if status == cp_model.OPTIMAL else "feasible",
        "selected_skills": selected,
        "unlocked_jobs": unlocked,
        "total_hours": round(total_h, 2),
        "wall_time_ms": round(solver.WallTime() * 1000, 2),
    }
