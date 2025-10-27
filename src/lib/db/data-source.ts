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

  let DATABASE_URL = process.env.DATABASE_URL;
  if (client == "better-sqlite3") {
    DATABASE_URL = process.env.DATABASE_URL?.replace("file:", "");
    const dir = path.dirname(DATABASE_URL);
    if (!fs.existsSync(dir)) {
      console.error("Database directory does not exist:", dir);
      DATABASE_URL = "./dev.db";
    }
  }

  return new DataSource({
    type: client as "better-sqlite3" | "postgres",
    // url: process.env.DATABASE_URL ?? ":memory:",
    database: DATABASE_URL ?? "dev.db",
    // SQLite 示例：
    // type: "sqlite",
    // database: process.env.DATABASE_URL?.replace("file:", "") ?? "dev.db",
    synchronize: true, //process.env.NODE_ENV !== "production", // 仅开发环境方便起见；生产请改为 false 并用 migrations
    logging: true,
    entities: [Projects],
    migrations: ["src/lib/db/migrations/*.{ts,js}"],
  });
};

export const getDataSource = async () => {
  if (!global.__datasource) {
    global.__datasource = makeDataSource();
  }
  //console.log("正在初始化");
  if (!global.__datasource.isInitialized) {
    try {
      await global.__datasource.initialize();
      console.log(
        "Entities:",
        global.__datasource.entityMetadatas.map((e) => e.name)
      );
      console.log("初始化成功");
    } catch (err) {
      console.error("初始化失败:", err);
    }
  }
  //console.log("初始化结束");
  return global.__datasource;
};
