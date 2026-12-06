import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // CLI tools (migrate, db pull) use the direct connection, not the pooler
    url: process.env["DIRECT_URL"],
  },
});