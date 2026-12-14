//ClientesPage.tsx
import {
  type FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import ClienteFicha from "./ClienteFicha";
import ClienteHistorial from "./ClienteHistorial";
import { formularioInicial } from "./data/datos";
import {
  consultarClientes,
  consultarClientePorId,
  consultarPedidosCliente,
  registrarCliente,
  actualizarCliente,
  cambiarEstadoCliente,
} from "./services/clientes.service";
import type {
  Cliente,
  FormularioCliente,
  PedidoCliente
} from "./types/tipos";
import "./ClientesPage.css";
import { useBloqueoScrollModal } from "../../hooks/useBloqueoScrollModal";

function formatearDinero(valor: number) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(valor);
}

type ClientesPageProps = {
  onMostrarHistorial: (mostrar: boolean) => void;
  onAbrirPedido: (numeroPedido: string) => void;
  onCrearPedido: (cliente: Cliente) => void;
};

function ClientesPage({ onMostrarHistorial, onAbrirPedido, onCrearPedido }: ClientesPageProps) {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState("");
  const [paginaActual, setPaginaActual] = useState(1);

  const [busqueda, setBusqueda] = useState("");

  const [clienteSeleccionado, setClienteSeleccionado] =
    useState<Cliente | null>(null);

  const [pedidosClienteSeleccionado, setPedidosClienteSeleccionado] =
    useState<PedidoCliente[]>([]);

  const [clienteEditando, setClienteEditando] =
    useState<Cliente | null>(null);

  const [mostrarHistorialCompleto, setMostrarHistorialCompleto] =
    useState(false);

  const [modalAbierto, setModalAbierto] = useState(false);

  const [formulario, setFormulario] =
    useState<FormularioCliente>(formularioInicial);

  const [error, setError] = useState("");


  //cambiar estado del cliente
  const [cambiandoEstado, setCambiandoEstado] = useState(false);

  //confirmación de cambio de estado.
  const [confirmacionEstadoAbierta, setConfirmacionEstadoAbierta] =
    useState(false);

  const [estadoPendiente, setEstadoPendiente] = useState<boolean | null>(null);

  // Bloqueo global del scroll cuando hay una ventana modal abierta
useBloqueoScrollModal(modalAbierto);

  function solicitarCambioEstadoCliente() {
    if (!clienteSeleccionado || cambiandoEstado) return;

    setEstadoPendiente(!clienteSeleccionado.activo);
    setConfirmacionEstadoAbierta(true);
  }

  async function confirmarCambioEstadoCliente() {
    if (!clienteSeleccionado || estadoPendiente === null || cambiandoEstado) {
      return;
    }

    try {
      setCambiandoEstado(true);

       await cambiarEstadoCliente(
        clienteSeleccionado.id,
        estadoPendiente,
      );

      const clientesActualizados = await consultarClientes();

      setClientes(clientesActualizados);

      const clienteActualizadoCompleto = clientesActualizados.find(
        (cliente) => cliente.id === clienteSeleccionado.id,
      );

      if (clienteActualizadoCompleto) {
        setClienteSeleccionado(clienteActualizadoCompleto);
      }
      setConfirmacionEstadoAbierta(false);
      setEstadoPendiente(null);
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "No fue posible cambiar el estado del cliente.",
      );
    } finally {
      setCambiandoEstado(false);
    }
  }



  useEffect(() => {
    let componenteActivo = true;

    async function cargarClientes() {
      try {
        setCargando(true);
        setErrorCarga("");

        const clientesApi = await consultarClientes();

        if (componenteActivo) {
          setClientes(clientesApi);
        }
      } catch (error) {
        if (componenteActivo) {
          setErrorCarga(
            error instanceof Error
              ? error.message
              : "No fue posible cargar los clientes.",
          );
        }
      } finally {
        if (componenteActivo) {
          setCargando(false);
        }
      }
    }

    void cargarClientes();

    return () => {
      componenteActivo = false;
    };
  }, []);

  //nuevos este mes

  const nuevosEsteMes = useMemo(() => {
    const ahora = new Date();

    return clientes.filter((cliente) => {
      // La fecha se incorporará al tipo Cliente en el siguiente ajuste.
      const fechaCreacion = (
        cliente as Cliente & { fechaCreacion?: string }
      ).fechaCreacion;

      if (!fechaCreacion) return false;

      const fecha = new Date(fechaCreacion);

      return (
        !Number.isNaN(fecha.getTime()) &&
        fecha.getMonth() === ahora.getMonth() &&
        fecha.getFullYear() === ahora.getFullYear()
      );
    }).length;
  }, [clientes]);

