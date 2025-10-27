import "server-only"; // 如果在 Next.js App Router 的 server 环境
import { config } from "dotenv";
config({ path: ".env.local" }); // 或 '.env'

// import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
// import postgres from "postgres";
// import { drizzle as drizzleLibsql } from "drizzle-orm/libsql";
// import { createClient } from "@libsql/client";

// let client;
// let drizzle;
// if (process.env.DATABASE_URL?.startsWith("postgresql://")) {
//   client = postgres(process.env.DATABASE_URL!);
//   drizzle = "postgres";
// } else if (process.env.DATABASE_URL?.startsWith("file:")) {
//   client = createClient({
//     url: process.env.DATABASE_URL!,
//   });
//   drizzle = "sqlite";
// } else {
//   client = createClient({
//     url: ":memory:",
//   });
//   drizzle = "sqlite";
// }
// if (!client) {
//   throw new Error("No database client found");
// }

// export const db =
//   drizzle == "postgres" ? drizzlePostgres(client) : drizzleLibsql(client);
