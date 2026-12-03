import { prisma } from "../../../lib/prisma.js";

export class ClientesRepository {

    async obtenerClientes() {
        const clientes = await prisma.cliente.findMany({
            include: {
                pedidos: {
                    select: {
                        estado: true,
                        total: true,
                        saldo: true,
                        fechaPedido: true,
                    },
                },
            },
            orderBy: {
                fechaCreacion: "desc",
            },
        });

        return clientes.map((cliente) => {
            const pedidosNoCancelados = cliente.pedidos.filter(
                (pedido) => pedido.estado !== "CANCELADO",
            );

            const ultimaVisita = cliente.pedidos.reduce<Date | null>(
                (fechaMasReciente, pedido) => {
                    if (
                        !fechaMasReciente ||
                        pedido.fechaPedido > fechaMasReciente
                    ) {
                        return pedido.fechaPedido;
                    }

                    return fechaMasReciente;
                },
                null,
            );

            return {
                ...cliente,
                cantidadPedidos: cliente.pedidos.length,
                saldoPendiente: pedidosNoCancelados.reduce(
                    (total, pedido) => total + pedido.saldo,
                    0,
                ),
                ultimaVisita: ultimaVisita?.toISOString() ?? null,
            };
        });
    }

    async obtenerCliente(id: number) {
        return prisma.cliente.findUnique({
            where: { id },
        })
    }

    async obtenerPedidosCliente(clienteId: number) {
        return prisma.pedido.findMany({
            where: {
                clienteId,
            },
            include: {
                detalles: true,
                pagos: true,
            },
            orderBy: {
                fechaCreacion: "desc",
            },
        });
    }

    async crearCliente(data: any) {
        return prisma.cliente.create({
            data,
        });
    }

    async actualizarCliente(
        id: number,
        data: any,
    ) {
        return prisma.cliente.update({
            where: { id },
            data,
        });
    }
}