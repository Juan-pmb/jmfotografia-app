
import { useEffect, useMemo, useState } from "react";
import {
    obtenerPedidos,
    registrarPago,
    cambiarEstadoPedido,
    cancelarPedido,
    actualizarPedido,
    type EditarPedidoDTO,
} from "../pedidos/services/pedidos.service";
import type { MetodoPago } from "../pedidos/services/pedidos.service";
import type { EstadoPedido, Pedido } from "./types/tipos";
import NuevoPedidoPage from "./NuevoPedidoPage";
import "./PedidosPage.css";
import type { Cliente } from "../clientes/types/tipos";

import SeleccionarProductoModal from "../pedidos/SeleccionarProductoModal";
import {
    obtenerProductos,
    type Producto,
    type VarianteProducto,
} from "../productos/services/productos.service";
import { useBloqueoScrollModal } from "../../hooks/useBloqueoScrollModal";


const REGISTROS_POR_PAGINA = 5;

const formatearDinero = (valor: number) =>
    new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0,
    }).format(valor);

const formatearMiles = (valor: string) => {
    if (!valor) return "";

    return new Intl.NumberFormat("es-CO", {
        maximumFractionDigits: 0,
    }).format(Number(valor));
};

const formatearFecha = (fecha: string | null) => {
    if (!fecha) return "Sin fecha";

    return new Date(fecha).toLocaleDateString("es-CO");
};

