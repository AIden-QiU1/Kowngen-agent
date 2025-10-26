import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

let dialect = "sqlite";
let schema = "./src/lib/db/schema.ts";
if (process.env.DATABASE_URL.startsWith("postgresql://")) {
  dialect = "postgresql";
  schema = "./src/lib/db/schema-pg.ts";
} else if (process.env.DATABASE_URL.startsWith("file:")) {
  dialect = "sqlite";
  schema = "./src/lib/db/schema-sqlite.ts";
}

export default defineConfig({
  schema: schema,
  out: "./src/lib/db/migrations",
  dialect: dialect as "postgresql" | "sqlite",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
