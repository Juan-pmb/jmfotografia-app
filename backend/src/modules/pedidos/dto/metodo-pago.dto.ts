
export const METODOS_PAGO = [
  "EFECTIVO",
  "NEQUI",
  "TRANSFERENCIA",
  "LLAVE BRE-B",
] as const;

export type MetodoPago = (typeof METODOS_PAGO)[number];