const clientesFiltrados = useMemo(() => {
  const termino = busqueda.trim().toLowerCase();

  if (!termino) {
    return clientes;
  }

  return clientes.filter((cliente) => {
    const nombreCompleto =
      `${cliente.nombres ?? ""} ${cliente.apellidos ?? ""}`.toLowerCase();

    const telefono = (cliente.telefono ?? "").toLowerCase();
    const documento = (cliente.documento ?? "").toLowerCase();
    const correo = (cliente.correo ?? "").toLowerCase();

    return (
      nombreCompleto.includes(termino) ||
      telefono.includes(termino) ||
      documento.includes(termino) ||
      correo.includes(termino)
    );
  });
}, [busqueda, clientes]);

  //Paginación --FILTRADOS
  const REGISTROS_POR_PAGINA = 4;
  const indiceInicial = (paginaActual - 1) * REGISTROS_POR_PAGINA;

  const indiceFinal = indiceInicial + REGISTROS_POR_PAGINA;

  const clientesPaginados = clientesFiltrados.slice(
    indiceInicial,
    indiceFinal
  );

  const totalPaginas = Math.ceil(
    clientesFiltrados.length / REGISTROS_POR_PAGINA
  );

  const irPaginaAnterior = () => {
    if (paginaActual > 1) {
      setPaginaActual((pagina) => pagina - 1);
    }
  };

  const irPaginaSiguiente = () => {
    if (paginaActual < totalPaginas) {
      setPaginaActual((pagina) => pagina + 1);
    }
  };


  function actualizarCampo(
    campo: keyof FormularioCliente,
    valor: string,
  ) {
    setFormulario((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));

    setError("");
  }

  function cerrarFormulario() {
    setModalAbierto(false);
    setFormulario(formularioInicial);
    setClienteEditando(null);
    setError("");
  }


