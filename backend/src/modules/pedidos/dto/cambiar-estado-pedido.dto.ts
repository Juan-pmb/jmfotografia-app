
export const ESTADOS_DESTINO_PEDIDO = [
  "EN_PRODUCCION",
  "LISTO_PARA_ENTREGAR",
  "ENTREGADO",
] as const;

export type EstadoDestinoPedido =
  (typeof ESTADOS_DESTINO_PEDIDO)[number];

export interface CambiarEstadoPedidoDTO {
  estado: EstadoDestinoPedido;
}
