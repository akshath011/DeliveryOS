import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

// Prisma 7 talks to Postgres through a "driver adapter".
// The app uses the pooled connection string (DATABASE_URL), which suits Vercel serverless functions.
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

export const prisma = new PrismaClient({ adapter });
