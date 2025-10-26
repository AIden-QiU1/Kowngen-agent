import { InferSelectModel } from "drizzle-orm";
import { sqliteTable, text, int } from "drizzle-orm/sqlite-core";

// export const projectsTable = sqliteTable("projects", {
//   id: text().primaryKey(),
//   name: text().notNull(),
//   description: text().notNull(),
//   created_at: int().defaultNow(),
// });

// export type Projects = InferSelectModel<typeof projectsTable>;
