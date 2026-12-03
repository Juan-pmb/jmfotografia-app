import { useState } from "react";
import type { Cliente, PedidoCliente, EstadoPedido  } from "./types/tipos";

type ClienteHistorialProps = {
  cliente: Cliente;
  pedidos: PedidoCliente[];
  formatearDinero: (valor: number) => string;
  onAbrirPedido: (numeroPedido: string) => void;
  onVolver: () => void;
};



function obtenerClaseEstado(estado: EstadoPedido) {
  const clases: Record<EstadoPedido, string> = {
    RECIBIDO: "estado--alerta",
    EN_PRODUCCION: "estado--produccion",
    LISTO_PARA_ENTREGAR: "estado--listo",
    ENTREGADO: "estado--exito",
    CANCELADO: "estado--error",
  };

  return clases[estado];
}

const nombresEstado: Record<EstadoPedido, string> = {
  RECIBIDO: "Recibido",
  EN_PRODUCCION: "En producción",
  LISTO_PARA_ENTREGAR: "Listo para entregar",
  ENTREGADO: "Entregado",
  CANCELADO: "Cancelado",
};

function ClienteHistorial({
  cliente,
  pedidos,
  formatearDinero,
  onVolver,
  onAbrirPedido,
}: ClienteHistorialProps) {
  const [estadoFiltro, setEstadoFiltro] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const pedidosNoCancelados = pedidos.filter(
    (pedido) => pedido.estado !== "CANCELADO",
  );

  const totalComprado = pedidosNoCancelados.reduce(
    (total, pedido) => total + pedido.total,
    0,
  );

  const saldoPendiente = pedidosNoCancelados.reduce(
    (total, pedido) => total + pedido.saldo,
    0,
  );

  const pedidosFiltrados = pedidos.filter((pedido) => {
    const coincideEstado =
      !estadoFiltro || pedido.estado === estadoFiltro;

    const termino = busqueda.trim().toLowerCase();

    const coincideBusqueda =
      !termino ||
      pedido.id.toLowerCase().includes(termino) ||
      pedido.producto.toLowerCase().includes(termino);

    return coincideEstado && coincideBusqueda;
  });

  return (
    <section className="cliente-pagina">
      <div className="cliente-pagina-navegacion">
        <button type="button" onClick={onVolver}>
          ← Volver a clientes
        </button>

        <span>/</span>

        <strong>
          {cliente.nombres} {cliente.apellidos}
        </strong>
      </div>

      <div className="superficie cliente-pagina-encabezado">
        <div className="cliente-pagina-identidad">
          <span className="cliente-pagina-avatar">
            {cliente.nombres.charAt(0)}
            {cliente.apellidos.charAt(0)}
          </span>

          <div>
            <h2>
              {cliente.nombres} {cliente.apellidos}
            </h2>

            <p>
              {cliente.telefono}
              {cliente.correo ? ` · ${cliente.correo}` : ""}
            </p>
          </div>
        </div>

        <div className="cliente-pagina-acciones">

          <button
            type="button"
            className="boton boton--principal cliente-accion-principal"
          >
            Nuevo pedido
          </button>
        </div>
      </div>

      <div className="cliente-pagina-resumen">
        <article>
          <span>Pedidos realizados</span>
          <strong>{pedidos.length}</strong>
        </article>

        <article>
          <span>Total comprado</span>
          <strong>{formatearDinero(totalComprado)}</strong>
        </article>

        <article>
          <span>Saldo pendiente</span>
          <strong
            className={
              saldoPendiente > 0 ? "saldo-pendiente" : "saldo-cero"
            }
          >
            {formatearDinero(saldoPendiente)}
          </strong>
        </article>

        <article>
          <span>Última visita</span>
          <strong>{cliente.ultimaVisita}</strong>
        </article>
      </div>

      <div className="superficie cliente-pagina-panel">
        <div className="cliente-pagina-panel-encabezado">
          <div>
            <h3>Historial de pedidos</h3>
            <p>Todos los trabajos registrados para este cliente.</p>
          </div>

          <div className="cliente-pagina-filtros">
            <input
              className="campo"
              type="search"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              placeholder="Buscar pedido o producto"
            />

            <select className="campo" defaultValue="" value={estadoFiltro}
              onChange={(evento) => setEstadoFiltro(evento.target.value)}>
              <option value="">Todos los estados</option>
              <option value="RECIBIDO">Recibido</option>
              <option value="EN_PRODUCCION">En producción</option>
              <option value="LISTO_PARA_ENTREGAR">
                Listo para entregar
              </option>
              <option value="ENTREGADO">Entregado</option>
              <option value="CANCELADO">Cancelado</option>
            </select>
          </div>
        </div>

        <div className="cliente-pagina-tabla-contenedor">
          <table className="tabla cliente-pagina-tabla">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Fecha</th>
                <th>Producto principal</th>
                <th>Total</th>
                <th>Saldo</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>

            <tbody>
              {pedidosFiltrados.map((pedido) => (
                <tr key={pedido.id}>
                  <td>
                    <strong>{pedido.id}</strong>
                  </td>
                  <td>{new Date(pedido.fecha).toLocaleDateString("es-CO")}</td>
                  <td>{pedido.producto}</td>
                  <td>{formatearDinero(pedido.total)}</td>
                  <td>
                    <strong
                      className={
                        pedido.saldo > 0
                          ? "saldo-pendiente"
                          : "saldo-cero"
                      }
                    >
                      {formatearDinero(pedido.saldo)}
                    </strong>
                  </td>
                  <td>
                    <span
                      className={`estado ${obtenerClaseEstado(pedido.estado)}`}
                    >
                      {nombresEstado[pedido.estado]}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="boton boton--secundario clientes-boton-ver"
                      onClick={() => onAbrirPedido(pedido.id)}
                    >
                      Abrir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {pedidosFiltrados.length === 0 && (
            <div className="cliente-sin-pedidos">
              <span>📸</span>
              <strong>No hay pedidos registrados</strong>
              <p>Crea el primer pedido para comenzar el historial.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default ClienteHistorial;