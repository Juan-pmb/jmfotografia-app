
import { PedidosRepository } from "../repositories/pedidos.repository.js";
import { ProductosRepository } from "../../productos/repositories/productos.repository.js";
import { VariantesRepository } from "../../productos/repositories/variantes.repository.js";
import { ClientesRepository } from "../../clientes/repositories/clientes.repository.js";

import {
  METODOS_PAGO,
  type MetodoPago,
} from "../dto/metodo-pago.dto.js";

import type { EditarPedidoDTO } from "../dto/editar-pedido.dto.js";

import type { EstadoPedido } from "../../../generated/prisma/client.js";

export class PedidosService {
  private pedidosRepository = new PedidosRepository();
  private productosRepository = new ProductosRepository();
  private variantesRepository = new VariantesRepository();
  private clientesRepository = new ClientesRepository();

  async crearPedido(data: {
    clienteId: number;
    fechaEntrega?: string;
    formaEntrega?: string;
    observaciones?: string;
    descripcion: string;
    abonoInicial?: number;
    metodoPago?: MetodoPago;
    autorizarSinAbono?: boolean;
    detalles: {
      productoId: number;
      varianteId: number;
      cantidad: number;
    }[];
  }) {
    if (!Number.isInteger(data.clienteId) || data.clienteId <= 0) {
      throw new Error("El ID del cliente no es válido");
    }

    if (!Array.isArray(data.detalles) || data.detalles.length === 0) {
      throw new Error("El pedido debe tener al menos un producto");
    }

    if (
      typeof data.descripcion !== "string" ||
      !data.descripcion.trim()
    ) {
      throw new Error("La descripción del trabajo es obligatoria");
    }

    const cliente = await this.clientesRepository.obtenerCliente(
      data.clienteId,
    );

    if (!cliente || !cliente.activo) {
      throw new Error("Cliente no encontrado o inactivo");
    }

    const detallesPedido = [];

    for (const detalle of data.detalles) {
      if (
        !Number.isInteger(detalle.productoId) ||
        detalle.productoId <= 0
      ) {
        throw new Error("El ID del producto no es válido");
      }

      if (
        !Number.isInteger(detalle.varianteId) ||
        detalle.varianteId <= 0
      ) {
        throw new Error("El ID de la variante no es válido");
      }

      if (!Number.isInteger(detalle.cantidad) || detalle.cantidad <= 0) {
        throw new Error("La cantidad debe ser un número entero mayor que cero");
      }

      const producto = await this.productosRepository.obtenerProducto(
        detalle.productoId,
      );

      if (!producto || !producto.activo) {
        throw new Error("Producto no encontrado o inactivo");
      }

      const variante = await this.variantesRepository.obtenerPorId(
        detalle.varianteId,
      );

      if (!variante || !variante.activo) {
        throw new Error("Variante no encontrada o inactiva");
      }

      if (variante.productoId !== producto.id) {
        throw new Error("La variante no pertenece al producto seleccionado");
      }

      const precioUnitario = variante.precioBase;
      const subtotal = precioUnitario * detalle.cantidad;

      detallesPedido.push({
        productoId: producto.id,
        varianteId: variante.id,
        nombreProducto: producto.nombre,
        nombreVariante: variante.nombre,
        cantidad: detalle.cantidad,
        precioUnitario,
        descuento: 0,
        subtotal,
      });
    }

    const total = detallesPedido.reduce(
      (acumulado, detalle) => acumulado + detalle.subtotal,
      0,
    );


    const abonoInicial =
      data.abonoInicial === undefined
        ? Math.round(total * 0.5)
        : data.abonoInicial;

    if (
      !Number.isInteger(abonoInicial) ||
      abonoInicial < 0 ||
      abonoInicial > total
    ) {
      throw new Error("El abono inicial no es válido");
    }

    if (abonoInicial === 0 && data.autorizarSinAbono !== true) {
      throw new Error("Debes autorizar la creación del pedido sin abono");
    }

    if (abonoInicial > 0 && !data.metodoPago?.trim()) {
      throw new Error("El método de pago es obligatorio para registrar el abono");
    }

    if (
      abonoInicial > 0 &&
      !METODOS_PAGO.includes(data.metodoPago as MetodoPago)
    ) {
      throw new Error("El método de pago no es válido");
    }

    const metodoPago = data.metodoPago?.trim();


    let fechaEntrega: Date | null = null;

    if (data.fechaEntrega) {
      fechaEntrega = new Date(data.fechaEntrega);

      if (Number.isNaN(fechaEntrega.getTime())) {
        throw new Error("La fecha de entrega no es válida");
      }
    }

    return this.pedidosRepository.crearPedido({
      clienteId: data.clienteId,
      total,
      abonoInicial,
      metodoPago,
      fechaEntrega,
      formaEntrega: data.formaEntrega,
      observaciones: data.observaciones,
      descripcion: data.descripcion.trim(),
      detalles: detallesPedido,
    });
  }

