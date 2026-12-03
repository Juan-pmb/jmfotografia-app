
import type { Request, Response } from "express";
import { PedidosService } from "../services/pedidos.service.js";

const pedidosService = new PedidosService();

function obtenerId(valor: string | string[]): number {
  if (Array.isArray(valor)) {
    return Number.NaN;
  }

  return Number(valor);
}

function responderError(error: unknown, res: Response) {
  const mensaje =
    error instanceof Error ? error.message : "Error interno del servidor.";

  // Recurso inexistente
  if (
    mensaje.includes("no encontrado") ||
    mensaje.includes("no encontrada")
  ) {
    return res.status(404).json({ mensaje });
  }

  // Conflictos con el estado o modificaciones simultáneas
  if (
    mensaje.includes("cambió mientras") ||
    mensaje.includes("cambió. Consulta nuevamente")
  ) {
    return res.status(409).json({ mensaje });
  }

  // Validaciones y reglas de negocio
  if (
    mensaje.includes("no es válido") ||
    mensaje.includes("debe ser") ||
    mensaje.includes("obligatorio") ||
    mensaje.includes("mayor que cero") ||
    mensaje.includes("al menos un producto") ||
    mensaje.includes("no pertenece") ||
    mensaje.includes("No se permite") ||
    mensaje.includes("No se pueden registrar pagos") ||
    mensaje.includes("ya está pagado") ||
    mensaje.includes("supera el saldo") ||
    mensaje.includes("no puede superar el saldo") ||
    mensaje.includes("no se puede entregar") ||
    mensaje.includes("no coinciden con el total abonado")
  ) {
    return res.status(400).json({ mensaje });
  }

  return res.status(500).json({ mensaje });
}

export async function obtenerPedidos(req: Request, res: Response) {
  try {
    const pedidos = await pedidosService.obtenerPedidos();

    return res.json(pedidos);
  } catch (error) {
    return responderError(error, res);
  }
}

export async function obtenerPedido(req: Request, res: Response) {
  try {
    const id = obtenerId(req.params.id);
    const pedido = await pedidosService.obtenerPedido(id);

    return res.json(pedido);
  } catch (error) {
    return responderError(error, res);
  }
}

export async function crearPedido(req: Request, res: Response) {
  try {
    const pedido = await pedidosService.crearPedido(req.body);

    return res.status(201).json(pedido);
  } catch (error) {
    return responderError(error, res);
  }
}


export async function registrarPago(req: Request, res: Response) {
  try {
    const pedidoId = obtenerId(req.params.id);

    const pago = await pedidosService.registrarPago({
      ...req.body,
      pedidoId,
    });

    return res.status(201).json(pago);
  } catch (error) {
    return responderError(error, res);
  }
}

export async function obtenerCuentasPorCobrar(
  _req: Request,
  res: Response,
) {
  try {
    const cuentas = await pedidosService.obtenerCuentasPorCobrar();
    return res.json(cuentas);
  } catch (error) {
    return responderError(error, res);
  }
}

export async function obtenerHistorialPagos(
  _req: Request,
  res: Response,
) {
  try {
    const historial = await pedidosService.obtenerHistorialPagos();
    return res.json(historial);
  } catch (error) {
    return responderError(error, res);
  }
}

export async function editarPedido(req: Request, res: Response) {
  try {
    const id = obtenerId(req.params.id);

    const pedido = await pedidosService.editarPedido(id, req.body);

    return res.json(pedido);
  } catch (error) {
    return responderError(error, res);
  }
}

export async function cambiarEstado(req: Request, res: Response) {
  try {
    const id = obtenerId(req.params.id);
    const { estado } = req.body;

    const pedido = await pedidosService.cambiarEstado(id, estado);

    return res.json(pedido);
  } catch (error) {
    return responderError(error, res);
  }
}

export async function cancelarPedido(req: Request, res: Response) {
  try {
    const id = obtenerId(req.params.id);
    const { motivo } = req.body;
    const pedido = await pedidosService.cancelarPedido(id, motivo);

    return res.json(pedido);
  } catch (error) {
    return responderError(error, res);
  }
}