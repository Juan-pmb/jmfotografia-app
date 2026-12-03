import type { MetodoPago } from "./metodo-pago.dto.js";

export interface CrearPedidoDTO {
  clienteId: number;
  fechaEntrega?: string;
  formaEntrega?: string;
  observaciones?: string;

  abonoInicial?: number;
  metodoPago?: MetodoPago;
  autorizarSinAbono?: boolean;

  detalles: CrearDetallePedidoDTO[];
}

export interface CrearDetallePedidoDTO {
  productoId: number;
  varianteId: number;
  cantidad: number;
}
