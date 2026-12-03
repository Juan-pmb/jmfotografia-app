
import { Router } from "express";

import {
  obtenerPedidos,
  obtenerPedido,
  crearPedido,
  registrarPago,
  obtenerCuentasPorCobrar,
  obtenerHistorialPagos,
  editarPedido,
  cambiarEstado,
  cancelarPedido,
} from "../controllers/pedidos.controller.js";

export const pedidosRouter = Router();

pedidosRouter.get("/", obtenerPedidos);
pedidosRouter.get("/cuentas-por-cobrar", obtenerCuentasPorCobrar);
pedidosRouter.get("/historial-pagos", obtenerHistorialPagos);
pedidosRouter.get("/:id", obtenerPedido);
pedidosRouter.post("/", crearPedido);
pedidosRouter.post("/:id/pagos", registrarPago);
pedidosRouter.put("/:id", editarPedido);
pedidosRouter.patch("/:id/estado", cambiarEstado);
pedidosRouter.patch("/:id/cancelar", cancelarPedido);