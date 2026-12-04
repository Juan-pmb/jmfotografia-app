
import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../dist/generated/prisma/client.js";
import { resolve, join } from "node:path";
import { mkdir } from "node:fs/promises";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL no está configurada.");
}

const databasePath = resolve(
  process.cwd(),
  databaseUrl.replace(/^file:/, "")
);

const backupDirectory = "G:\\JMfotografia_Backups";

const ahora = new Date();
const fecha = ahora.toISOString().replace(/[:.]/g, "-");

await mkdir(backupDirectory, { recursive: true });

const backupPath = join(
  backupDirectory,
  `jmfotografia-${fecha}.db`
);

const adapter = new PrismaBetterSqlite3({
  url: databasePath,
});

const prisma = new PrismaClient({ adapter });

try {
  const rutaSegura = backupPath.replace(/'/g, "''");

  await prisma.$executeRawUnsafe(
    `VACUUM INTO '${rutaSegura}'`
  );

  console.log("Respaldo creado correctamente:");
  console.log(backupPath);
} catch (error) {
  console.error("Error al crear el respaldo:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
