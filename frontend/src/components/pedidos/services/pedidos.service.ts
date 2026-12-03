import type { Pedido } from "../types/tipos";

const API_URL = "http://localhost:3000/api/pedidos";


async function solicitar<T>(
  url: string,
  opciones?: RequestInit
): Promise<T> {
  const respuesta = await fetch(url, {
    ...opciones,
    headers: {
      "Content-Type": "application/json",
      ...opciones?.headers,
    },
  });

  const datos = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    throw new Error(
      datos?.mensaje || "No fue posible completar la operación."
    );
  }

  return datos as T;
}

export function obtenerPedidos(): Promise<Pedido[]> {
  return solicitar<Pedido[]>(API_URL);
}


export interface EditarPedidoDTO {
  clienteId?: number;
  fechaEntrega?: string | null;
  formaEntrega?: string;
  descripcion?: string;
  observaciones?: string;
  detalles?: {
    productoId: number;
    varianteId: number;
    cantidad: number;
  }[];
}

export function actualizarPedido(
  pedidoId: number,
  datos: EditarPedidoDTO
): Promise<Pedido> {
  return solicitar<Pedido>(`${API_URL}/${pedidoId}`, {
    method: "PUT",
    body: JSON.stringify(datos),
  });
}


//FUNCION PARA CREAR PEDIDO
export type MetodoPago =
  | "EFECTIVO"
  | "NEQUI"
  | "TRANSFERENCIA"
  | "LLAVE BRE-B";


export type EstadoPedido =
  | "RECIBIDO"
  | "EN_PRODUCCION"
  | "LISTO_PARA_ENTREGAR"
  | "ENTREGADO"
  | "CANCELADO";


export interface CrearPedidoDTO {
  clienteId: number;
  fechaEntrega?: string;
  formaEntrega?: string;
  observaciones?: string;
  descripcion: string;
  abonoInicial: number;
  metodoPago?: MetodoPago;
  autorizarSinAbono?: boolean;
  detalles: {
    productoId: number;
    varianteId: number;
    cantidad: number;
  }[];
}

export function crearPedido(datos: CrearPedidoDTO): Promise<Pedido> {
  return solicitar<Pedido>(API_URL, {
    method: "POST",
    body: JSON.stringify(datos),
  });
}

// DTO PARA REGISTRAR ABONOS
export interface RegistrarPagoDTO {
  valor: number;
  metodo: MetodoPago;
  referencia?: string;
  observaciones?: string;
}

// REGISTRAR ABONO A UN PEDIDO
export function registrarPago(
  pedidoId: number,
  datos: RegistrarPagoDTO
): Promise<Pedido> {
  return solicitar<Pedido>(`${API_URL}/${pedidoId}/pagos`, {
    method: "POST",
    body: JSON.stringify(datos),
  });
}

// CAMBIAR ESTADO DE UN PEDIDO
export function cambiarEstadoPedido(
  pedidoId: number,
  estado: EstadoPedido
): Promise<Pedido> {
  return solicitar<Pedido>(`${API_URL}/${pedidoId}/estado`, {
    method: "PATCH",
    body: JSON.stringify({ estado }),
  });
}

// CANCELAR PEDIDO
export function cancelarPedido(
  pedidoId: number,
  motivo?: string,
): Promise<Pedido> {
  return solicitar<Pedido>(`${API_URL}/${pedidoId}/cancelar`, {
    method: "PATCH",
    body: JSON.stringify({ motivo }),
  });
}