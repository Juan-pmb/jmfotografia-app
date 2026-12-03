
import { useEffect, useState } from "react";
import type { Cliente } from "../clientes/types/tipos";
import type {
    Producto,
    VarianteProducto,
} from "../productos/services/productos.service";
import SeleccionarClienteModal from "./SeleccionarClienteModal";
import SeleccionarProductoModal from "./SeleccionarProductoModal";
import "./NuevoPedidoPage.css";

import {
    crearPedido,
    type CrearPedidoDTO,
} from "./services/pedidos.service";
import { useBloqueoScrollModal } from "../../hooks/useBloqueoScrollModal";

interface NuevoPedidoPageProps {
    onVolver: () => void;
    clienteInicial?: Cliente | null;
    onClienteInicialCargado?: () => void;
}

interface ProductoSeleccionado {
    producto: Producto;
    variante: VarianteProducto;
    cantidad: number;
}

type MetodoPago =
    | "EFECTIVO"
    | "NEQUI"
    | "TRANSFERENCIA"
    | "LLAVE BRE-B";

const formatearDinero = (valor: number) =>
    new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0,
    }).format(valor);

function NuevoPedidoPage({ onVolver, clienteInicial, onClienteInicialCargado }: NuevoPedidoPageProps) {

    const [guardando, setGuardando] = useState(false);
    const [mensajeError, setMensajeError] = useState("");
    const [pedidoCreado, setPedidoCreado] = useState<string | null>(null);
    const [mostrarSelectorCliente, setMostrarSelectorCliente] = useState(false);
    const [mostrarSelectorProducto, setMostrarSelectorProducto] = useState(false);

    useBloqueoScrollModal(
        mostrarSelectorCliente || mostrarSelectorProducto
    );
    const [clienteSeleccionado, setClienteSeleccionado] =
        useState<Cliente | null>(clienteInicial ?? null);

    useEffect(() => {
        if (clienteInicial) {
            setClienteSeleccionado(clienteInicial);
            onClienteInicialCargado?.();
        }
    }, [clienteInicial, onClienteInicialCargado]);

    const [productosSeleccionados, setProductosSeleccionados] =
        useState<ProductoSeleccionado[]>([]);

    const total = productosSeleccionados.reduce(
        (suma, item) => suma + item.variante.precioBase * item.cantidad,
        0
    );


    const [abonoInicial, setAbonoInicial] = useState("");

    const [descripcion, setDescripcion] = useState("");

    const [metodoPago, setMetodoPago] = useState<MetodoPago | "">("");

    const [autorizarSinAbono, setAutorizarSinAbono] = useState(false);

    const valorAbono = Number(
        abonoInicial.replace(/\./g, "").replace(/,/g, "")
    );

    const saldoPendiente = total - valorAbono;

    const abonoValido =
        Number.isInteger(valorAbono) &&
        valorAbono >= 0 &&
        valorAbono <= total;

    const pagoConfigurado =
        valorAbono > 0
            ? metodoPago !== ""
            : autorizarSinAbono;

    function agregarProductos(productos: ProductoSeleccionado[]) {
        setProductosSeleccionados((actuales) => {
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

        setMostrarSelectorProducto(false);
    }


    function eliminarProducto(varianteId: number) {
        setProductosSeleccionados((actuales) =>
            actuales.filter((item) => item.variante.id !== varianteId)
        );
    }

    function actualizarCantidad(varianteId: number, cantidad: number) {
        if (!Number.isInteger(cantidad) || cantidad < 1) return;

        setProductosSeleccionados((actuales) =>
            actuales.map((item) =>
                item.variante.id === varianteId
                    ? { ...item, cantidad }
                    : item
            )
        );
    }


    async function guardarPedido() {
        setMensajeError("");

        if (!clienteSeleccionado) {
            setMensajeError("Selecciona un cliente para continuar.");
            return;
        }

        if (productosSeleccionados.length === 0) {
            setMensajeError("Agrega al menos un producto al pedido.");
            return;
        }

        if (!descripcion.trim()) {
            setMensajeError("Escribe la descripción del trabajo para continuar.");
            return;
        }

        if (!abonoValido) {
            setMensajeError("El valor del abono no es válido.");
            return;
        }

        if (!pagoConfigurado) {
            setMensajeError(
                valorAbono > 0
                    ? "Selecciona el método de pago."
                    : "Autoriza la creación del pedido sin abono."
            );
            return;
        }

        const datosPedido: CrearPedidoDTO = {
            clienteId: clienteSeleccionado.id,
            descripcion: descripcion.trim(),
            abonoInicial: valorAbono,
            detalles: productosSeleccionados.map((item) => ({
                productoId: item.producto.id,
                varianteId: item.variante.id,
                cantidad: item.cantidad,
            })),
            ...(valorAbono > 0
                ? { metodoPago: metodoPago as MetodoPago }
                : { autorizarSinAbono: true }),
        };

        try {
            setGuardando(true);

            const resultado = await crearPedido(datosPedido);

            setPedidoCreado(resultado.numeroPedido);
        } catch (error) {
            setMensajeError(
                error instanceof Error
                    ? error.message
                    : "No fue posible guardar el pedido."
            );
        } finally {
            setGuardando(false);
        }
    }


    return (
        <div className="nuevo-pedido">
            {pedidoCreado ? (
                <div className="nuevo-pedido__confirmacion">
                    <div className="nuevo-pedido__confirmacion-icono">
                        ✓
                    </div>

                    <h2>¡Pedido creado correctamente!</h2>

                    <p>El pedido se registró satisfactoriamente.</p>

                    <strong>{pedidoCreado}</strong>

                    <button
                        type="button"
                        className="boton boton--principal"
                        onClick={onVolver}
                    >
                        Ver listado de pedidos
                    </button>
                </div>
            ) : (

                <>

                    <div className="nuevo-pedido__encabezado">
                        <div>
                            <h1>Nuevo pedido</h1>
                            <p>Registra un nuevo pedido para un cliente.</p>
                        </div>

                        <button
                            type="button"
                            className="boton boton--secundario"
                            onClick={onVolver}
                        >
                            Volver a pedidos
                        </button>
                    </div>

                    <section className="superficie nuevo-pedido__seccion">
                        <h2>Información del pedido</h2>

                        <div className="nuevo-pedido__cliente">
                            <div>
                                <strong>Cliente</strong>

                                {clienteSeleccionado ? (
                                    <>
                                        <p>
                                            {clienteSeleccionado.nombres}{" "}
                                            {clienteSeleccionado.apellidos}
                                        </p>
                                        <p>
                                            Documento:{" "}
                                            {clienteSeleccionado.documento || "Sin documento"}
                                        </p>
                                        <p>
                                            Teléfono: {clienteSeleccionado.telefono}
                                        </p>
                                    </>
                                ) : (
                                    <p>Selecciona el cliente del pedido.</p>
                                )}
                            </div>

                            <button
                                type="button"
                                className="boton boton--principal"
                                onClick={() => setMostrarSelectorCliente(true)}
                            >
                                {clienteSeleccionado
                                    ? "Cambiar cliente"
                                    : "+ Seleccionar cliente"}
                            </button>
                        </div>
                    </section>

                    <section className="superficie nuevo-pedido__seccion">
                        <div className="nuevo-pedido__seccion-encabezado">
                            <div>
                                <h2>Productos del pedido</h2>
                                <p>Agrega los productos y sus respectivas variantes.</p>
                            </div>

                            <button
                                type="button"
                                className="boton boton--principal"
                                onClick={() => setMostrarSelectorProducto(true)}
                            >
                                + Agregar producto
                            </button>
                        </div>

                        {productosSeleccionados.length === 0 ? (
                            <div className="nuevo-pedido__vacio">
                                <p>Aún no has agregado productos.</p>
                            </div>
                        ) : (

                            <div className="nuevo-pedido__productos">
                                {productosSeleccionados.map((item) => (
                                    <div
                                        className="nuevo-pedido__producto"
                                        key={item.variante.id}
                                    >
                                        <div className="nuevo-pedido__producto-info">
                                            <strong>{item.producto.nombre}</strong>
                                            <span>{item.variante.nombre}</span>
                                        </div>

                                        <div className="nuevo-pedido__producto-dato">
                                            <small>Precio unitario</small>
                                            <span>{formatearDinero(item.variante.precioBase)}</span>
                                        </div>

                                        <div className="nuevo-pedido__producto-dato">
                                            <small>Cantidad</small>
                                            <input
                                                className="campo nuevo-pedido__cantidad"
                                                type="number"
                                                min="1"
                                                step="1"
                                                value={item.cantidad}
                                                onChange={(e) =>
                                                    actualizarCantidad(
                                                        item.variante.id,
                                                        Number(e.target.value)
                                                    )
                                                }
                                            />
                                        </div>

                                        <div className="nuevo-pedido__producto-dato">
                                            <small>Subtotal</small>
                                            <strong>
                                                {formatearDinero(
                                                    item.variante.precioBase * item.cantidad
                                                )}
                                            </strong>
                                        </div>

                                        <button
                                            type="button"
                                            className="boton boton--secundario"
                                            onClick={() => eliminarProducto(item.variante.id)}
                                        >
                                            Eliminar
                                        </button>
                                    </div>
                                ))}
                            </div>

                        )}
                    </section>


<div className="nuevo-pedido__inferior">
    <section className="superficie nuevo-pedido__seccion nuevo-pedido__descripcion">
        <h2>Descripción del trabajo</h2>

     

                                <textarea
                                    id="descripcionPedido"
                                    className="campo"
                                    placeholder="Ejemplo: Emanuel - Mis 3 meses - Fondo 001"
                                    rows={7}
                                    value={descripcion}
                                    onChange={(e) => setDescripcion(e.target.value)}
                                />
    </section>

    <section className="superficie nuevo-pedido__seccion nuevo-pedido__resumen-panel">
        <h2>Resumen del pedido</h2>

<div className="nuevo-pedido__resumen-superior">

    <div className="nuevo-pedido__abono">
        <label htmlFor="abonoInicial">Abono inicial</label>

        <input
            id="abonoInicial"
            className="campo"
            type="text"
            inputMode="numeric"
            value={abonoInicial}
            placeholder="0"
            onChange={(e) => {
                const valor = e.target.value.replace(/[^\d]/g, "");

                if (valor === "") {
                    setAbonoInicial("");
                    return;
                }

                setAbonoInicial(Number(valor).toLocaleString("es-CO"));
            }}
        />

        {!abonoValido && (
            <p className="mensaje-error">
                El abono debe ser un valor entero entre 0 y el total.
            </p>
        )}

        {valorAbono === 0 && abonoValido && (
            <label className="nuevo-pedido__autorizacion">
                <input
                    type="checkbox"
                    checked={autorizarSinAbono}
                    onChange={(e) => setAutorizarSinAbono(e.target.checked)}
                />
                Autoriza creación del pedido
            </label>
        )}
    </div>

    <div className="nuevo-pedido__total">
        <span>Total</span>
        <strong>{formatearDinero(total)}</strong>
    </div>

</div>

{valorAbono > 0 && abonoValido && (
    <div className="nuevo-pedido__campo-pago">
        <label htmlFor="metodoPago">Método de pago</label>

        <select
            id="metodoPago"
            className="campo"
            value={metodoPago}
            onChange={(e) =>
                setMetodoPago(e.target.value as MetodoPago | "")
            }
        >
            <option value="">Selecciona un método de pago</option>
            <option value="EFECTIVO">Efectivo</option>
            <option value="NEQUI">Nequi</option>
            <option value="TRANSFERENCIA">Transferencia</option>
            <option value="LLAVE BRE-B">Llave BRE-B</option>
        </select>

        {!pagoConfigurado && (
            <p className="mensaje-error">
                Selecciona el método de pago.
            </p>
        )}
    </div>
)}

<div className="nuevo-pedido__saldo">
    <span>Saldo pendiente</span>
    <strong>
        {formatearDinero(abonoValido ? saldoPendiente : total)}
    </strong>
</div>
    </section>
</div>

                    <div className="nuevo-pedido__acciones">
                        {mensajeError && (
                            <p className="mensaje-error">
                                {mensajeError}
                            </p>
                        )}

                        <button
                            type="button"
                            className="boton boton--secundario"
                            onClick={onVolver}
                            disabled={guardando}
                        >
                            Cancelar
                        </button>

                        <button
                            type="button"
                            className="boton boton--principal"
                            onClick={guardarPedido}
                            disabled={
                                guardando ||
                                !clienteSeleccionado ||
                                productosSeleccionados.length === 0 ||
                                !descripcion.trim() ||
                                !abonoValido ||
                                !pagoConfigurado
                            }
                        >
                            {guardando ? "Guardando pedido..." : "Guardar pedido"}
                        </button>
                    </div>

                    {mostrarSelectorCliente && (
                        <SeleccionarClienteModal
                            onSeleccionar={(cliente) => {
                                setClienteSeleccionado(cliente);
                                setMostrarSelectorCliente(false);
                            }}
                            onCerrar={() => setMostrarSelectorCliente(false)}
                        />
                    )}

                    {mostrarSelectorProducto && (
                        <SeleccionarProductoModal
                            onAgregar={agregarProductos}
                            onCerrar={() => setMostrarSelectorProducto(false)}
                        />
                    )}
                </>
            )}
        </div>
    );
}

export default NuevoPedidoPage;
