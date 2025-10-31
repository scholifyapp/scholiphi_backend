import { defineConfig } from "drizzle-kit";
import { DATABASE_URL } from "../envVars";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dbCredentials: {
    url: DATABASE_URL!,
  },
  verbose: true,
  casing: "snake_case",
  strict: true,
});