async function guardarCliente(
  evento: FormEvent<HTMLFormElement>,
) {
  evento.preventDefault();

  if (!formulario.nombres.trim()) {
    setError("Debes escribir el nombre del cliente.");
    return;
  }

  const contacto = formulario.telefono.trim();

  if (!contacto) {
    setError("Debes escribir un teléfono o usuario de contacto.");
    return;
  }

  // Acepta teléfonos numéricos o usuarios que comiencen con @.
  const esTelefono = /^\d+$/.test(contacto);
  const esUsuario = /^@[a-zA-Z0-9._]+$/.test(contacto);

  if (!esTelefono && !esUsuario) {
    setError(
      "Contacto inválido. Escribe un número telefónico o un usuario como @fer_90."
    );
    return;
  }

  const contactoNormalizado = contacto.toLowerCase();

  const contactoExiste = clientes.some(
    (cliente) =>
      cliente.telefono.trim().toLowerCase() === contactoNormalizado &&
      cliente.id !== clienteEditando?.id,
  );

  if (contactoExiste) {
    setError("Ya existe un cliente con ese contacto.");
    return;
  }

  const documento = formulario.documento.trim();

  const documentoExiste =
    documento !== "" &&
    clientes.some(
      (cliente) =>
        cliente.documento === documento &&
        cliente.id !== clienteEditando?.id,
    );

  if (documentoExiste) {
    setError("Ya existe un cliente con ese documento.");
    return;
  }

  try {
    setGuardando(true);
    setError("");

    const datosCliente = {
      ...formulario,
      telefono: contacto,
      documento,
    };

    if (clienteEditando) {
      await actualizarCliente(
        clienteEditando.id,
        datosCliente,
      );
    } else {
      await registrarCliente(datosCliente);
    }

    const clientesActualizados = await consultarClientes();
    setClientes(clientesActualizados);

    cerrarFormulario();
  } catch (error) {
    setError(
      error instanceof Error
        ? error.message
        : "No fue posible guardar el cliente.",
    );
  } finally {
    setGuardando(false);
  }
}


  if (clienteSeleccionado && mostrarHistorialCompleto) {
    return (
      <ClienteHistorial
        cliente={clienteSeleccionado}
        pedidos={pedidosClienteSeleccionado}
        onAbrirPedido={onAbrirPedido}
        formatearDinero={formatearDinero}
        onVolver={() => {
          setMostrarHistorialCompleto(false);
          setClienteSeleccionado(null);
          onMostrarHistorial(false);
        }}
      />
    );
  }

  return (
    <section className="clientes-modulo">
      <div className="clientes-resumen">
        <article className="superficie tarjeta clientes-resumen-tarjeta">

          <div>
            <p>Total de clientes</p>
            <strong>{clientes.length}</strong>
          </div>
        </article>

        <article className="superficie tarjeta clientes-resumen-tarjeta">

          <div>
            <p>Nuevos este mes</p>
            <strong>{nuevosEsteMes}</strong>
          </div>
        </article>

        <article className="superficie tarjeta clientes-resumen-tarjeta">

          <div>
            <p>Saldo de clientes</p>

            <strong>
              {formatearDinero(
                clientes.reduce(
                  (total, cliente) =>
                    total + cliente.saldoPendiente,
                  0,
                ),
              )}
            </strong>
          </div>
        </article>
      </div>

      <div className="superficie clientes-panel">
        <div className="clientes-panel-encabezado">
          <div>
            <h2>Directorio de clientes</h2>
            <p>Consulta la información y el historial.</p>
          </div>

          <button
            type="button"
            className="boton boton--principal clientes-boton-principal"
            onClick={() => setModalAbierto(true)}
          >
            Nuevo cliente
          </button>
        </div>

        <div className="clientes-herramientas">

          <div className="herramientas-izquierda">


            <label className="clientes-buscador">
              <input
                type="search"
                value={busqueda}
                onChange={(evento) => {
                  setBusqueda(evento.target.value);
                  setPaginaActual(1);
                }}
                placeholder="Buscar por nombre, celular, documento o correo"
                aria-label="Buscar clientes"
              />
            </label>


            <span className="clientes-contador">
              {clientesFiltrados.length} resultado
              {clientesFiltrados.length === 1 ? "" : "s"}
            </span>

          </div>

          <div className="herramientas-derecha">

            <button
              className="boton boton--secundario paginacion-btn"
              onClick={irPaginaAnterior}
              disabled={paginaActual === 1}
              title="Página anterior"
            >
              ◀
            </button>

            <span className="paginacion-texto">
              Página {paginaActual} de {totalPaginas || 1}
            </span>

            <button
              className="boton boton--secundario paginacion-btn"
              onClick={irPaginaSiguiente}
              disabled={
                paginaActual === totalPaginas ||
                totalPaginas === 0
              }
              title="Página siguiente"
            >
              ▶
            </button>

          </div>

        </div>

        <div className="clientes-tabla-contenedor">
          {cargando && (
            <div className="clientes-estado-carga">
              <span className="clientes-cargador" />
              <strong>Cargando clientes...</strong>
            </div>
          )}

          {errorCarga && !cargando && (
            <div className="clientes-error-carga">
              <strong>
                No se pudieron cargar los clientes
              </strong>
              <p>{errorCarga}</p>
            </div>
          )}

          {!cargando && !errorCarga && (
            <>
              <table className="tabla clientes-tabla">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Contacto</th>
                    <th>Documento</th>
                    <th>Pedidos</th>
                    <th>Última visita</th>
                    <th>Saldo</th>
                    <th className="tabla-columna-acciones">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {clientesPaginados.map((cliente) => (
                    <tr key={cliente.id}>
                      <td>
                        <div className="cliente-identidad">
                          <span className="cliente-avatar">
                            {cliente.nombres.charAt(0)}
                            {cliente.apellidos.charAt(0)}
                          </span>

                          <div>

                            <strong
                              className={
                                cliente.activo
                                  ? undefined
                                  : "cliente-nombre-inactivo"
                              }
                              title={cliente.activo ? "Cliente activo" : "Cliente inactivo"}
                            >
                              {[cliente.nombres, cliente.apellidos]
                                .filter(Boolean)
                                .join(" ")}
                            </strong>


                            <small>
                              {cliente.correo ||
                                "Sin correo registrado"}
                            </small>
                          </div>
                        </div>
                      </td>

                      <td>{cliente.telefono}</td>

                      <td>
                        {cliente.documento ||
                          "Sin documento"}
                      </td>

                      <td>{cliente.cantidadPedidos}</td>

                      <td>{cliente.ultimaVisita}</td>
                      <td>
                        <strong
                          className={`estado ${cliente.saldoPendiente > 0
                            ? "estado--error"
                            : "estado--exito"
                            }`}
                        >
                          {formatearDinero(cliente.saldoPendiente)}
                        </strong>
                      </td>

                      <td className="tabla-columna-acciones">
                        <button
                          type="button"
                          className="boton boton--secundario clientes-boton-ver"
                          onClick={async () => {
                            try {
                              const [clienteCompleto, pedidos] = await Promise.all([
                                consultarClientePorId(cliente.id),
                                consultarPedidosCliente(cliente.id),
                              ]);

                              setClienteSeleccionado(clienteCompleto);
                              setPedidosClienteSeleccionado(pedidos);
                              setMostrarHistorialCompleto(false);
                            } catch (error) {
                              console.error(error);
                              alert(
                                error instanceof Error
                                  ? error.message
                                  : "No fue posible cargar la información del cliente.",
                              );
                            }
                          }}
                        >
                          Ver ficha
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>



              {clientesFiltrados.length === 0 && (
                <div className="clientes-vacio">
                  <span>🔎</span>
                  <h3>No hay clientes para mostrar</h3>
                  <p>
                    Registra un cliente nuevo o cambia el
                    término de búsqueda.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {modalAbierto && (
        <div
          className="fondo-modal clientes-modal-fondo"
          onMouseDown={cerrarFormulario}
        >
          <div
            className="superficie  clientes-modal"
            onMouseDown={(evento) =>
              evento.stopPropagation()
            }
          >
            <div className="clientes-modal-encabezado">
              <div>
                <h2>
                  {clienteEditando
                    ? "Editar cliente"
                    : "Nuevo cliente"}
                </h2>
                <p>
                  Nombre y celular son obligatorios.
                </p>
              </div>

              <button
                type="button"
                className="clientes-modal-cerrar"
                onClick={cerrarFormulario}
                aria-label="Cerrar formulario"
              >
                ×
              </button>
            </div>

            <form
              className="clientes-formulario"
              onSubmit={guardarCliente}
            >
              <div className="clientes-formulario-grid">
                <label>
                  Nombres *
                  <input
                    className="campo"
                    value={formulario.nombres}
                    onChange={(evento) =>
                      actualizarCampo(
                        "nombres",
                        evento.target.value,
                      )
                    }
                    autoFocus
                  />
                </label>

                <label>
                  Apellidos
                  <input
                    className="campo"
                    value={formulario.apellidos}
                    onChange={(evento) =>
                      actualizarCampo(
                        "apellidos",
                        evento.target.value,
                      )
                    }
                  />
                </label>


                <label>
                  Contacto *
                  <input
                    className="campo"
                    type="text"
                    value={formulario.telefono}
                    onChange={(evento) =>
                      actualizarCampo(
                        "telefono",
                        evento.target.value.trimStart(),
                      )
                    }
                    placeholder="Celular o usuario (@fer_90)"
                    autoComplete="off"
                  />
                </label>


                <label>
                  Documento
                  <input
                    className="campo"
                    value={formulario.documento}
                    onChange={(evento) =>
                      actualizarCampo(
                        "documento",
                        evento.target.value.replace(
                          /\D/g,
                          "",
                        ),
                      )
                    }
                    inputMode="numeric"
                  />
                </label>

                <label>
                  Correo
                  <input
                    className="campo"
                    type="email"
                    value={formulario.correo}
                    onChange={(evento) =>
                      actualizarCampo(
                        "correo",
                        evento.target.value,
                      )
                    }
                  />
                </label>


              </div>

              <label className="clientes-campo-completo">
                Observaciones
                <textarea
                  className="campo"
                  rows={3}
                  value={formulario.observaciones}
                  onChange={(evento) =>
                    actualizarCampo(
                      "observaciones",
                      evento.target.value,
                    )
                  }
                />
              </label>

              {error && (
                <div className="clientes-error">
                  {error}
                </div>
              )}

              <div className="clientes-formulario-acciones">
                <button
                  type="button"
                  className="boton boton--secundario clientes-boton-cancelar"
                  onClick={cerrarFormulario}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="boton boton--secundario  clientes-boton-principal"
                  disabled={guardando}
                >
                  {guardando
                    ? "Guardando..."
                    : clienteEditando
                      ? "Guardar cambios"
                      : "Registrar cliente"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {clienteSeleccionado && (
        <ClienteFicha
          onCambiarEstado={solicitarCambioEstadoCliente}
          cambiandoEstado={cambiandoEstado}
          cliente={clienteSeleccionado}
          pedidos={pedidosClienteSeleccionado}
          formatearDinero={formatearDinero}
          onCrearPedido={onCrearPedido}
          onCerrar={() =>
            setClienteSeleccionado(null)
          }
          onVerHistorial={() => {
            setMostrarHistorialCompleto(true);
            onMostrarHistorial(true);
          }}

          //EDITAR ONCLICK DESESTRUCTURACION:
          onEditar={() => {
            setClienteEditando(clienteSeleccionado);

            setFormulario({
              nombres: clienteSeleccionado.nombres,
              apellidos: clienteSeleccionado.apellidos ?? "",
              telefono: clienteSeleccionado.telefono,
              documento: clienteSeleccionado.documento ?? "",
              correo: clienteSeleccionado.correo ?? "",
              observaciones: clienteSeleccionado.observaciones ?? "",
            });

            setClienteSeleccionado(null);
            setModalAbierto(true);
          }}

        />
      )}


      {confirmacionEstadoAbierta && estadoPendiente !== null && (
        <div
          className="fondo-modal confirmacion-fondo"
          onMouseDown={() => {
            if (!cambiandoEstado) {
              setConfirmacionEstadoAbierta(false);
              setEstadoPendiente(null);
            }
          }}
        >
          <div
            className="superficie  confirmacion-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmacion-estado-titulo"
            onMouseDown={(evento) => evento.stopPropagation()}
          >
            <div className="confirmacion-icono">
              {estadoPendiente ? "✓" : "!"}
            </div>

            <h2 id="confirmacion-estado-titulo">
              {estadoPendiente ? "¿Reactivar cliente?" : "¿Desactivar cliente?"}
            </h2>

            <p>
              {estadoPendiente
                ? `¿Deseas reactivar a ${clienteSeleccionado?.nombres} ${clienteSeleccionado?.apellidos}?`
                : `¿Deseas desactivar a ${clienteSeleccionado?.nombres} ${clienteSeleccionado?.apellidos}?`}
            </p>

            <p className="confirmacion-nota">
              {estadoPendiente
                ? "El cliente volverá a estar activo. Su información se conservará."
                : "El cliente quedará inactivo, pero su información e historial se conservarán."}
            </p>

            <div className="confirmacion-acciones">
              <button
                type="button"
                className="boton boton--secundario"
                disabled={cambiandoEstado}
                onClick={() => {
                  setConfirmacionEstadoAbierta(false);
                  setEstadoPendiente(null);
                }}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="boton boton--principal clientes-boton-principal"
                disabled={cambiandoEstado}
                onClick={confirmarCambioEstadoCliente}
              >
                {cambiandoEstado
                  ? "Procesando..."
                  : estadoPendiente
                    ? "Sí, reactivar"
                    : "Sí, desactivar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default ClientesPage;