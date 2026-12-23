// Builds the fictional demo data for DeliveryOS. No database code in this file.
// Dates are relative to "today", so re-run the seed before a demo to keep them current.

export type RoleName = "ADMIN" | "PROGRAM_MANAGER" | "PROJECT_MANAGER" | "TEAM_MEMBER";
export type ProjectStatus = "PLANNED" | "ACTIVE" | "ON_HOLD" | "COMPLETED";
export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";
export type MilestoneStatus = "PENDING" | "ACHIEVED";
export type RiskType = "RISK" | "ISSUE";
export type RiskStatus = "OPEN" | "CLOSED";
export type MitigationStatus = "NOT_STARTED" | "IN_PROGRESS" | "DONE";

const DAY = 86_400_000;

export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY);
export const utcToday = () => {
  const n = new Date();
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
};

// Small seeded random generator, so the demo data is the same every run.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const departments = ["Engineering", "Quality Assurance", "Data & Analytics", "Design", "Operations"];

type Emp = { name: string; role: RoleName; jobTitle: string; department: string };

const admin: Emp[] = [
  { name: "Ananya Rao", role: "ADMIN", jobTitle: "PMO Administrator", department: "Operations" },
];
const programManagers: Emp[] = [
  { name: "Vikram Nair", role: "PROGRAM_MANAGER", jobTitle: "Program Manager", department: "Operations" },
  { name: "Meera Iyer", role: "PROGRAM_MANAGER", jobTitle: "Program Manager", department: "Operations" },
  { name: "Rohan Deshmukh", role: "PROGRAM_MANAGER", jobTitle: "Program Manager", department: "Operations" },
];
const projectManagers: Emp[] = [
  { name: "Priya Sharma", role: "PROJECT_MANAGER", jobTitle: "Project Manager", department: "Engineering" },
  { name: "Arjun Mehta", role: "PROJECT_MANAGER", jobTitle: "Project Manager", department: "Engineering" },
  { name: "Kavya Reddy", role: "PROJECT_MANAGER", jobTitle: "Project Manager", department: "Design" },
  { name: "Sanjay Kulkarni", role: "PROJECT_MANAGER", jobTitle: "Project Manager", department: "Engineering" },
  { name: "Divya Menon", role: "PROJECT_MANAGER", jobTitle: "Project Manager", department: "Data & Analytics" },
  { name: "Imran Shaikh", role: "PROJECT_MANAGER", jobTitle: "Project Manager", department: "Data & Analytics" },
];
const teamMembers: Emp[] = [
  { name: "Rahul Verma", role: "TEAM_MEMBER", jobTitle: "Software Engineer", department: "Engineering" },
  { name: "Sneha Patil", role: "TEAM_MEMBER", jobTitle: "Software Engineer", department: "Engineering" },
  { name: "Karthik Subramanian", role: "TEAM_MEMBER", jobTitle: "Senior Engineer", department: "Engineering" },
  { name: "Neha Gupta", role: "TEAM_MEMBER", jobTitle: "Software Engineer", department: "Engineering" },
  { name: "Aditya Joshi", role: "TEAM_MEMBER", jobTitle: "Software Engineer", department: "Engineering" },
  { name: "Pooja Bhat", role: "TEAM_MEMBER", jobTitle: "QA Engineer", department: "Quality Assurance" },
  { name: "Manoj Kumar", role: "TEAM_MEMBER", jobTitle: "QA Engineer", department: "Quality Assurance" },
  { name: "Ritu Singh", role: "TEAM_MEMBER", jobTitle: "QA Lead", department: "Quality Assurance" },
  { name: "Harsh Vardhan", role: "TEAM_MEMBER", jobTitle: "Data Engineer", department: "Data & Analytics" },
  { name: "Lakshmi Narayan", role: "TEAM_MEMBER", jobTitle: "Data Analyst", department: "Data & Analytics" },
  { name: "Faizan Ali", role: "TEAM_MEMBER", jobTitle: "Data Engineer", department: "Data & Analytics" },
  { name: "Tanvi Shah", role: "TEAM_MEMBER", jobTitle: "BI Developer", department: "Data & Analytics" },
  { name: "Gaurav Mishra", role: "TEAM_MEMBER", jobTitle: "UX Designer", department: "Design" },
  { name: "Shruti Hegde", role: "TEAM_MEMBER", jobTitle: "UI Designer", department: "Design" },
  { name: "Naveen Gowda", role: "TEAM_MEMBER", jobTitle: "UX Researcher", department: "Design" },
];

