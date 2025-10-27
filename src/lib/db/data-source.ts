import "reflect-metadata";
import { DataSource } from "typeorm";
import { Projects } from "./schema";
import path from "path";
import fs from "fs";
declare global {
  // 为开发热重载做缓存
  // eslint-disable-next-line no-var
  var __datasource: DataSource | undefined;
}

const makeDataSource = () => {
  let client = "better-sqlite3";
  if (process.env.DATABASE_URL?.startsWith("postgresql://")) {
    client = "postgres";
  } else if (process.env.DATABASE_URL?.startsWith("file:")) {
    client = "better-sqlite3";
  }
  console.log("DATABASE_URL:", process.env.DATABASE_URL);

  const dir = path.dirname(process.env.DATABASE_URL);
  let DATABASE_URL = process.env.DATABASE_URL;
  if (!fs.existsSync(dir)) {
    console.error("Database directory does not exist:", dir);
    DATABASE_URL = "file:dev.db";
  }

  return new DataSource({
    type: client as "better-sqlite3" | "postgres",
    // url: process.env.DATABASE_URL ?? ":memory:",
    database: DATABASE_URL?.replace("file:", "") ?? "dev.db",
    // SQLite 示例：
    // type: "sqlite",
    // database: process.env.DATABASE_URL?.replace("file:", "") ?? "dev.db",
    synchronize: process.env.NODE_ENV !== "production", // 仅开发环境方便起见；生产请改为 false 并用 migrations
    logging: process.env.NODE_ENV !== "production",
    entities: [Projects],
    migrations: ["src/lib/db/migrations/*.{ts,js}"],
  });
};

export const getDataSource = async () => {
  if (!global.__datasource) {
    global.__datasource = makeDataSource();
  }
  if (!global.__datasource.isInitialized) {
    await global.__datasource.initialize();
  }
  return global.__datasource;
};
