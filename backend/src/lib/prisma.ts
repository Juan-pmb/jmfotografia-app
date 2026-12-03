import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client.js";
import { resolve } from "node:path";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("La variable DATABASE_URL no está configurada.");
}

const backendPath = resolve(process.cwd());
const databasePath = resolve(backendPath, databaseUrl.replace(/^file:/, ""));

const adapter = new PrismaBetterSqlite3({
  url: databasePath,
});

export const prisma = new PrismaClient({
  adapter,
});
