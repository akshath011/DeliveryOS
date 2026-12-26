import "dotenv/config"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { Client } from "pg"

// Creates (or updates) the reporting views in the database. Safe to run again.
async function main() {
  const client = new Client({ connectionString: process.env.DIRECT_URL })
  await client.connect()
  try {
    await client.query(readFileSync(join(__dirname, "..", "prisma", "views.sql"), "utf8"))
    console.log("Reporting views created or updated.")
  } finally {
    await client.end()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
