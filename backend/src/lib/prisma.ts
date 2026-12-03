import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client.js";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const directorioActual = dirname(fileURLToPath(import.meta.url));

const databasePath = resolve(directorioActual, "../../dev.db");

const adapter = new PrismaBetterSqlite3({
  url: databasePath,
});

export const prisma = new PrismaClient({
  adapter,
});
