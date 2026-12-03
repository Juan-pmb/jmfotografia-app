export type EstadoPedido =
  | "RECIBIDO"
  | "EN_PRODUCCION"
  | "LISTO_PARA_ENTREGAR"
  | "ENTREGADO"
  | "CANCELADO";

export type Cliente = {
  id: number;
  nombres: string;
  apellidos: string;
  documento: string;
  telefono: string;
  correo: string;
  observaciones?: string;
  cantidadPedidos: number;
  saldoPendiente: number;
  ultimaVisita: string;
  activo: boolean;
  fechaCreacion: string;
};

export type PedidoCliente = {
  id: string;
  clienteId: number;
  fecha: string;
  producto: string;
  total: number;
  saldo: number;
  estado: EstadoPedido;
};

export type FormularioCliente = {
  nombres: string;
  apellidos: string;
  documento: string;
  telefono: string;
  correo: string;
  observaciones: string;
};