const emailOf = (name: string) => name.toLowerCase().replace(/[^a-z ]/g, "").replace(/ +/g, ".") + "@deliveryos.demo";

const programs = [
  { name: "Digital Banking Modernisation", description: "Modernise customer-facing banking channels and core services." },
  { name: "Customer Experience Platform", description: "Improve how customers get support, rewards and self-service." },
  { name: "Data & Analytics Foundation", description: "Build a trusted data platform and self-service reporting." },
];

// health = share of past-due work finished on time. costFactor = spend pace compared with plan.
const projectSpecs: {
  key: string; name: string; program: number; manager: number; status: ProjectStatus;
  startOffset: number; endOffset: number; actualEndOffset?: number;
  budget: number; health: number; costFactor: number;
}[] = [
  { key: "P1", name: "Mobile App Revamp", program: 0, manager: 0, status: "ACTIVE", startOffset: -90, endOffset: 30, budget: 1200000, health: 0.65, costFactor: 1.1 },
  { key: "P2", name: "Payments Gateway Upgrade", program: 0, manager: 0, status: "ACTIVE", startOffset: -120, endOffset: -10, budget: 2000000, health: 0.5, costFactor: 1.25 },
  { key: "P3", name: "KYC Automation", program: 0, manager: 1, status: "ACTIVE", startOffset: -60, endOffset: 60, budget: 900000, health: 0.95, costFactor: 0.95 },
  { key: "P4", name: "Core Banking API Layer", program: 0, manager: 1, status: "COMPLETED", startOffset: -150, endOffset: -20, actualEndOffset: -18, budget: 1500000, health: 1, costFactor: 0.92 },
  { key: "P5", name: "Customer Portal 2.0", program: 1, manager: 2, status: "ACTIVE", startOffset: -75, endOffset: 45, budget: 1100000, health: 0.95, costFactor: 0.9 },
  { key: "P6", name: "Support Chatbot", program: 1, manager: 2, status: "ACTIVE", startOffset: -45, endOffset: 75, budget: 800000, health: 0.9, costFactor: 0.95 },
  { key: "P7", name: "Loyalty Rewards Engine", program: 1, manager: 3, status: "ACTIVE", startOffset: -100, endOffset: -5, budget: 1300000, health: 0.45, costFactor: 1.15 },
  { key: "P8", name: "Feedback Analytics", program: 1, manager: 3, status: "COMPLETED", startOffset: -130, endOffset: -30, actualEndOffset: -33, budget: 700000, health: 1, costFactor: 0.97 },
  { key: "P9", name: "Data Warehouse Migration", program: 2, manager: 4, status: "ACTIVE", startOffset: -110, endOffset: 20, budget: 2200000, health: 0.6, costFactor: 1.2 },
  { key: "P10", name: "Reporting Self-Service", program: 2, manager: 4, status: "ACTIVE", startOffset: -30, endOffset: 90, budget: 650000, health: 0.9, costFactor: 0.85 },
  { key: "P11", name: "Data Quality Framework", program: 2, manager: 5, status: "PLANNED", startOffset: 10, endOffset: 100, budget: 500000, health: 1, costFactor: 0 },
  { key: "P12", name: "Master Data Management", program: 2, manager: 5, status: "ON_HOLD", startOffset: -80, endOffset: 10, budget: 950000, health: 0.7, costFactor: 0.9 },
];

