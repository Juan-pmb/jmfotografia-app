import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { clientesRouter } from "./modules/clientes/routes/clientes.routes.js";
import express, { type Request, type Response } from "express";
import { formatearTexto } from "./utils/formato.js"
import { productosRouter } from "./modules/productos/routes/productos.routes.js";
import { variantesRouter } from "./modules/productos/routes/variantes.routes.js";
import { pedidosRouter } from "./modules/pedidos/routes/pedidos.routes.js";

const app = express();
const PORT = 3000;

// Ubicación del servidor compilado
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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


app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
  console.log(`Frontend servido desde: ${frontendPath}`);
});

console.log(formatearTexto("   jUaN    esNEider muÑOz osorio   "));