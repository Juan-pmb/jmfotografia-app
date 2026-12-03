import type { Cliente, PedidoCliente, EstadoPedido } from "./types/tipos";
import { useEffect } from "react";
type ClienteFichaProps = {
  cliente: Cliente;
  pedidos: PedidoCliente[];
  onCambiarEstado: () => void;
  cambiandoEstado: boolean;
  formatearDinero: (valor: number) => string;
  onCerrar: () => void;
  onVerHistorial: () => void;
  onEditar: () => void;
  onCrearPedido: (cliente: Cliente) => void;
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



function ClienteFicha({
  cliente,
  pedidos,
  formatearDinero,
  onCerrar,
  onVerHistorial,
  onEditar,
  onCambiarEstado,
  cambiandoEstado,
  onCrearPedido,
}: ClienteFichaProps) {
  const ultimosPedidos = pedidos.slice(0, 3);

  const ultimoPedido = pedidos.reduce<PedidoCliente | null>(
    (ultimo, pedido) => {
      if (!ultimo) return pedido;

      return new Date(pedido.fecha) > new Date(ultimo.fecha)
        ? pedido
        : ultimo;
    },
    null,
  );

  const ultimaVisita = ultimoPedido
    ? new Date(ultimoPedido.fecha).toLocaleDateString("es-CO")
    : "Sin pedidos";

  const pedidosNoCancelados = pedidos.filter(
    (pedido) => pedido.estado !== "CANCELADO",
  );

  useEffect(() => {
    const overflowAnterior = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = overflowAnterior;
    };
  }, []);

  const totalComprado = pedidosNoCancelados.reduce(
    (total, pedido) => total + pedido.total,
    0,
  );

  const saldoPendiente = pedidosNoCancelados.reduce(
    (total, pedido) => total + pedido.saldo,
    0,
  );

  return (
    <div className="cliente-ficha-fondo" onMouseDown={onCerrar}>
      <aside
        className="cliente-ficha"
        onMouseDown={(evento) => evento.stopPropagation()}
      >
        <div className="cliente-ficha-superior">
          <button
            type="button"
            className="clientes-modal-cerrar"
            onClick={onCerrar}
            aria-label="Cerrar ficha"
          >
            ×
          </button>
        </div>

        <span className="cliente-ficha-avatar">
          {cliente.nombres.charAt(0)}
          {cliente.apellidos.charAt(0)}
        </span>

        <h2>
          {cliente.nombres} {cliente.apellidos}
        </h2>

        <p>{cliente.telefono}</p>


        <div className="cliente-ficha-acciones">
          <button
            type="button"
            className="boton boton--secundario"
            onClick={onEditar}
          >
            Editar cliente
          </button>


          <button
            type="button"
            className={`boton ${cliente.activo
              ? "boton--peligro"
              : "boton--exito "
              }`}
            onClick={onCambiarEstado}
            disabled={cambiandoEstado}
          >
            {cambiandoEstado
              ? "Procesando..."
              : cliente.activo
                ? "Desactivar"
                : "Reactivar"}
          </button>

        </div>


        <section className="cliente-ficha-seccion">
          <h3>Información del cliente</h3>

          <div className="cliente-ficha-datos">
            <div>
              <span>Documento</span>
              <strong>{cliente.documento || "No registrado"}</strong>
            </div>

            <div>
              <span>Correo</span>
              <strong>{cliente.correo || "No registrado"}</strong>
            </div>

            <div>
              <span>Última visita</span>
              <strong>{ultimaVisita}</strong>
            </div>
          </div>
        </section>

        <section className="cliente-ficha-seccion">
          <h3>Resumen</h3>

          <div className="cliente-resumen-grid">
            <article>
              <span>Pedidos</span>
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
                  saldoPendiente > 0
                    ? "saldo-pendiente"
                    : "saldo-cero"
                }
              >
                {formatearDinero(saldoPendiente)}
              </strong>
            </article>
          </div>
        </section>

        <section className="cliente-ficha-seccion">
          <div className="cliente-historial-encabezado">
            <h3>Últimos pedidos</h3>
            <p>Los tres trabajos más recientes.</p>
          </div>

          <div className="cliente-historial">
            {ultimosPedidos.length > 0 ? (
              ultimosPedidos.map((pedido) => (
                <article
                  key={pedido.id}
                  className="cliente-pedido-tarjeta"
                >
                  <div className="cliente-pedido-superior">
                    <div>
                      <strong>{pedido.id}</strong>
                      <span>
                        {new Date(pedido.fecha).toLocaleDateString("es-CO")}
                      </span>
                    </div>

                    <span className={`estado ${obtenerClaseEstado(pedido.estado)}`}>
                      {nombresEstado[pedido.estado]}
                    </span>
                  </div>

                  <h4>{pedido.producto}</h4>

                  <div className="cliente-pedido-valores">
                    <div>
                      <span>Total</span>
                      <strong>
                        {formatearDinero(pedido.total)}
                      </strong>
                    </div>

                    <div>
                      <span>Saldo</span>
                      <strong
                        className={
                          pedido.saldo > 0
                            ? "saldo-pendiente"
                            : "saldo-cero"
                        }
                      >
                        {formatearDinero(pedido.saldo)}
                      </strong>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <div className="cliente-sin-pedidos">
                <span>📸</span>
                <strong>Este cliente todavía no tiene pedidos</strong>
                <p>Crea el primer pedido para iniciar su historial.</p>
              </div>
            )}
          </div>
        </section>

        {pedidos.length > 0 && (
          <button
            type="button"
            className="boton boton--secundario cliente-ver-historial"
            onClick={onVerHistorial}
          >
            Ver historial completo
            <span>
              {pedidos.length} pedido
              {pedidos.length === 1 ? "" : "s"}
            </span>
          </button>
        )}

        <button
          type="button"
          className="boton boton--principal cliente-ficha-pedido"
          onClick={() => onCrearPedido(cliente)}
        >
          Crear pedido para este cliente
        </button>
      </aside>
    </div>
  );
}

export default ClienteFicha;