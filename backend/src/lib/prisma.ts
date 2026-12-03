/*
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client.js";
import path from "node:path";

const databaseUrl =
  process.env.DATABASE_URL ?? "file:./dev.db";

const databasePath = databaseUrl.startsWith("file:")
  ? databaseUrl.slice("file:".length)
  : databaseUrl;

const adapter = new PrismaBetterSqlite3({
  url: databaseUrl.startsWith("file:")
    ? path.resolve(process.cwd(), databasePath)
    : databaseUrl,
});

export const prisma = new PrismaClient({
  adapter,
});  */

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client.js";

const adapter = new PrismaBetterSqlite3({
  url: "file:./dev.db",
});

export const prisma = new PrismaClient({
  adapter,
});
