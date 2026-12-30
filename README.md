# DeliveryOS

**A project, program and portfolio management platform with three management dashboards and Power BI reporting.**
Built as a portfolio project to demonstrate technical program management, business analysis and BI reporting. All organisation data is fictional.

| | |
|---|---|
| Live application | https://deliveryos-app-gray.vercel.app |
| Live API | https://deliveryos-api.vercel.app/api/health |
| Source | https://github.com/akshath011/DeliveryOS |

**Demo accounts** (password for all: `Password@123`): the login page has one-click buttons for an Admin, a Program Manager, a Project Manager and a Team Member.

---

## 1. The problem

In a typical IT services organisation, delivery data sits in spreadsheets, Jira and email. Program managers cannot see in one place which projects are behind plan, where risk is concentrated, who is over-allocated, or which budgets are overspent, so leadership learns about problems late.

## 2. The solution

DeliveryOS stores delivery data once and reports it through **measured KPIs** defined in SQL. The application dashboards and the Power BI reports read the same reporting views, so the numbers match everywhere.

There are **no red/amber/green status labels** anywhere. Project health is communicated with numbers: schedule variance, overdue tasks, risk scores, budget variance and utilization.

## 3. What it does

- Login with four roles (Admin, Program Manager, Project Manager, Team Member). Managers create and edit; a Team Member updates only their own tasks.
- Programs and projects, tasks with progress, and milestones.
- **Three dashboards**
  1. **Executive Portfolio**: total, active, completed and delayed projects; completion rate; schedule and budget variance; program performance; projects needing attention with the measured reason for each.
  2. **Project Delivery and Risk**: planned against actual progress; missed and upcoming milestones; overdue tasks; risk matrix (probability x impact); top open risks; mitigation progress.
  3. **Resource and Financial**: utilization by person and department; available capacity; planned, actual and remaining budget by project.
- **Three Power BI report pages** (Executive Portfolio Analysis, Project Delivery & Risk Analysis, Resource & Financial Analysis) built on a star schema with 24 DAX measures.

## 4. KPI definitions

| Measure | Definition |
|---|---|
| Planned progress % | Days elapsed divided by total planned days, capped at 100 |
| Actual progress % | Average percent complete of the project's tasks |
| Schedule variance | Actual minus planned progress, in percentage points (negative = behind plan) |
| Overdue task | Due date passed and not done |
| Delayed task | Completed after its due date, or overdue |
| Missed milestone | Target date passed and not achieved |
| Upcoming milestone | Target date within the next 30 days and not achieved |
| Delayed project | Not completed, and the planned end has passed or a milestone is missed |
| Risk score | Probability (1-5) x impact (1-5); 15 or more is high priority |
| Budget variance | Planned budget minus actual expenditure (negative = overspend) |
| Utilization % | Sum of a person's current allocation percentages |
| Available capacity | 100% minus utilization |

## 5. Architecture

```
React + TypeScript (Vite, Tailwind, Recharts)      Vercel (frontend)
        |  /api  (rewrite rule, same domain so the login cookie works)
        v
Express REST API (Node, TypeScript)                Vercel (serverless)
        |  Prisma 7 + pg driver adapter
        v
PostgreSQL on Neon (free tier)
        |
        +-- SQL reporting views (dim_*, fact_*, rpt_*)
                |-- Dashboard endpoints (/api/dashboards/...)
                +-- CSV export --> Power BI model and report
```

Security basics: bcrypt password hashing, signed token in an HttpOnly cookie, role checks on the server, input validation with Zod, secrets in environment variables only.

## 6. Repository layout

```
DeliveryOS/
  backend/    Express API, Prisma schema, seed script, SQL views, CSV export
  frontend/   React application and the three dashboards
  docs/       Power BI file and screenshots, governance workbook, Project Pack
```

## 7. Run it locally

Requirements: Node.js 20 or newer, a free Neon (or any PostgreSQL) database.

```bash
# backend
cd backend
npm install
cp .env.example .env          # then fill in DATABASE_URL, DIRECT_URL, JWT_SECRET
npx prisma migrate dev --name init
npx prisma generate
npm run seed                   # loads the fictional organisation (25 people, 12 projects, 120 tasks)
npx tsx scripts/apply-views.ts # creates the SQL reporting views
npm run dev                    # API on http://localhost:4000

# frontend (second terminal)
cd frontend
npm install
cp .env.example .env           # VITE_API_URL=http://localhost:4000/api
npm run dev                    # app on http://localhost:5173
```

Demo dates are generated relative to the day you run `npm run seed`, so run it again before a demo to keep the numbers current. To refresh Power BI, run `npx tsx scripts/export-csv.ts` (writes 10 CSV files to `backend/exports`), then **Refresh** in Power BI.

## 8. Power BI

`docs/DeliveryOS.pbix` loads the 10 CSV files. Star schema: `dim_project` at the centre with `fact_task`, `fact_milestone`, `fact_risk`, `fact_allocation` and `fact_expense`; `dim_program`, `dim_employee` and `dim_department` attach to it. Screenshots:

![Executive Portfolio Analysis](docs/powerbi-page1.png)
![Project Delivery and Risk Analysis](docs/powerbi-page2.png)
![Resource and Financial Analysis](docs/powerbi-page3.png)

## 9. How the project was run

- **Jira** (Scrum): 8 epics, 24 stories, two sprints. Sprint 1 velocity 36 of 42 points; Sprint 2 completed 43 of 43 points after a scope change.
- **Governance workbook** (`docs`): stakeholder register, RACI, WBS, Gantt, RAID log, decision log, requirement traceability matrix with UAT results, and the final status report.
- **Project Pack**: charter, business case and product requirements (FR-1 to FR-16 with KPI definitions).
- **Result:** 79 of 79 MVP points delivered; 14 of 14 runnable UAT scenarios passed; 13 points deliberately deferred.
- **Schedule:** planned for 7 days, re-baselined after a pause, closed two days after the re-baselined end date. All changes are recorded in the decision log.

## 10. Known limitations and next phase

- Risks, resource allocations and expenses are seeded and shown on the dashboards; input screens for them are not built (decision D5).
- Task title, assignee and due date cannot yet be edited on screen (the API supports it).
- Power BI is delivered as a file with CSV refresh; online publishing needs a work or school account.
- Deployment is manual on Vercel. By design there is no CI/CD pipeline, Docker or infrastructure automation.

---

*Author: Akshath P. All names, projects and figures in the demo are fictional.*
