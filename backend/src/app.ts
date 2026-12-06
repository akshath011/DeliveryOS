import express from "express"
import cors from "cors"
import helmet from "helmet"
import cookieParser from "cookie-parser"

const app = express()

app.use(helmet())
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN,
    credentials: true, // lets the browser send our HttpOnly auth cookie later
  })
)
app.use(express.json())
app.use(cookieParser())

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "DeliveryOS API", time: new Date().toISOString() })
})

export default app