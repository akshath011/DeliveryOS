import express from "express"
import cors from "cors"
import helmet from "helmet"
import cookieParser from "cookie-parser"
import authRouter from "./routes/auth"
import projectsRouter from "./routes/projects"
import tasksRouter from "./routes/tasks"
import milestonesRouter from "./routes/milestones"
import lookupsRouter from "./routes/lookups"
import dashboardsRouter from "./routes/dashboards"

const app = express()

app.use(helmet())
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN,
    credentials: true, // lets the browser send our HttpOnly auth cookie
    methods: ["GET", "POST", "PATCH", "OPTIONS"],
  })
)
app.use(express.json())
app.use(cookieParser())

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "DeliveryOS API", time: new Date().toISOString() })
})

app.use("/api/auth", authRouter)
app.use("/api/projects", projectsRouter)
app.use("/api/tasks", tasksRouter)
app.use("/api/milestones", milestonesRouter)
app.use("/api/dashboards", dashboardsRouter)
app.use("/api", lookupsRouter)

// Catches errors so the server never crashes or leaks details.
// A badly formed request (for example broken JSON) is the caller's mistake, so it gets a 400, not a 500.
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status = typeof err === "object" && err !== null && "status" in err ? Number((err as { status: unknown }).status) : 500
  if (status >= 400 && status < 500) {
    res.status(status).json({ error: "Invalid request" })
    return
  }
  console.error(err)
  res.status(500).json({ error: "Something went wrong" })
})

export default app