  async obtenerPedidos() {
    return this.pedidosRepository.obtenerPedidos();
  }

  async obtenerPedido(id: number) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("El ID del pedido no es válido");
    }

    const pedido = await this.pedidosRepository.obtenerPedido(id);

    if (!pedido) {
      throw new Error("Pedido no encontrado");
    }

    return pedido;
  }


  async registrarPago(data: {
    pedidoId: number;
    valor: number;
    metodo: MetodoPago;
    referencia?: string;
    observaciones?: string;
  }) {
    if (!Number.isInteger(data.pedidoId) || data.pedidoId <= 0) {
      throw new Error("El ID del pedido no es válido");
    }

    if (!Number.isInteger(data.valor) || data.valor <= 0) {
      throw new Error("El valor del abono debe ser mayor que cero");
    }

    if (!METODOS_PAGO.includes(data.metodo)) {
      throw new Error("El método de pago no es válido");
    }

    const pedido = await this.pedidosRepository.obtenerPedido(data.pedidoId);

    if (!pedido) {
      throw new Error("Pedido no encontrado");
    }

    if (pedido.estado === "CANCELADO" || pedido.estado === "ENTREGADO") {
      throw new Error(
        `No se pueden registrar pagos en un pedido ${pedido.estado}`,
      );
    }

    if (pedido.saldo <= 0) {
      throw new Error("Este pedido ya está pagado completamente");
    }

    if (data.valor > pedido.saldo) {
      throw new Error("El abono supera el saldo pendiente");
    }

    return this.pedidosRepository.registrarPago(data);
  }

  async obtenerCuentasPorCobrar() {
    const pedidos = await this.pedidosRepository.obtenerPedidosPendientes();

    const totalPorCobrar = pedidos.reduce(
      (acumulado, pedido) => acumulado + pedido.saldo,
      0,
    );

    return {
      totalPorCobrar,
      cantidadPedidos: pedidos.length,
      pedidos,
    };
  }

  async obtenerHistorialPagos() {
    const pagos = await this.pedidosRepository.obtenerHistorialPagos();

    const totalRecaudado = pagos.reduce(
      (acumulado, pago) => acumulado + pago.valor,
      0,
    );

    return {
      totalRecaudado,
      cantidadPagos: pagos.length,
      pagos,
    };
  }

  async editarPedido(id: number, data: EditarPedidoDTO) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("ID de pedido inválido");
    }

    const pedido = await this.pedidosRepository.obtenerPedido(id);

    if (!pedido) {
      throw new Error("Pedido no encontrado");
    }

    if (pedido.estado !== "RECIBIDO") {
      throw new Error("Solo se pueden editar pedidos en estado RECIBIDO");
    }



    let detallesActualizados:
      | {
        productoId: number;
        varianteId: number;
        cantidad: number;
        nombreProducto: string;
        nombreVariante: string;
        precioUnitario: number;
        subtotal: number;
      }[]
      | undefined;

    let nuevoTotal = pedido.total;
    let nuevoSaldo = pedido.saldo;

    if (data.detalles !== undefined) {
      if (!Array.isArray(data.detalles) || data.detalles.length === 0) {
        throw new Error("El pedido debe tener al menos un producto");
      }

      detallesActualizados = [];

      for (const detalle of data.detalles) {
        if (!Number.isInteger(detalle.productoId) || detalle.productoId <= 0) {
          throw new Error("El producto seleccionado no es válido");
        }

        if (!Number.isInteger(detalle.varianteId) || detalle.varianteId <= 0) {
          throw new Error("La variante seleccionada no es válida");
        }

        if (!Number.isInteger(detalle.cantidad) || detalle.cantidad <= 0) {
          throw new Error("La cantidad debe ser un entero positivo");
        }

        const producto = await this.productosRepository.obtenerProducto(
          detalle.productoId,
        );

        if (!producto || !producto.activo) {
          throw new Error("El producto no existe o está inactivo");
        }

        const variante = await this.variantesRepository.obtenerPorId(
          detalle.varianteId,
        );

        if (
          !variante ||
          !variante.activo ||
          variante.productoId !== detalle.productoId
        ) {
          throw new Error("La variante no es válida para el producto seleccionado");
        }

        const subtotal = variante.precioBase * detalle.cantidad;

        detallesActualizados.push({
          productoId: producto.id,
          varianteId: variante.id,
          cantidad: detalle.cantidad,
          nombreProducto: producto.nombre,
          nombreVariante: variante.nombre,
          precioUnitario: variante.precioBase,
          subtotal,
        });
      }

      nuevoTotal = detallesActualizados.reduce(
        (acumulado, detalle) => acumulado + detalle.subtotal,
        0,
      );

      nuevoSaldo = nuevoTotal - pedido.totalAbonado;

      if (nuevoSaldo < 0) {
        throw new Error(
          "El nuevo total no puede ser inferior al dinero que ya abonó el cliente",
        );
      }
    }

    let fechaEntrega: Date | null | undefined;

    if (data.fechaEntrega !== undefined) {
      if (data.fechaEntrega === null || data.fechaEntrega === "") {
        fechaEntrega = null;
      } else {
        fechaEntrega = new Date(data.fechaEntrega);

        if (Number.isNaN(fechaEntrega.getTime())) {
          throw new Error("La fecha de entrega no es válida");
        }
      }
    }


    let descripcion: string | undefined;

    if (data.descripcion !== undefined) {
      if (typeof data.descripcion !== "string" || !data.descripcion.trim()) {
        throw new Error("La descripción del trabajo es obligatoria");
      }

      descripcion = data.descripcion.trim();
    }


    return this.pedidosRepository.actualizarPedido(id, {
      estadoEsperado: "RECIBIDO",
      totalAbonadoEsperado: pedido.totalAbonado,
      fechaEntrega,
      formaEntrega: data.formaEntrega,
      observaciones: data.observaciones,
      descripcion,
      total: data.detalles !== undefined ? nuevoTotal : undefined,
      saldo: data.detalles !== undefined ? nuevoSaldo : undefined,
      detalles: detallesActualizados,
    });
  }


  async cambiarEstado(id: number, estado: EstadoPedido) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("El ID del pedido no es válido");
    }

    const pedido = await this.pedidosRepository.obtenerPedido(id);

    if (!pedido) {
      throw new Error("Pedido no encontrado");
    }

    const transicionesPermitidas: Record<string, string[]> = {
      RECIBIDO: ["EN_PRODUCCION", "CANCELADO"],
      EN_PRODUCCION: ["LISTO_PARA_ENTREGAR", "CANCELADO"],
      LISTO_PARA_ENTREGAR: ["ENTREGADO"],
    };

    const estadosPermitidos = transicionesPermitidas[pedido.estado] ?? [];

    if (!estadosPermitidos.includes(estado)) {
      throw new Error(
        `No se permite cambiar el pedido de ${pedido.estado} a ${estado}`,
      );
    }

    if (estado === "ENTREGADO" && pedido.saldo > 0) {
      throw new Error(
        "No se puede entregar un pedido que tenga saldo pendiente",
      );
    }

    return this.pedidosRepository.cambiarEstado(id, pedido.estado, estado);
  }

  async cancelarPedido(id: number, motivo?: string) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("El ID del pedido no es válido");
    }

    const pedido = await this.pedidosRepository.obtenerPedido(id);

    if (!pedido) {
      throw new Error("Pedido no encontrado");
    }

    const motivoLimpio = motivo?.trim() || undefined;

    if (pedido.estado === "RECIBIDO") {
      return this.pedidosRepository.cancelarPedido(
        id,
        "RECIBIDO",
        motivoLimpio,
      );
    }

    if (pedido.estado === "EN_PRODUCCION") {
      return this.pedidosRepository.cancelarPedido(
        id,
        "EN_PRODUCCION",
        motivoLimpio,
      );
    }

    throw new Error(
      `No se permite cancelar un pedido en estado ${pedido.estado}`,
    );
  }

}
