import { InferSelectModel } from "drizzle-orm";
import {
  json,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
  integer,
  pgEnum,
  boolean,
} from "drizzle-orm/pg-core";

export const providerTypeEnum = pgEnum("provider_type", [
  "openai",
  "anthropic",
  "google",
  "deepseek",
]);

export const providers = pgTable("Providers", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  name: varchar("name", { length: 64 }).notNull().unique(),
  icon: varchar("icon", { length: 255 }).default(null),
  base_url: varchar("base_url", { length: 255 }).default(null),
  api_key: varchar("api_key", { length: 255 }).default(null),
  models: json("models").default([]),
  provider_type: providerTypeEnum("provider_type"),
  is_enabled: boolean("is_enabled").default(true),
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export type Providers = InferSelectModel<typeof providers>;

export const threads = pgTable("Threads", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  title: varchar("title", { length: 255 }).notNull(),
  model: varchar("model", { length: 255 }),
  metadata: json("metadata").default(null),
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export type Threads = InferSelectModel<typeof threads>;

export const messages = pgTable("Messages", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  thread_id: uuid("thread_id").references(() => threads.id),
  content: text("content"),
  role: varchar("role", { length: 255 }).notNull(),
  type: varchar("type", { length: 255 }).notNull(),
  created_at: timestamp("created_at").defaultNow(),
});

export type Messages = InferSelectModel<typeof messages>;