const taskTitles = [
  "Requirements and scope sign-off", "Solution design", "Environment set-up", "Core build, phase 1",
  "Core build, phase 2", "Integration", "System testing", "User acceptance testing",
  "Training and documentation", "Go-live and handover",
];
const milestoneNames = ["Kick-off complete", "Design approved", "Build complete", "Go-live"];
const riskTitles = [
  "Key resource attrition", "Vendor delivery delay", "Scope creep from stakeholders", "Third-party API instability",
  "Data migration quality issues", "Regulatory change impact", "Licence cost overrun", "Test environment availability",
];
const issueTitles = ["Defect backlog growing", "Vendor contract delayed", "Integration failing in test"];
const categories = ["Labour", "Licences", "Cloud hosting", "Vendor services", "Training", "Travel"];

export function buildSeedData(today: Date) {
  const rng = mulberry32(2026);
  const int = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
  const pick = <T,>(arr: T[]) => arr[int(0, arr.length - 1)];
  const clampDate = (d: Date, min: Date, max: Date) => (d < min ? min : d > max ? max : d);

  const employees = [...admin, ...programManagers, ...projectManagers, ...teamMembers].map((e) => ({
    ...e, email: emailOf(e.name),
  }));
  const pmEmail = (i: number) => emailOf(projectManagers[i].name);
  const tmEmails = teamMembers.map((t) => emailOf(t.name));

  const programRows = programs.map((p, i) => ({ ...p, ownerEmail: emailOf(programManagers[i].name) }));

  const projects = projectSpecs.map((s) => ({
    key: s.key, name: s.name, description: `${s.name} (fictional demo project).`,
    programName: programs[s.program].name, managerEmail: pmEmail(s.manager), status: s.status,
    startDate: addDays(today, s.startOffset), plannedEndDate: addDays(today, s.endOffset),
    actualEndDate: s.actualEndOffset !== undefined ? addDays(today, s.actualEndOffset) : null,
    plannedBudget: s.budget,
  }));

  const tasks: { projectKey: string; title: string; assigneeEmail: string; status: TaskStatus;
    percentComplete: number; startDate: Date; dueDate: Date; completedDate: Date | null }[] = [];
  const milestones: { projectKey: string; name: string; targetDate: Date; achievedDate: Date | null; status: MilestoneStatus }[] = [];
  const risks: { projectKey: string; type: RiskType; title: string; probability: number; impact: number;
    status: RiskStatus; mitigationPlan: string; mitigationStatus: MitigationStatus; ownerEmail: string; createdAt: Date }[] = [];
  const expenses: { projectKey: string; description: string; category: string; amount: string; expenseDate: Date }[] = [];

  projectSpecs.forEach((s, pi) => {
    const p = projects[pi];
    const start = p.startDate, end = p.plannedEndDate;
    const D = Math.max(1, daysBetween(start, end));
    const finished = s.status === "COMPLETED";
    const closeDate = p.actualEndDate ?? end;

    // Tasks: 10 per project, spread evenly across the project dates.
    for (let i = 0; i < 10; i++) {
      const due = addDays(start, Math.round(((i + 1) / 10) * D));
      const tStart = addDays(start, Math.round((i / 10) * D));
      let status: TaskStatus = "TODO", pct = 0, completed: Date | null = null;
      if (finished) {
        status = "DONE"; pct = 100;
        completed = clampDate(addDays(due, rng() < 0.3 ? int(1, 4) : -int(0, 2)), start, closeDate);
      } else if (s.status !== "PLANNED") {
        if (due < today) {
          if (rng() < s.health) {
            status = "DONE"; pct = 100;
            completed = clampDate(addDays(due, rng() < 0.35 ? int(1, 8) : -int(0, 2)), start, today);
          } else { status = "IN_PROGRESS"; pct = int(20, 85); }
        } else if (tStart <= today && rng() < 0.7) { status = "IN_PROGRESS"; pct = int(10, 60); }
      }
      tasks.push({
        projectKey: s.key, title: taskTitles[i], assigneeEmail: tmEmails[(pi * 3 + i) % tmEmails.length],
        status, percentComplete: pct, startDate: tStart, dueDate: due, completedDate: completed,
      });
    }

    // Milestones: at 25%, 50%, 75% and 100% of the project dates.
    [0.25, 0.5, 0.75, 1].forEach((f, i) => {
      const target = addDays(start, Math.round(f * D));
      let status: MilestoneStatus = "PENDING", achieved: Date | null = null;
      if (finished) {
        status = "ACHIEVED"; achieved = clampDate(addDays(target, int(-2, 3)), start, closeDate);
      } else if (s.status !== "PLANNED" && target < today) {
        const forcedMiss = i === 3;
        if (!forcedMiss && rng() < s.health) { status = "ACHIEVED"; achieved = clampDate(addDays(target, int(-1, 6)), start, today); }
      }
      milestones.push({ projectKey: s.key, name: milestoneNames[i], targetDate: target, achievedDate: achieved, status });
    });

    // Risks and issues.
    const count = finished ? 2 : s.status === "PLANNED" ? 2 : 3;
    for (let i = 0; i < count; i++) {
      const bias = s.health < 0.7 ? 1 : 0;
      const closed = finished;
      risks.push({
        projectKey: s.key, type: "RISK", title: pick(riskTitles),
        probability: Math.min(5, int(1, 5) + bias), impact: Math.min(5, int(2, 5) + bias),
        status: closed ? "CLOSED" : "OPEN",
        mitigationPlan: "Assign an owner and review weekly in the status meeting.",
        mitigationStatus: closed ? "DONE" : pick<MitigationStatus>(["NOT_STARTED", "IN_PROGRESS", "IN_PROGRESS"]),
        ownerEmail: pmEmail(s.manager), createdAt: addDays(today, -int(5, 60)),
      });
    }
    if (s.health < 0.7 && !finished && s.status !== "PLANNED") {
      risks.push({
        projectKey: s.key, type: "ISSUE", title: pick(issueTitles), probability: 5, impact: int(3, 5),
        status: "OPEN", mitigationPlan: "Escalate to the program manager and agree a recovery plan.",
        mitigationStatus: pick<MitigationStatus>(["NOT_STARTED", "IN_PROGRESS"]),
        ownerEmail: pmEmail(s.manager), createdAt: addDays(today, -int(3, 30)),
      });
    }

    // Expenses: 8 entries that add up to budget x time elapsed x cost factor.
    if (s.status !== "PLANNED") {
      const elapsed = finished ? 1 : Math.min(1, Math.max(0, daysBetween(start, today) / D));
      const total = s.budget * elapsed * s.costFactor;
      const weights = Array.from({ length: 8 }, () => 0.6 + rng() * 0.8);
      const wsum = weights.reduce((a, b) => a + b, 0);
      const spanEnd = finished ? closeDate : today;
      const span = Math.max(1, daysBetween(start, spanEnd));
      weights.forEach((w, k) => {
        expenses.push({
          projectKey: s.key, description: `${pick(categories)} cost, period ${k + 1}`, category: pick(categories),
          amount: ((total * w) / wsum).toFixed(2), expenseDate: addDays(start, Math.round(((k + 0.5) / 8) * span)),
        });
      });
    }
  });

  // Allocations: each project manager and team member works on two active projects.
  const activeKeys = projectSpecs.filter((s) => s.status === "ACTIVE").map((s) => s.key);
  const people = [...projectManagers, ...teamMembers].map((e) => emailOf(e.name));
  const targets = [80, 70, 90, 60, 75, 85, 110, 95, 120, 100, 55, 40, 85, 105, 70, 30, 90, 115, 65, 50, 80];
  const allocations: { employeeEmail: string; projectKey: string; allocationPercent: number; startDate: Date; endDate: Date }[] = [];
  people.forEach((email, i) => {
    const a = Math.round(targets[i] * 0.6), b = targets[i] - a;
    allocations.push({ employeeEmail: email, projectKey: activeKeys[i % activeKeys.length], allocationPercent: a, startDate: addDays(today, -60), endDate: addDays(today, 60) });
    allocations.push({ employeeEmail: email, projectKey: activeKeys[(i + 3) % activeKeys.length], allocationPercent: b, startDate: addDays(today, -60), endDate: addDays(today, 60) });
  });

  return { departments, employees, programs: programRows, projects, tasks, milestones, risks, allocations, expenses };
}
