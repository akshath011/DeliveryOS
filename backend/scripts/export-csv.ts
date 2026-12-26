import "dotenv/config"
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { Client, types } from "pg"

// Writes one CSV file per reporting view into backend/exports, ready to load into Power BI.
const VIEWS = [
  "dim_department", "dim_employee", "dim_program", "dim_project",
  "fact_task", "fact_milestone", "fact_risk", "fact_allocation", "fact_expense",
  "rpt_project_metrics",
]

// Keep dates as plain text (2026-12-26) so no time zone can shift them by a day.
types.setTypeParser(1082, (value: string) => value)

const cell = (value: unknown): string => {
  if (value === null || value === undefined) return ""
  const text = value instanceof Date ? value.toISOString() : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

async function main() {
  const dir = join(__dirname, "..", "exports")
  mkdirSync(dir, { recursive: true })
  const client = new Client({ connectionString: process.env.DIRECT_URL })
  await client.connect()
  try {
    for (const view of VIEWS) {
      const result = await client.query(`SELECT * FROM ${view}`)
      const header = result.fields.map((f) => f.name).join(",")
      const lines = result.rows.map((row) => result.fields.map((f) => cell(row[f.name])).join(","))
      writeFileSync(join(dir, `${view}.csv`), [header, ...lines].join("\n") + "\n")
      console.log(`${view}.csv  (${result.rows.length} rows)`)
    }
    console.log(`\nSaved to ${dir}`)
  } finally {
    await client.end()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
