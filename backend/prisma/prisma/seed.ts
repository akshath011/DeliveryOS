import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { buildSeedData, utcToday } from "./seedData";

// The seed uses the direct connection (DIRECT_URL), which suits one-off bulk inserts.
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL }) });

const DEMO_PASSWORD = "Password@123";

async function main() {
  const data = buildSeedData(utcToday());

  console.log("Clearing old demo data...");
  await prisma.expense.deleteMany();
  await prisma.allocation.deleteMany();
  await prisma.risk.deleteMany();
  await prisma.milestone.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.program.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.department.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const departments = await prisma.department.createManyAndReturn({
    data: data.departments.map((name) => ({ name })),
  });
  const deptId = new Map(departments.map((d) => [d.name, d.id]));

  const employees = await prisma.employee.createManyAndReturn({
    data: data.employees.map((e) => ({
      name: e.name, email: e.email, passwordHash, role: e.role, jobTitle: e.jobTitle,
      departmentId: deptId.get(e.department)!,
    })),
  });
  const empId = new Map(employees.map((e) => [e.email, e.id]));

  const programs = await prisma.program.createManyAndReturn({
    data: data.programs.map((p) => ({ name: p.name, description: p.description, ownerId: empId.get(p.ownerEmail)! })),
  });
  const programId = new Map(programs.map((p) => [p.name, p.id]));

  const projects = await prisma.project.createManyAndReturn({
    data: data.projects.map((p) => ({
      name: p.name, description: p.description, programId: programId.get(p.programName)!,
      managerId: empId.get(p.managerEmail)!, status: p.status, startDate: p.startDate,
      plannedEndDate: p.plannedEndDate, actualEndDate: p.actualEndDate, plannedBudget: p.plannedBudget,
    })),
  });
  const projectByName = new Map(projects.map((p) => [p.name, p.id]));
  const projectId = new Map(data.projects.map((p) => [p.key, projectByName.get(p.name)!]));

  await prisma.task.createMany({
    data: data.tasks.map((t) => ({
      projectId: projectId.get(t.projectKey)!, title: t.title, assigneeId: empId.get(t.assigneeEmail)!,
      status: t.status, percentComplete: t.percentComplete, startDate: t.startDate,
      dueDate: t.dueDate, completedDate: t.completedDate,
    })),
  });
  await prisma.milestone.createMany({
    data: data.milestones.map((m) => ({
      projectId: projectId.get(m.projectKey)!, name: m.name, targetDate: m.targetDate,
      achievedDate: m.achievedDate, status: m.status,
    })),
  });
  await prisma.risk.createMany({
    data: data.risks.map((r) => ({
      projectId: projectId.get(r.projectKey)!, type: r.type, title: r.title, probability: r.probability,
      impact: r.impact, status: r.status, mitigationPlan: r.mitigationPlan,
      mitigationStatus: r.mitigationStatus, ownerId: empId.get(r.ownerEmail)!, createdAt: r.createdAt,
    })),
  });
  await prisma.allocation.createMany({
    data: data.allocations.map((a) => ({
      employeeId: empId.get(a.employeeEmail)!, projectId: projectId.get(a.projectKey)!,
      allocationPercent: a.allocationPercent, startDate: a.startDate, endDate: a.endDate,
    })),
  });
  await prisma.expense.createMany({
    data: data.expenses.map((x) => ({
      projectId: projectId.get(x.projectKey)!, description: x.description, category: x.category,
      amount: x.amount, expenseDate: x.expenseDate,
    })),
  });

  console.log("Seed complete:", {
    departments: data.departments.length, employees: data.employees.length, programs: data.programs.length,
    projects: data.projects.length, tasks: data.tasks.length, milestones: data.milestones.length,
    risks: data.risks.length, allocations: data.allocations.length, expenses: data.expenses.length,
  });
  console.log(`Demo login: any email below with password ${DEMO_PASSWORD}`);
  console.log(data.employees.filter((e) => e.role !== "TEAM_MEMBER").map((e) => `${e.role}: ${e.email}`).join("\n"));
  console.log("Team member example:", data.employees.find((e) => e.role === "TEAM_MEMBER")!.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
