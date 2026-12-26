import { prisma } from "../db"

// Runs a read-only SQL query against the reporting views. Values are passed as parameters ($1, $2...),
// never pasted into the SQL text, so they cannot change what the query does.
export function query<T>(sql: string, ...params: unknown[]): Promise<T[]> {
  return prisma.$queryRawUnsafe<T[]>(sql, ...params)
}

// Reads an optional filter such as ?programId=2. Returns null if absent, or false if it is not a valid id.
export function optionalId(value: unknown): number | null | false {
  if (value === undefined || value === "") return null
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : false
}
