
import { prisma } from "../../../lib/prisma.js";
import type { EstadoPedido } from "../../../generated/prisma/client.js";

export class PedidosRepository {
  async obtenerPedidos() {
    return prisma.pedido.findMany({
      include: {
        cliente: true,
        detalles: true,
        pagos: true,
      },
      orderBy: {
        fechaCreacion: "desc",
      },
    });
  }

  async obtenerPedido(id: number) {
    return prisma.pedido.findUnique({
      where: { id },
      include: {
        cliente: true,
        detalles: {
          include: {
            producto: true,
            variante: true,
          },
        },
        pagos: true,
      },
    });
  }

  async crearPedido(data: {
    clienteId: number;
    total: number;
    abonoInicial: number;
    metodoPago?: string;
    fechaEntrega?: Date | null;
    formaEntrega?: string | null;
    observaciones?: string | null;
    descripcion?: string | null;
    detalles: {
      productoId: number;
      varianteId: number;
      nombreProducto: string;
      nombreVariante: string;
      cantidad: number;
      precioUnitario: number;
      descuento: number;
      subtotal: number;
    }[];
  }) {
    return prisma.$transaction(async (tx) => {
      const secuencia = await tx.secuenciaPedido.upsert({
        where: { id: 1 },
        create: {
          id: 1,
          siguiente: 2,
        },
        update: {
          siguiente: {
            increment: 1,
          },
        },
      });

      const consecutivo = secuencia.siguiente - 1;
      const numeroPedido = `JM${String(consecutivo).padStart(4, "0")}`;

      return tx.pedido.create({
        data: {
          numeroPedido,
          clienteId: data.clienteId,
          fechaEntrega: data.fechaEntrega,
          formaEntrega: data.formaEntrega,
          observaciones: data.observaciones,
          descripcion: data.descripcion,
          
          total: data.total,
          totalAbonado: data.abonoInicial,
          saldo: data.total - data.abonoInicial,

          detalles: {
            create: data.detalles,
          },

          ...(data.abonoInicial > 0
            ? {
              pagos: {
                create: {
                  valor: data.abonoInicial,
                  metodo: data.metodoPago!,
                },
              },
            }
            : {}),
        },
        include: {
          cliente: true,
          detalles: true,
          pagos: true,
        },
      });
    });
  }

