export type EstadoPedido =
  | "RECIBIDO"
  | "EN_PRODUCCION"
  | "LISTO_PARA_ENTREGAR"
  | "ENTREGADO"
  | "CANCELADO";

export interface ClientePedido {
  id: number;
  nombres: string;
  apellidos: string;
  documento: string;
  telefono: string;
  correo: string | null;
}

export interface DetallePedido {
  id: number;
  pedidoId: number;
  productoId: number;
  varianteId: number;
  nombreProducto: string;
  nombreVariante: string;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
  subtotal: number;
}

export interface PagoPedido {
  id: number;
  pedidoId: number;
  fechaPago: string;
  valor: number;
  metodo: string;
  referencia: string | null;
  observaciones: string | null;
}

export interface Pedido {
  id: number;
  numeroPedido: string;
  clienteId: number;
  fechaPedido: string;
  fechaEntrega: string | null;
  estado: EstadoPedido;
  formaEntrega: string;
  total: number;
  totalAbonado: number;
  saldo: number;
  observaciones: string | null;
  descripcion?: string | null;
  motivoCancelacion: string | null;
  cliente: ClientePedido;
  detalles: DetallePedido[];
  pagos: PagoPedido[];
}