const nombresEstado: Record<EstadoPedido, string> = {
    RECIBIDO: "Recibido",
    EN_PRODUCCION: "En producción",
    LISTO_PARA_ENTREGAR: "Listo para entregar",
    ENTREGADO: "Entregado",
    CANCELADO: "Cancelado",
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

interface ProductoSeleccionado {
    producto: Producto;
    variante: VarianteProducto;
    cantidad: number;
}

type PedidosPageProps = {
    pedidoNumeroInicial?: string | null;
    onPedidoInicialAbierto?: () => void;
    onCerrarDetalle?: () => void;
    clienteInicial?: Cliente | null;
    onClienteInicialCargado?: () => void;
};

export default function PedidosPage({
    pedidoNumeroInicial,
    onPedidoInicialAbierto,
    onCerrarDetalle,
    clienteInicial,
    onClienteInicialCargado,
}: PedidosPageProps) {
    const [pedidos, setPedidos] = useState<Pedido[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");
    const [busqueda, setBusqueda] = useState("");
    const [filtroEstado, setFiltroEstado] = useState("TODOS");
    const [paginaActual, setPaginaActual] = useState(1);
    const [mostrarNuevoPedido, setMostrarNuevoPedido] =
        useState(Boolean(clienteInicial));

    const [pedidoSeleccionado, setPedidoSeleccionado] =
        useState<Pedido | null>(null);

    // ESTADOS PARA REGISTRAR ABONOS
    const [mostrarFormularioAbono, setMostrarFormularioAbono] = useState(false);
    const [valorAbono, setValorAbono] = useState("");
    const [metodoAbono, setMetodoAbono] = useState<MetodoPago>("EFECTIVO");
    const [observacionesAbono, setObservacionesAbono] = useState("");
    const [guardandoAbono, setGuardandoAbono] = useState(false);
    const [errorAbono, setErrorAbono] = useState("");
    const [exitoAbono, setExitoAbono] = useState("");

    // Estados para cambio de estado del pedido
    const [cambiandoEstado, setCambiandoEstado] = useState(false);
    const [errorEstado, setErrorEstado] = useState("");
    const [exitoEstado, setExitoEstado] = useState("");
    const [mostrarCambioEstado, setMostrarCambioEstado] = useState(false);
    const [pedidoCambioEstado, setPedidoCambioEstado] = useState<Pedido | null>(null);
    const [motivoCancelacion, setMotivoCancelacion] = useState("");
    const [mostrarModalCancelacion, setMostrarModalCancelacion] = useState(false);

    // Bloqueo global para las ventanas de cambio de estado
    useBloqueoScrollModal(
        mostrarCambioEstado || mostrarModalCancelacion ||
        Boolean(pedidoSeleccionado)
    );

    // ESTADOS PARA EDITAR PEDIDO
    const [modoEdicion, setModoEdicion] = useState(false);
    const [guardandoEdicion, setGuardandoEdicion] = useState(false);
    const [errorEdicion, setErrorEdicion] = useState("");
    const [exitoEdicion, setExitoEdicion] = useState("");

    const [descripcionEdicion, setDescripcionEdicion] = useState("");
    const [fechaEntregaEdicion, setFechaEntregaEdicion] = useState("");
    const [formaEntregaEdicion, setFormaEntregaEdicion] =
        useState("RECOGER EN LOCAL");

    const [productosEdicion, setProductosEdicion] =
        useState<ProductoSeleccionado[]>([]);

    const [mostrarSelectorProductoEdicion, setMostrarSelectorProductoEdicion] =
        useState(false);


    async function iniciarEdicionPedido(pedido: Pedido) {
        if (!pedido || pedido.estado !== "RECIBIDO") {
            return;
        }

        setErrorEdicion("");
        setExitoEdicion("");

        try {
            const catalogo = await obtenerProductos();

            const productosCargados: ProductoSeleccionado[] =
                pedido.detalles.map((detalle) => {
                    const producto = catalogo.find(
                        (item) => item.id === detalle.productoId
                    );

                    if (!producto) {
                        throw new Error(
                            `No se encontró el producto: ${detalle.nombreProducto}`
                        );
                    }

                    const variante = producto.variantes.find(
                        (item) => item.id === detalle.varianteId
                    );

                    if (!variante) {
                        throw new Error(
                            `No se encontró la variante: ${detalle.nombreVariante}`
                        );
                    }

                    return {
                        producto,
                        variante,
                        cantidad: detalle.cantidad,
                    };
                });

            setDescripcionEdicion(pedido.descripcion || "");

            setFechaEntregaEdicion(
                pedido.fechaEntrega
                    ? pedido.fechaEntrega.slice(0, 10)
                    : ""
            );

            setFormaEntregaEdicion(
                pedido.formaEntrega === "DOMICILIO"
                    ? "DOMICILIO"
                    : "RECOGER EN LOCAL"
            );

            setProductosEdicion(productosCargados);

            limpiarFormularioAbono();

            setModoEdicion(true);
        } catch (error) {
            setErrorEdicion(
                error instanceof Error
                    ? error.message
                    : "No fue posible cargar los datos del pedido."
            );
        }
    }


    async function guardarEdicionPedido() {
        if (!pedidoSeleccionado) return;

        setErrorEdicion("");
        setExitoEdicion("");

        if (pedidoSeleccionado.estado !== "RECIBIDO") {
            setErrorEdicion("Este pedido ya no se puede editar.");
            return;
        }

        if (!descripcionEdicion.trim()) {
            setErrorEdicion("La descripción del trabajo es obligatoria.");
            return;
        }

        if (productosEdicion.length === 0) {
            setErrorEdicion("El pedido debe tener al menos un producto.");
            return;
        }

        if (!formaEntregaEdicion) {
            setErrorEdicion("Selecciona la forma de entrega.");
            return;
        }

        if (totalEdicion < pedidoSeleccionado.totalAbonado) {
            setErrorEdicion(
                "El nuevo total no puede ser inferior al dinero que ya abonó el cliente."
            );
            return;
        }

        const datos: EditarPedidoDTO = {
            descripcion: descripcionEdicion.trim(),
            fechaEntrega: fechaEntregaEdicion || null,
            formaEntrega: formaEntregaEdicion,
            detalles: productosEdicion.map((item) => ({
                productoId: item.producto.id,
                varianteId: item.variante.id,
                cantidad: item.cantidad,
            })),
        };

        try {
            setGuardandoEdicion(true);

            await actualizarPedido(pedidoSeleccionado.id, datos);

            const pedidosActualizados = await obtenerPedidos();
            setPedidos(pedidosActualizados);

            const pedidoActualizado = pedidosActualizados.find(
                (pedido) => pedido.id === pedidoSeleccionado.id
            );

            if (pedidoActualizado) {
                setPedidoSeleccionado(pedidoActualizado);
            }

            setModoEdicion(false);
            setMostrarSelectorProductoEdicion(false);
            setExitoEdicion("Pedido actualizado correctamente.");

        } catch (error) {
            setErrorEdicion(
                error instanceof Error
                    ? error.message
                    : "No fue posible actualizar el pedido."
            );
        } finally {
            setGuardandoEdicion(false);
        }
    }

    function cancelarEdicionPedido() {
        setModoEdicion(false);
        setErrorEdicion("");
        setExitoEdicion("");
        setMostrarSelectorProductoEdicion(false);
    }


    function agregarProductosEdicion(productos: ProductoSeleccionado[]) {
        setProductosEdicion((actuales) => {
            const resultado = [...actuales];

            productos.forEach((nuevo) => {
                const existente = resultado.find(
                    (item) => item.variante.id === nuevo.variante.id
                );

                if (existente) {
                    existente.cantidad += nuevo.cantidad;
                } else {
                    resultado.push(nuevo);
                }
            });

            return resultado;
        });

        setMostrarSelectorProductoEdicion(false);
    }

    function eliminarProductoEdicion(varianteId: number) {
        setProductosEdicion((actuales) =>
            actuales.filter((item) => item.variante.id !== varianteId)
        );
    }

    function actualizarCantidadEdicion(varianteId: number, cantidad: number) {
        if (!Number.isInteger(cantidad) || cantidad < 1) return;

        setProductosEdicion((actuales) =>
            actuales.map((item) =>
                item.variante.id === varianteId
                    ? { ...item, cantidad }
                    : item
            )
        );
    }

    const totalEdicion = productosEdicion.reduce(
        (suma, item) =>
            suma + item.variante.precioBase * item.cantidad,
        0
    );


    function limpiarFormularioAbono() {
        setValorAbono("");
        setMetodoAbono("EFECTIVO");
        setObservacionesAbono("");
        setMostrarFormularioAbono(false);
        setErrorAbono("");
        setExitoAbono("");
    }

    async function guardarAbono() {
        if (!pedidoSeleccionado) return;

        const valor = Number(valorAbono);


        if (!Number.isInteger(valor) || valor <= 0) {
            setErrorAbono("Ingresa un valor de abono válido.");
            return;
        }

        if (valor > pedidoSeleccionado.saldo) {
            setErrorAbono("El abono no puede superar el saldo pendiente.");
            return;
        }

        setGuardandoAbono(true);
        setErrorAbono("");
        setExitoAbono("");

        try {
            await registrarPago(pedidoSeleccionado.id, {
                valor,
                metodo: metodoAbono,
                observaciones: observacionesAbono.trim() || undefined,
            });

            const datosActualizados = await obtenerPedidos();
            setPedidos(datosActualizados);

            const pedidoActualizado = datosActualizados.find(
                (pedido) => pedido.id === pedidoSeleccionado.id
            );

            if (pedidoActualizado) {
                setPedidoSeleccionado(pedidoActualizado);
            }
            setMostrarCambioEstado(false);

            limpiarFormularioAbono();
            setExitoAbono("Abono registrado correctamente.");
        } catch (error) {
            setErrorAbono(
                error instanceof Error
                    ? error.message
                    : "No fue posible registrar el abono."
            );
        } finally {
            setGuardandoAbono(false);
        }
    }


    // CAMBIAR ESTADO DEL PEDIDO
    async function guardarCambioEstado(estadoNuevo: EstadoPedido) {
        if (!pedidoCambioEstado) return;

        setCambiandoEstado(true);
        setErrorEstado("");
        setExitoEstado("");

        try {
            await cambiarEstadoPedido(pedidoCambioEstado.id, estadoNuevo);

            const datosActualizados = await obtenerPedidos();

            setPedidos(datosActualizados);

            const pedidoActualizado = datosActualizados.find(
                (pedido) => pedido.id === pedidoCambioEstado.id
            );

            if (pedidoActualizado) {
                setPedidoCambioEstado(pedidoActualizado);
            }

            setMostrarCambioEstado(false);
            setPedidoCambioEstado(null);

        } catch (error) {
            setErrorEstado(
                error instanceof Error
                    ? error.message
                    : "No fue posible cambiar el estado del pedido."
            );
        } finally {
            setCambiandoEstado(false);
        }
    }


    // CANCELAR PEDIDO
    async function guardarCancelacion() {
        if (!pedidoCambioEstado) return;

        setCambiandoEstado(true);
        setErrorEstado("");
        setExitoEstado("");

        try {
            await cancelarPedido(
                pedidoCambioEstado.id,
                motivoCancelacion.trim() || undefined
            );

            const datosActualizados = await obtenerPedidos();
            setPedidos(datosActualizados);

            setMostrarModalCancelacion(false);
            setMostrarCambioEstado(false);
            setPedidoCambioEstado(null);
            setMotivoCancelacion("");
        } catch (error) {
            setErrorEstado(
                error instanceof Error
                    ? error.message
                    : "No fue posible cancelar el pedido."
            );
        } finally {
            setCambiandoEstado(false);
        }
    }


    // Efecto para cargar los pedidos al montar el componente
    useEffect(() => {
        let activo = true;

        async function cargarPedidos() {
            try {
                setCargando(true);
                setError("");

                const datos = await obtenerPedidos();

                if (activo) {
                    setPedidos(datos);
                }
            } catch (error) {
                if (activo) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "No fue posible cargar los pedidos."
                    );
                }
            } finally {
                if (activo) {
                    setCargando(false);
                }
            }
        }

        cargarPedidos();

        return () => {
            activo = false;
        };
    }, []);

    // Efecto para abrir el pedido inicial si se proporciona un número de pedido
    useEffect(() => {
        if (!pedidoNumeroInicial || cargando) return;

        const pedidoEncontrado = pedidos.find(
            (pedido) => pedido.numeroPedido === pedidoNumeroInicial
        );

        if (pedidoEncontrado) {
            setPedidoSeleccionado(pedidoEncontrado);
        }

        onPedidoInicialAbierto?.();
    }, [pedidoNumeroInicial, pedidos, cargando, onPedidoInicialAbierto]);




    // Efecto para limpiar el formulario de abono cuando se cambia de pedido seleccionado
    useEffect(() => {
        limpiarFormularioAbono();
    }, [pedidoSeleccionado?.id]);


    const pedidosFiltrados = useMemo(() => {
        const termino = busqueda.toLowerCase().trim();

        return pedidos.filter((pedido) => {
            const nombreCliente =
                `${pedido.cliente?.nombres ?? ""} ${pedido.cliente?.apellidos ?? ""}`.toLowerCase();

            const documentoCliente =
                (pedido.cliente?.documento ?? "").toLowerCase();

            const numeroPedido =
                (pedido.numeroPedido ?? "").toLowerCase();

            const coincideBusqueda =
                numeroPedido.includes(termino) ||
                nombreCliente.includes(termino) ||
                documentoCliente.includes(termino);

            const coincideEstado =
                filtroEstado === "TODOS" || pedido.estado === filtroEstado;

            return coincideBusqueda && coincideEstado;
        });
    }, [pedidos, busqueda, filtroEstado]);


    const totalPaginas = Math.max(
        1,
        Math.ceil(pedidosFiltrados.length / REGISTROS_POR_PAGINA)
    );

    const pedidosPaginados = pedidosFiltrados.slice(
        (paginaActual - 1) * REGISTROS_POR_PAGINA,
        paginaActual * REGISTROS_POR_PAGINA
    );

    const resumen = useMemo(
        () => ({
            total: pedidos.length,
            recibidos: pedidos.filter((p) => p.estado === "RECIBIDO").length,
            produccion: pedidos.filter((p) => p.estado === "EN_PRODUCCION").length,
            pendientes: pedidos
                .filter(
                    (p) =>
                        p.estado !== "CANCELADO" &&
                        p.estado !== "ENTREGADO"
                )
                .reduce((suma, pedido) => suma + pedido.saldo, 0),
        }),
        [pedidos]
    );

    // Efecto para reiniciar la página actual cuando cambian los filtros de búsqueda o estado
    useEffect(() => {
        setPaginaActual(1);
    }, [busqueda, filtroEstado]);

    // Función para volver desde la página de nuevo pedido y actualizar la lista de pedidos
    async function volverDesdeNuevoPedido() {
        setMostrarNuevoPedido(false);

        try {
            setError("");
            const datos = await obtenerPedidos();
            setPedidos(datos);
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "No fue posible actualizar los pedidos."
            );
        }
    }

    if (mostrarNuevoPedido) {
        return (
            <NuevoPedidoPage
                onVolver={volverDesdeNuevoPedido}
                clienteInicial={clienteInicial}
                onClienteInicialCargado={onClienteInicialCargado}
            />
        );
    }

    if (cargando) {
        return (
            <section className="superficie pedidos-carga">
                <div className="pedidos-cargador" />
                <p>Cargando pedidos...</p>
            </section>
        );
    }

    if (error) {
        return (
            <section className="superficie pedidos-error">
                <h3>No fue posible cargar los pedidos</h3>
                <p>{error}</p>
                <button
                    className="boton boton--principal"
                    onClick={() => window.location.reload()}
                >
                    Recargar página
                </button>
            </section>
        );
    }

    return (
        <section className="pedidos-modulo">
            <div className="pedidos-encabezado">
                <div>
                    <h1>Pedidos</h1>
                    <p>Administra y consulta los pedidos de JMfotografía.</p>
                </div>
                <button
                    type="button"
                    className="boton boton--principal"
                    onClick={() => setMostrarNuevoPedido(true)}
                >
                    + Nuevo pedido
                </button>
            </div>

            <div className="pedidos-resumen">
                <article className="superficie tarjeta pedidos-resumen-tarjeta">
                    <div>
                        <span>Total de pedidos</span>
                        <strong>{resumen.total}</strong>
                    </div>
                </article>

                <article className="superficie tarjeta pedidos-resumen-tarjeta">
                    <div>
                        <span>Recibidos</span>
                        <strong>{resumen.recibidos}</strong>
                    </div>
                </article>

                <article className="superficie tarjeta pedidos-resumen-tarjeta">
                    <div>
                        <span>En producción</span>
                        <strong>{resumen.produccion}</strong>
                    </div>
                </article>

                <article className="superficie tarjeta pedidos-resumen-tarjeta">
                    <div>
                        <span>Saldo pendiente</span>
                        <strong>{formatearDinero(resumen.pendientes)}</strong>
                    </div>
                </article>
            </div>

            <div className="superficie pedidos-panel">
                <div className="pedidos-panel-encabezado">
                    <div>
                        <h2>Listado de pedidos</h2>
                        <p>Consulta, busca y filtra tus pedidos.</p>
                    </div>
                </div>


                <div className="pedidos-herramientas">
                    <div className="pedidos-herramientas-izquierda">
                        <input
                            className=" pedidos-buscador"
                            type="search"
                            placeholder="Buscar por número, cliente o documento..."
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                        />

                        <span className="pedidos-contador">
                            {pedidosFiltrados.length} resultados
                        </span>
                    </div>

                    <div className="pedidos-herramientas-derecha">
                        <select
                            className="campo pedidos-filtro"
                            value={filtroEstado}
                            onChange={(e) => setFiltroEstado(e.target.value)}
                        >
                            <option value="TODOS">Todos los estados</option>
                            <option value="RECIBIDO">Recibidos</option>
                            <option value="EN_PRODUCCION">En producción</option>
                            <option value="LISTO_PARA_ENTREGAR">Listos para entregar</option>
                            <option value="ENTREGADO">Entregados</option>
                            <option value="CANCELADO">Cancelados</option>
                        </select>

                        <div className="pedidos-paginacion-superior">
                            <button
                                className="boton boton--secundario paginacion-btn"
                                disabled={paginaActual === 1}
                                onClick={() => setPaginaActual((pagina) => pagina - 1)}
                            >
                                ◀
                            </button>

                            <span>
                                Página {paginaActual} de {totalPaginas}
                            </span>

                            <button
                                className="boton boton--secundario paginacion-btn"
                                disabled={paginaActual >= totalPaginas}
                                onClick={() => setPaginaActual((pagina) => pagina + 1)}
                            >
                                ▶
                            </button>
                        </div>
                    </div>
                </div>


                <div className="pedidos-tabla-contenedor">
                    <table className="tabla pedidos-tabla">
                        <thead>
                            <tr>
                                <th>Pedido</th>
                                <th>Cliente</th>
                                <th>Descripción</th>
                                <th>Estado</th>
                                <th>Total</th>
                                <th>Abono</th>
                                <th>Saldo</th>
                                <th className="tabla-columna-acciones">Acciones</th>
                            </tr>
                        </thead>

                        <tbody>
                            {pedidosPaginados.map((pedido) => (
                                <tr key={pedido.id}>
                                    <td>
                                        <strong>{pedido.numeroPedido}</strong>
                                    </td>

                                    <td>
                                        {pedido.cliente.nombres} {pedido.cliente.apellidos}
                                    </td>

                                    <td
                                        className="pedido-descripcion-tabla"
                                        title={pedido.descripcion || "Sin descripción"}
                                    >
                                        {pedido.descripcion || "Sin descripción"}
                                    </td>

                                    <td>
                                        <span
                                            className={`estado ${obtenerClaseEstado(pedido.estado)}`}
                                        >
                                            {nombresEstado[pedido.estado]}
                                        </span>
                                    </td>

                                    <td>{formatearDinero(pedido.total)}</td>
                                    <td>{formatearDinero(pedido.totalAbonado)}</td>
                                    <td>{formatearDinero(pedido.saldo)}</td>

                                    <td className="tabla-columna-acciones">
                                        <div className="pedidos-acciones tabla-acciones">
                                            <button
                                                type="button"
                                                className="boton boton--secundario pedidos-ver"
                                                onClick={() => {
                                                    setModoEdicion(false);
                                                    setErrorEdicion("");
                                                    setExitoEdicion("");
                                                    setPedidoSeleccionado(pedido);
                                                }}
                                                title="Ver detalle"
                                                aria-label={`Ver pedido ${pedido.numeroPedido}`}
                                            >
                                                <svg
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    width="19"
                                                    height="19"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                >
                                                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                                                    <circle cx="12" cy="12" r="3" />
                                                </svg>
                                            </button>

                                            {pedido.estado !== "ENTREGADO" &&
                                                pedido.estado !== "CANCELADO" && (
                                                    <button
                                                        type="button"
                                                        className="boton boton--secundario pedidos-cambiar-estado"
                                                        onClick={() => {
                                                            setPedidoCambioEstado(pedido);
                                                            setErrorEstado("");
                                                            setExitoEstado("");
                                                            setMostrarCambioEstado(true);
                                                        }}
                                                        title="Cambiar estado"
                                                        aria-label={`Cambiar estado del pedido ${pedido.numeroPedido}`}
                                                    >
                                                        <svg
                                                            xmlns="http://www.w3.org/2000/svg"
                                                            width="19"
                                                            height="19"
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="2"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                        >
                                                            <path d="M20 7v5h-5" />
                                                            <path d="M4 17v-5h5" />
                                                            <path d="M5.6 9a7 7 0 0 1 11.6-2L20 12" />
                                                            <path d="M18.4 15a7 7 0 0 1-11.6 2L4 12" />
                                                        </svg>
                                                    </button>
                                                )}

                                            {pedido.estado === "RECIBIDO" && (
                                                <button
                                                    type="button"
                                                    className="boton boton--secundario pedidos-editar"
                                                    onClick={() => {
                                                        setModoEdicion(false);
                                                        setPedidoSeleccionado(pedido);
                                                        void iniciarEdicionPedido(pedido);
                                                    }}
                                                    title="Editar pedido"
                                                    aria-label={`Editar pedido ${pedido.numeroPedido}`}
                                                >
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        width="19"
                                                        height="19"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <path d="M12 20h9" />
                                                        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                                                    </svg>
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {pedidosFiltrados.length === 0 && (
                        <div className="pedidos-vacio">
                            <h3>No se encontraron pedidos</h3>
                            <p>Prueba modificando los filtros de búsqueda.</p>
                        </div>
                    )}
                </div>
            </div>


            {pedidoSeleccionado && (
                <div
                    className="productos-modal-fondo pedidos-detalle-fondo"
                    onMouseDown={() => {
                        limpiarFormularioAbono();
                        setModoEdicion(false);
                        setMostrarSelectorProductoEdicion(false);
                        setPedidoSeleccionado(null);
                        onCerrarDetalle?.();
                    }}
                >
                    <section
                        className="superficie productos-modal productos-modal-ancho pedidos-detalle-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="pedido-detalle-titulo"
                        onMouseDown={(e) => e.stopPropagation()}
                    >
                        <div className="productos-modal-encabezado">
                            <div>
                                <h2 id="pedido-detalle-titulo">
                                    Detalle del pedido {pedidoSeleccionado.numeroPedido}
                                </h2>
                                <p>
                                    Información general, productos y movimientos del pedido.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="productos-cerrar"
                                onClick={() => {
                                    limpiarFormularioAbono();
                                    setModoEdicion(false);
                                    setMostrarSelectorProductoEdicion(false);
                                    setPedidoSeleccionado(null);
                                    onCerrarDetalle?.();
                                }}
                                aria-label="Cerrar"
                            >
                                ×
                            </button>
                        </div>

                        {/* VER PEDIDOS FICHA */}

                        {modoEdicion ? (
                            <div className="pedidos-detalle-contenido pedidos-edicion-formulario">

                                <section className="pedidos-detalle-bloque">
                                    <h3>Descripción del trabajo</h3>

                                    <textarea
                                        className="campo"
                                        rows={4}
                                        value={descripcionEdicion}
                                        onChange={(e) => setDescripcionEdicion(e.target.value)}
                                        placeholder="Ejemplo: Emanuel - Mis 3 meses - Fondo 001"
                                    />
                                </section>

                                <div className="pedidos-detalle-columnas">

                                    <section className="pedidos-detalle-bloque">
                                        <h3>Fecha de entrega</h3>

                                        <input
                                            className="campo"
                                            type="date"
                                            value={fechaEntregaEdicion}
                                            onChange={(e) =>
                                                setFechaEntregaEdicion(e.target.value)
                                            }
                                        />
                                    </section>

                                    <section className="pedidos-detalle-bloque">
                                        <h3>Forma de entrega</h3>

                                        <select
                                            className="campo"
                                            value={formaEntregaEdicion}
                                            onChange={(e) => setFormaEntregaEdicion(e.target.value)}
                                        >
                                            <option value="RECOGER EN LOCAL">
                                                Recoger en local
                                            </option>
                                            <option value="DOMICILIO">
                                                Domicilio
                                            </option>
                                        </select>
                                    </section>

                                </div>

                                <section className="pedidos-detalle-bloque">
                                    <div className="pedidos-abonos-encabezado">
                                        <div>
                                            <h3>Productos del pedido</h3>
                                            <p>Modifica cantidades o agrega y elimina productos.</p>
                                        </div>

                                        <button
                                            type="button"
                                            className="boton boton--principal pedidos-edicion-agregar-producto"
                                            onClick={() =>
                                                setMostrarSelectorProductoEdicion(true)
                                            }
                                        >
                                            + Agregar producto
                                        </button>
                                    </div>

                                    {productosEdicion.length === 0 ? (
                                        <p>No hay productos agregados.</p>
                                    ) : (
                                        <div className="pedidos-detalle-tabla">
                                            <table className="tabla">
                                                <thead>
                                                    <tr>
                                                        <th>Producto</th>
                                                        <th>Variante</th>
                                                        <th>Precio</th>
                                                        <th>Cantidad</th>
                                                        <th>Subtotal</th>
                                                        <th>Acción</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {productosEdicion.map((item) => (
                                                        <tr key={item.variante.id}>
                                                            <td>{item.producto.nombre}</td>
                                                            <td>{item.variante.nombre}</td>
                                                            <td>
                                                                {formatearDinero(
                                                                    item.variante.precioBase
                                                                )}
                                                            </td>
                                                            <td>
                                                                <input
                                                                    className="campo"
                                                                    type="number"
                                                                    min="1"
                                                                    step="1"
                                                                    value={item.cantidad}
                                                                    onChange={(e) =>
                                                                        actualizarCantidadEdicion(
                                                                            item.variante.id,
                                                                            Number(e.target.value)
                                                                        )
                                                                    }
                                                                />
                                                            </td>
                                                            <td>
                                                                {formatearDinero(
                                                                    item.variante.precioBase *
                                                                    item.cantidad
                                                                )}
                                                            </td>
                                                            <td>
                                                                <button
                                                                    type="button"
                                                                    className="boton boton--secundario"
                                                                    onClick={() =>
                                                                        eliminarProductoEdicion(
                                                                            item.variante.id
                                                                        )
                                                                    }
                                                                >
                                                                    Quitar
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </section>

                                <section className="pedidos-detalle-bloque">
                                    <h3>Resumen financiero actualizado</h3>

                                    <div className="pedidos-detalle-total">
                                        <span>Nuevo total</span>
                                        <strong>{formatearDinero(totalEdicion)}</strong>
                                    </div>

                                    <div className="pedidos-detalle-total">
                                        <span>Total abonado (se conserva)</span>
                                        <strong>
                                            {formatearDinero(pedidoSeleccionado!.totalAbonado)}
                                        </strong>
                                    </div>

                                    <div className="pedidos-detalle-total">
                                        <span>Nuevo saldo pendiente</span>
                                        <strong>
                                            {formatearDinero(
                                                totalEdicion -
                                                pedidoSeleccionado!.totalAbonado
                                            )}
                                        </strong>
                                    </div>
                                </section>

                                {errorEdicion && (
                                    <p className="mensaje-error">{errorEdicion}</p>
                                )}

                                {exitoEdicion && (
                                    <p className="pedidos-abonos-exito">{exitoEdicion}</p>
                                )}

                                <div className="nuevo-pedido__acciones">
                                    <button
                                        type="button"
                                        className="boton boton--secundario"
                                        disabled={guardandoEdicion}
                                        onClick={cancelarEdicionPedido}
                                    >
                                        Cancelar
                                    </button>

                                    <button
                                        type="button"
                                        className="boton boton--principal"
                                        disabled={guardandoEdicion}
                                        onClick={guardarEdicionPedido}
                                    >
                                        {guardandoEdicion
                                            ? "Guardando cambios..."
                                            : "Guardar cambios"}
                                    </button>
                                </div>

                                {mostrarSelectorProductoEdicion && (
                                    <SeleccionarProductoModal
                                        onAgregar={agregarProductosEdicion}
                                        onCerrar={() =>
                                            setMostrarSelectorProductoEdicion(false)
                                        }
                                    />
                                )}

                            </div>
                        ) : (
                            <div className="pedidos-detalle-contenido">

                                <div className="pedidos-detalle-columnas">
                                    <article className="pedidos-detalle-bloque">
                                        <h3>Información del cliente</h3>
                                        <strong>
                                            {pedidoSeleccionado.cliente.nombres}{" "}
                                            {pedidoSeleccionado.cliente.apellidos}
                                        </strong>
                                        <p>
                                            Documento: {pedidoSeleccionado.cliente.documento}
                                        </p>
                                        <p>
                                            Teléfono: {pedidoSeleccionado.cliente.telefono}
                                        </p>
                                    </article>

                                    <article className="pedidos-detalle-bloque">
                                        <h3>Información del pedido</h3>
                                        <p>
                                            Fecha: {formatearFecha(pedidoSeleccionado.fechaPedido)}
                                        </p>
                                        <p>
                                            Entrega: {formatearFecha(pedidoSeleccionado.fechaEntrega)}
                                        </p>
                                        <p>
                                            Estado: {nombresEstado[pedidoSeleccionado.estado]}
                                        </p>
                                        {pedidoSeleccionado.estado === "CANCELADO" && (
                                            <p>
                                                Motivo de cancelación:{" "}
                                                <strong>
                                                    {pedidoSeleccionado.motivoCancelacion || "Sin motivo registrado"}
                                                </strong>
                                            </p>
                                        )}
                                        <p>
                                            Forma de entrega: {pedidoSeleccionado.formaEntrega}
                                        </p>
                                    </article>
                                </div>

                                <section className="pedidos-detalle-bloque">
                                    <h3>Productos del pedido</h3>

                                    <div className="pedidos-detalle-tabla">
                                        <table className="tabla">
                                            <thead>
                                                <tr>
                                                    <th>Producto</th>
                                                    <th>Variante</th>
                                                    <th>Cantidad</th>
                                                    <th>Precio unitario</th>
                                                    <th>Subtotal</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {pedidoSeleccionado.detalles.map((detalle) => (
                                                    <tr key={detalle.id}>
                                                        <td>{detalle.nombreProducto}</td>
                                                        <td>{detalle.nombreVariante}</td>
                                                        <td>{detalle.cantidad}</td>
                                                        <td>{formatearDinero(detalle.precioUnitario)}</td>
                                                        <td>{formatearDinero(detalle.subtotal)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </section>

                                <div className="pedidos-detalle-financiero-descripcion">

                                    <section className="pedidos-detalle-bloque">
                                        <h3>Descripción del trabajo</h3>

                                        <p className="pedidos-detalle-texto-descripcion">
                                            {pedidoSeleccionado.descripcion || "Sin descripción registrada"}
                                        </p>
                                    </section>

                                    <section className="pedidos-detalle-bloque">
                                        <h3>Resumen financiero</h3>

                                        <div className="pedidos-detalle-total">
                                            <span>Total del pedido</span>
                                            <strong>{formatearDinero(pedidoSeleccionado.total)}</strong>
                                        </div>

                                        <div className="pedidos-detalle-total">
                                            <span>Total abonado</span>
                                            <strong>
                                                {formatearDinero(pedidoSeleccionado.totalAbonado)}
                                            </strong>
                                        </div>

                                        <div className="pedidos-detalle-total">
                                            <span>Saldo pendiente</span>
                                            <strong>
                                                {formatearDinero(pedidoSeleccionado.saldo)}
                                            </strong>
                                        </div>
                                    </section>

                                </div>

                                <section className="pedidos-detalle-bloque pedidos-abonos">
                                    <div className="pedidos-abonos-encabezado">
                                        <div>
                                            <h3>Registrar abono</h3>
                                            <p>
                                                Saldo pendiente:{" "}
                                                <strong>{formatearDinero(pedidoSeleccionado.saldo)}</strong>
                                            </p>
                                        </div>

                                        {pedidoSeleccionado.saldo > 0 &&
                                            pedidoSeleccionado.estado !== "CANCELADO" &&
                                            pedidoSeleccionado.estado !== "ENTREGADO" && (
                                                <button
                                                    type="button"
                                                    className="boton boton--principal"
                                                    onClick={() => {
                                                        if (mostrarFormularioAbono) {
                                                            limpiarFormularioAbono();
                                                        } else {
                                                            setMostrarFormularioAbono(true);
                                                            setErrorAbono("");
                                                            setExitoAbono("");
                                                        }
                                                        setErrorAbono("");
                                                        setExitoAbono("");
                                                    }}
                                                >
                                                    {mostrarFormularioAbono ? "Cerrar" : "+ Agregar abono"}
                                                </button>
                                            )}
                                    </div>

                                    {mostrarFormularioAbono && (
                                        <div className="pedidos-abonos-formulario">
                                            <label>Valor del abono</label>
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                value={formatearMiles(valorAbono)}
                                                onChange={(e) => {
                                                    const valorLimpio = e.target.value.replace(/\D/g, "");
                                                    setValorAbono(valorLimpio);
                                                }}
                                                placeholder="Ejemplo: 30.000"
                                            />

                                            <label>Método de pago</label>
                                            <select
                                                value={metodoAbono}
                                                onChange={(e) =>
                                                    setMetodoAbono(e.target.value as MetodoPago)
                                                }
                                            >
                                                <option value="EFECTIVO">Efectivo</option>
                                                <option value="NEQUI">Nequi</option>
                                                <option value="TRANSFERENCIA">Transferencia</option>
                                                <option value="LLAVE BRE-B">Llave Bre-B</option>
                                            </select>

                                            <label>Observaciones (opcional)</label>
                                            <textarea
                                                value={observacionesAbono}
                                                onChange={(e) => setObservacionesAbono(e.target.value)}
                                                placeholder="Escribe alguna novedad sobre este pago..."
                                                rows={3}
                                            />

                                            {errorAbono && <p className="pedidos-abonos-error">{errorAbono}</p>}

                                            <button
                                                type="button"
                                                className="boton boton--principal"
                                                disabled={guardandoAbono}
                                                onClick={guardarAbono}
                                            >
                                                {guardandoAbono ? "Guardando..." : "Guardar abono"}
                                            </button>
                                        </div>
                                    )}

                                    {exitoAbono && (
                                        <p className="pedidos-abonos-exito">{exitoAbono}</p>
                                    )}
                                </section>

                                <section className="pedidos-detalle-bloque">
                                    <h3>Historial de pagos</h3>

                                    {pedidoSeleccionado.pagos.length === 0 ? (
                                        <p>Este pedido todavía no tiene pagos registrados.</p>
                                    ) : (
                                        <div className="pedidos-detalle-tabla">
                                            <table className="tabla">
                                                <thead>
                                                    <tr>
                                                        <th>Fecha</th>
                                                        <th>Valor</th>
                                                        <th>Método</th>
                                                        <th>Observaciones</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {pedidoSeleccionado.pagos.map((pago) => (
                                                        <tr key={pago.id}>
                                                            <td>{formatearFecha(pago.fechaPago)}</td>
                                                            <td>{formatearDinero(pago.valor)}</td>
                                                            <td>{pago.metodo}</td>
                                                            <td>{pago.observaciones || "—"}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </section>

                                {pedidoSeleccionado.observaciones && (
                                    <section className="pedidos-detalle-bloque">
                                        <h3>Observaciones</h3>
                                        <p>{pedidoSeleccionado.observaciones}</p>
                                    </section>
                                )}
                            </div>
                        )}
                    </section>
                </div>
            )}



            {mostrarCambioEstado && pedidoCambioEstado && (
                <div
                    className="productos-modal-fondo"
                    onMouseDown={() => setMostrarCambioEstado(false)}
                >
                    <section
                        className="superficie productos-modal pedidos-estado-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="pedido-estado-titulo"
                        onMouseDown={(e) => e.stopPropagation()}
                    >
                        <div className="productos-modal-encabezado">
                            <div>
                                <h2 id="pedido-estado-titulo">Cambiar estado</h2>
                                <p>{pedidoCambioEstado.numeroPedido}</p>
                            </div>

                            <button
                                type="button"
                                className="productos-cerrar"
                                onClick={() => setMostrarCambioEstado(false)}
                                aria-label="Cerrar"
                            >
                                ×
                            </button>
                        </div>

                        <div className="pedidos-estado-contenido">
                            <span>Estado actual</span>

                            <strong>
                                {nombresEstado[pedidoCambioEstado.estado]}
                            </strong>

                            {pedidoCambioEstado.estado === "RECIBIDO" && (
                                <button
                                    type="button"
                                    className="boton boton--principal"
                                    disabled={cambiandoEstado}
                                    onClick={() => guardarCambioEstado("EN_PRODUCCION")}
                                >
                                    Iniciar producción
                                </button>
                            )}

                            {(pedidoCambioEstado.estado === "RECIBIDO" ||
                                pedidoCambioEstado.estado === "EN_PRODUCCION") && (
                                    <button
                                        type="button"
                                        className="boton pedidos-cancelar-estado"
                                        disabled={cambiandoEstado}
                                        onClick={() => {
                                            setErrorEstado("");
                                            setMotivoCancelacion("");
                                            setMostrarCambioEstado(false);
                                            setMostrarModalCancelacion(true);
                                        }}
                                    >
                                        Cancelar pedido
                                    </button>
                                )}

                            {pedidoCambioEstado.estado === "EN_PRODUCCION" && (
                                <button
                                    type="button"
                                    className="boton boton--principal"
                                    disabled={cambiandoEstado}
                                    onClick={() => guardarCambioEstado("LISTO_PARA_ENTREGAR")}
                                >
                                    Marcar como listo
                                </button>
                            )}

                            {pedidoCambioEstado.estado === "LISTO_PARA_ENTREGAR" && (
                                pedidoCambioEstado.saldo === 0 ? (
                                    <button
                                        type="button"
                                        className="boton boton--principal"
                                        disabled={cambiandoEstado}
                                        onClick={() => guardarCambioEstado("ENTREGADO")}
                                    >
                                        Marcar como entregado
                                    </button>
                                ) : (
                                    <p>
                                        Saldo pendiente: {formatearDinero(pedidoCambioEstado.saldo)}.
                                        Debes recibir el pago antes de entregar.
                                    </p>
                                )
                            )}

                            {errorEstado && (
                                <p className="pedidos-abonos-error">{errorEstado}</p>
                            )}

                            {exitoEstado && (
                                <p className="pedidos-abonos-exito">{exitoEstado}</p>
                            )}
                        </div>
                    </section>
                </div>
            )}

            {mostrarModalCancelacion && pedidoCambioEstado && (
                <div
                    className="productos-modal-fondo"
                    onMouseDown={() => {
                        if (!cambiandoEstado) {
                            setMostrarModalCancelacion(false);
                            setPedidoCambioEstado(null);
                            setMotivoCancelacion("");
                            setErrorEstado("");
                        }
                    }}
                >
                    <section
                        className="superficie productos-modal pedidos-estado-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="pedido-cancelacion-titulo"
                        onMouseDown={(e) => e.stopPropagation()}
                    >
                        <div className="productos-modal-encabezado">
                            <div>
                                <h2 id="pedido-cancelacion-titulo">
                                    Cancelar pedido
                                </h2>
                                <p>{pedidoCambioEstado.numeroPedido}</p>
                            </div>

                            <button
                                type="button"
                                className="productos-cerrar"
                                disabled={cambiandoEstado}
                                onClick={() => {
                                    setMostrarModalCancelacion(false);
                                    setPedidoCambioEstado(null);
                                    setMotivoCancelacion("");
                                    setErrorEstado("");
                                }}
                                aria-label="Cerrar"
                            >
                                ×
                            </button>
                        </div>

                        <div className="pedidos-estado-contenido">
                            <span>Estado actual</span>

                            <strong>
                                {nombresEstado[pedidoCambioEstado.estado]}
                            </strong>

                            {pedidoCambioEstado.estado === "RECIBIDO" ? (
                                <p>
                                    Se realizará la devolución del 100 % de los pagos
                                    registrados:
                                    <strong>
                                        {" "}{formatearDinero(pedidoCambioEstado.totalAbonado)}
                                    </strong>
                                </p>
                            ) : (
                                <p>
                                    Este pedido está en producción. Al cancelarlo no
                                    se realizará ninguna devolución.
                                </p>
                            )}

                            <label htmlFor="motivo-cancelacion">
                                Motivo de cancelación (opcional)
                            </label>

                            <textarea
                                id="motivo-cancelacion"
                                value={motivoCancelacion}
                                onChange={(e) => setMotivoCancelacion(e.target.value)}
                                placeholder="Escribe el motivo de la cancelación..."
                                rows={3}
                                disabled={cambiandoEstado}
                            />

                            {errorEstado && (
                                <p className="pedidos-abonos-error">{errorEstado}</p>
                            )}

                            <div className="pedidos-modal-acciones">
                                <button
                                    type="button"
                                    className="boton boton--principal"
                                    disabled={cambiandoEstado}
                                    onClick={() => {
                                        setMostrarModalCancelacion(false);
                                        setPedidoCambioEstado(null);
                                        setMotivoCancelacion("");
                                        setErrorEstado("");
                                    }}
                                >
                                    Volver
                                </button>

                                <button
                                    type="button"
                                    className="boton pedidos-cancelar-estado"
                                    disabled={cambiandoEstado}
                                    onClick={guardarCancelacion}
                                >
                                    {cambiandoEstado
                                        ? "Procesando..."
                                        : "Confirmar cancelación"}
                                </button>
                            </div>
                        </div>
                    </section>
                </div>
            )}

        </section>
    );
}
