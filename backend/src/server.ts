import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { clientesRouter } from "./modules/clientes/routes/clientes.routes.js";
import express, { type Request, type Response } from "express";
import { productosRouter } from "./modules/productos/routes/productos.routes.js";
import { variantesRouter } from "./modules/productos/routes/variantes.routes.js";
import { pedidosRouter } from "./modules/pedidos/routes/pedidos.routes.js";
import { appendFileSync, mkdirSync } from "node:fs";

const app = express();
const PORT = 3000;

// Ubicación del servidor compilado
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Registro de eventos del servidor
const logsPath = path.resolve(__dirname, "../../logs");

mkdirSync(logsPath, { recursive: true });

const logFile = path.join(logsPath, "server.log");

function registrarLog(mensaje: string) {
  const fecha = new Date().toISOString();
  const linea = `[${fecha}] ${mensaje}`;

  console.log(linea);

  try {
    appendFileSync(logFile, linea + "\n", "utf8");
  } catch (error) {
    console.error("No fue posible escribir el log:", error);
  }
}

// Ubicación del frontend compilado
const frontendPath = path.resolve(__dirname, "../../frontend/dist");

app.use(cors());
app.use(express.json());
app.use("/api/productos", productosRouter);
app.use("/api/variantes", variantesRouter);
app.use("/api/pedidos", pedidosRouter);
app.use("/api/clientes", clientesRouter);



app.get("/api/salud", (_req: Request, res: Response) => {
  res.json({
    estado: "OK",
    fecha: new Date().toISOString(),
  });
});

// Archivos estáticos del frontend
app.use(express.static(frontendPath));

// Entregar React para las rutas de navegación del frontend
app.get("/{*splat}", (_req: Request, res: Response) => {
  res.sendFile(path.join(frontendPath, "index.html"));
});



const server = app.listen(PORT, () => {
  registrarLog(
    `Servidor ejecutándose en http://localhost:${PORT}`
  );

  registrarLog(
    `Frontend servido desde: ${frontendPath}`
  );
});

// Errores del servidor HTTP
server.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    registrarLog(
      `ERROR: El puerto ${PORT} ya está ocupado.`
    );
  } else {
    registrarLog(
      `ERROR del servidor: ${error.message}`
    );
  }

  process.exitCode = 1;
});

// Cierre controlado
let cerrando = false;

function cerrarServidor(signal: string) {
  if (cerrando) return;

  cerrando = true;

  registrarLog(
    `Solicitud de cierre recibida: ${signal}`
  );

  const temporizador = setTimeout(() => {
    registrarLog(
      "Tiempo de cierre agotado. Cerrando conexiones restantes."
    );

    server.closeAllConnections();
  }, 10000);

  temporizador.unref();

  server.close((error) => {
    clearTimeout(temporizador);

    if (error) {
      registrarLog(
        `ERROR durante el cierre: ${error.message}`
      );

      process.exitCode = 1;
    } else {
      registrarLog(
        "Servidor cerrado correctamente."
      );
    }
  });

  server.closeIdleConnections();
}

process.on("SIGINT", () => {
  cerrarServidor("SIGINT");
});

process.on("SIGTERM", () => {
  cerrarServidor("SIGTERM");
});

// Errores inesperados
process.on("uncaughtException", (error) => {
  registrarLog(
    `ERROR NO CONTROLADO: ${error.stack ?? error.message}`
  );

  process.exitCode = 1;
  cerrarServidor("uncaughtException");
});

process.on("unhandledRejection", (reason) => {
  registrarLog(
    `PROMESA RECHAZADA: ${String(reason)}`
  );

  process.exitCode = 1;
  cerrarServidor("unhandledRejection");
});

