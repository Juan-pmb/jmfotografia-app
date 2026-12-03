
export interface EditarPedidoDTO {
  fechaEntrega?: string | null;
  formaEntrega?: string;
  descripcion?: string;
  observaciones?: string;
  detalles?: EditarDetallePedidoDTO[];
}

export interface EditarDetallePedidoDTO {
  productoId: number;
  varianteId: number;
  cantidad: number;
}
