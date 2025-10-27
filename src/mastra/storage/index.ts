import { PgVector, PostgresStore } from "@mastra/pg";
//import { LibSQLStore, LibSQLVector } from "@mastra/libsql";
import { MastraVector } from "@mastra/core/vector";

export const getStorage = () => {
  if (process.env.DATABASE_URL.startsWith("postgresql://")) {
    return new PostgresStore({
      connectionString: process.env.DATABASE_URL!,
    });
  } else if (process.env.DATABASE_URL.startsWith("file:")) {
    // return new LibSQLStore({
    //   url: process.env.DATABASE_URL!,
    // });
  }
  return undefined;
  // return new LibSQLStore({
  //   url: ":memory:",
  // });
};

export const getVectorStore = () => {
  if (process.env.DATABASE_URL.startsWith("postgresql://")) {
    return new PgVector({
      connectionString: process.env.DATABASE_URL!,
    });
  } else if (process.env.DATABASE_URL.startsWith("file:")) {
    return undefined;
    // return new LibSQLVector({
    //   connectionUrl: process.env.DATABASE_URL!,
    // });
  }
  return undefined;
  // return new LibSQLVector({
  //   connectionUrl: ":memory:",
  // });
};