  async registrarPago(data: {
    pedidoId: number;
    valor: number;
    metodo: string;
    referencia?: string;
    observaciones?: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const pedido = await tx.pedido.findUnique({
        where: { id: data.pedidoId },
      });

      if (!pedido) {
        throw new Error("Pedido no encontrado");
      }

      if (pedido.estado === "CANCELADO" || pedido.estado === "ENTREGADO") {
        throw new Error(
          `No se pueden registrar pagos en un pedido ${pedido.estado}`,
        );
      }

      if (data.valor > pedido.saldo) {
        throw new Error("El abono no puede superar el saldo pendiente");
      }

      const pago = await tx.pago.create({
        data: {
          pedidoId: data.pedidoId,
          valor: data.valor,
          metodo: data.metodo,
          referencia: data.referencia,
          observaciones: data.observaciones,
        },
      });

      const nuevoTotalAbonado = pedido.totalAbonado + data.valor;
      const nuevoSaldo = pedido.total - nuevoTotalAbonado;

      await tx.pedido.update({
        where: { id: data.pedidoId },
        data: {
          totalAbonado: nuevoTotalAbonado,
          saldo: nuevoSaldo,
        },
      });

      return {
        pago,
        total: pedido.total,
        totalAbonado: nuevoTotalAbonado,
        saldo: nuevoSaldo,
      };
    });
  }

  async obtenerPedidosPendientes() {
    return prisma.pedido.findMany({
      where: {
        saldo: {
          gt: 0,
        },
        estado: {
          not: "CANCELADO",
        },
      },
      include: {
        cliente: true,
        pagos: true,
      },
      orderBy: {
        fechaCreacion: "desc",
      },
    });
  }

  async obtenerHistorialPagos() {
    return prisma.pago.findMany({
      include: {
        pedido: {
          include: {
            cliente: true,
          },
        },
      },
      orderBy: {
        fechaPago: "desc",
      },
    });
  }

  async actualizarPedido(
    id: number,
    data: {
      estadoEsperado: "RECIBIDO";
      totalAbonadoEsperado: number;
      fechaEntrega?: Date | null;
      formaEntrega?: string;
      observaciones?: string;
      descripcion?: string;
      total?: number;
      saldo?: number;
      detalles?: {
        productoId: number;
        varianteId: number;
        cantidad: number;
        nombreProducto: string;
        nombreVariante: string;
        precioUnitario: number;
        subtotal: number;
      }[];
    },
  ) {
    return prisma.$transaction(async (tx) => {
      const resultado = await tx.pedido.updateMany({
        where: {
          id,
          estado: data.estadoEsperado,
          totalAbonado: data.totalAbonadoEsperado,
        },
        data: {
          ...(data.descripcion !== undefined && {
            descripcion: data.descripcion,
          }),
          ...(data.fechaEntrega !== undefined && {
            fechaEntrega: data.fechaEntrega,
          }),
          ...(data.formaEntrega !== undefined && {
            formaEntrega: data.formaEntrega,
          }),
          ...(data.observaciones !== undefined && {
            observaciones: data.observaciones,
          }),
          ...(data.total !== undefined && {
            total: data.total,
          }),
          ...(data.saldo !== undefined && {
            saldo: data.saldo,
          }),
        },
      });

      if (resultado.count !== 1) {
        throw new Error(
          "El pedido cambió mientras se editaba. Consulta nuevamente el pedido.",
        );
      }

      if (data.detalles !== undefined) {
        await tx.detallePedido.deleteMany({
          where: { pedidoId: id },
        });

        await tx.detallePedido.createMany({
          data: data.detalles.map((detalle) => ({
            pedidoId: id,
            ...detalle,
          })),
        });
      }

      return tx.pedido.findUnique({
        where: { id },
        include: {
          cliente: true,
          detalles: true,
          pagos: true,
        },
      });
    });
  }

  async cambiarEstado(
    id: number,
    estadoActual: EstadoPedido,
    estadoNuevo: EstadoPedido,
  ) {
    return prisma.$transaction(async (tx) => {
      const resultado = await tx.pedido.updateMany({
        where: {
          id,
          estado: estadoActual,
        },
        data: {
          estado: estadoNuevo,
        },
      });

      if (resultado.count !== 1) {
        throw new Error(
          "El pedido cambió mientras se actualizaba. Consulta nuevamente el pedido.",
        );
      }

      return tx.pedido.findUnique({
        where: { id },
        include: {
          cliente: true,
          detalles: true,
          pagos: true,
        },
      });
    });
  }

  async cancelarPedido(
    id: number,
    estadoEsperado: "RECIBIDO" | "EN_PRODUCCION",
    motivo?: string,
  ) {
    return prisma.$transaction(async (tx) => {
      const pedido = await tx.pedido.findUnique({
        where: { id },
        include: { pagos: true },
      });

      if (!pedido) {
        throw new Error("Pedido no encontrado");
      }

      if (pedido.estado !== estadoEsperado) {
        throw new Error(
          "El estado del pedido cambió. Consulta nuevamente el pedido antes de cancelarlo.",
        );
      }

      const totalPagado = pedido.pagos.reduce(
        (total, pago) => total + pago.valor,
        0,
      );

      if (totalPagado !== pedido.totalAbonado) {
        throw new Error(
          "Los pagos registrados no coinciden con el total abonado. Revisa el historial antes de cancelar.",
        );
      }

      // Si está RECIBIDO, se devuelve el 100 % de los pagos.
      if (estadoEsperado === "RECIBIDO" && totalPagado > 0) {
        await tx.devolucion.create({
          data: {
            pedidoId: id,
            valor: totalPagado,
            observaciones:
              "Devolución por cancelación de pedido en estado RECIBIDO",
          },
        });
      }

      // Si está EN_PRODUCCION, no se realiza devolución.
      const resultado = await tx.pedido.updateMany({
        where: {
          id,
          estado: estadoEsperado,
        },
        data: {
          estado: "CANCELADO",
          saldo: 0,
          motivoCancelacion: motivo ?? null,
        },
      });

      if (resultado.count !== 1) {
        throw new Error(
          "El pedido cambió mientras se cancelaba. Consulta nuevamente el pedido.",
        );
      }

      return tx.pedido.findUnique({
        where: { id },
        include: {
          cliente: true,
          detalles: true,
          pagos: true,
          devoluciones: true,
        },
      });
    });
  }

}
