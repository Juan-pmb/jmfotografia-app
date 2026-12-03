
import { useEffect, useMemo, useState } from "react";
import {
    obtenerProductos,
    type Producto,
    type VarianteProducto,
} from "../productos/services/productos.service";
import "./SeleccionarProductoModal.css";

interface ProductoSeleccionado {
    producto: Producto;
    variante: VarianteProducto;
    cantidad: number;
}

interface SeleccionarProductoModalProps {
    onAgregar: (productos: ProductoSeleccionado[]) => void;
    onCerrar: () => void;
}

const formatearDinero = (valor: number) =>
    new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0,
    }).format(valor);

export default function SeleccionarProductoModal({
    onAgregar,
    onCerrar,
}: SeleccionarProductoModalProps) {
    const [productos, setProductos] = useState<Producto[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [productoSeleccionado, setProductoSeleccionado] =
        useState<Producto | null>(null);
    const [varianteSeleccionada, setVarianteSeleccionada] =
        useState<VarianteProducto | null>(null);
    const [cantidad, setCantidad] = useState(1);
    const [seleccionTemporal, setSeleccionTemporal] =
        useState<ProductoSeleccionado[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function cargarProductos() {
            try {
                const datos = await obtenerProductos();
                setProductos(datos.filter((producto) => producto.activo));
            } catch (error) {
                setError(
                    error instanceof Error
                        ? error.message
                        : "No fue posible cargar los productos."
                );
            } finally {
                setCargando(false);
            }
        }

        cargarProductos();
    }, []);

    const productosFiltrados = useMemo(() => {
        const termino = busqueda.toLowerCase().trim();

        return productos.filter((producto) =>
            producto.nombre.toLowerCase().includes(termino) ||
            producto.categoria.toLowerCase().includes(termino)
        );
    }, [productos, busqueda]);

    const variantesDisponibles =
        productoSeleccionado?.variantes.filter(
            (variante) => variante.activo
        ) ?? [];

    const totalTemporal = seleccionTemporal.reduce(
        (total, item) =>
            total + item.variante.precioBase * item.cantidad,
        0
    );

    function agregarVarianteTemporal() {
        if (!productoSeleccionado || !varianteSeleccionada || cantidad < 1) {
            return;
        }

        setSeleccionTemporal((actuales) => {
            const existente = actuales.find(
                (item) => item.variante.id === varianteSeleccionada.id
            );

            if (existente) {
                return actuales.map((item) =>
                    item.variante.id === varianteSeleccionada.id
                        ? { ...item, cantidad: item.cantidad + cantidad }
                        : item
                );
            }

            return [
                ...actuales,
                {
                    producto: productoSeleccionado,
                    variante: varianteSeleccionada,
                    cantidad,
                },
            ];
        });

        setVarianteSeleccionada(null);
        setCantidad(1);
    }

    function quitarVarianteTemporal(varianteId: number) {
        setSeleccionTemporal((actuales) =>
            actuales.filter((item) => item.variante.id !== varianteId)
        );
    }

    return (
        <div
            className="fondo-modal seleccionar-producto-fondo"
            onClick={onCerrar}
        >
            <div
                className="seleccionar-producto-layout"
                onClick={(e) => e.stopPropagation()}
            >
                {/* PANEL PRINCIPAL: CATÁLOGO */}
                <section className="superficie seleccionar-producto-modal">
                    <div className="seleccionar-producto-encabezado">
                        <div>
                            <h2>Agregar productos</h2>
                            <p>
                                Selecciona varios productos y variantes.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="boton boton--secundario"
                            onClick={onCerrar}
                        >
                            ✕
                        </button>
                    </div>

                    <input
                        className="campo"
                        type="search"
                        placeholder="Buscar producto por nombre o categoría..."
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                    />

                    {cargando && <p>Cargando productos...</p>}
                    {error && <p>{error}</p>}

                    {!cargando && !error && (
                        <div className="seleccionar-producto-contenido">
                            <div className="seleccionar-producto-lista">
                                {productosFiltrados.map((producto) => (
                                    <button
                                        key={producto.id}
                                        type="button"
                                        className={`seleccionar-producto-item ${productoSeleccionado?.id === producto.id
                                                ? "seleccionar-producto-item--activo"
                                                : ""
                                            }`}
                                        onClick={() => {
                                            setProductoSeleccionado(producto);
                                            setVarianteSeleccionada(null);
                                            setCantidad(1);
                                        }}
                                    >
                                        <strong>{producto.nombre}</strong>
                                        <small>
                                            {producto.categoria.replaceAll("_", " ")}
                                        </small>
                                    </button>
                                ))}

                                {productosFiltrados.length === 0 && (
                                    <p>No se encontraron productos.</p>
                                )}
                            </div>

                            <div className="seleccionar-producto-detalle">
                                {!productoSeleccionado ? (
                                    <p>
                                        Selecciona un producto para ver sus variantes.
                                    </p>
                                ) : (
                                    <>
                                        <h3>{productoSeleccionado.nombre}</h3>
                                        <p>Selecciona una variante:</p>

                                        <div className="seleccionar-producto-variantes">
                                            {variantesDisponibles.map((variante) => (
                                                <button
                                                    key={variante.id}
                                                    type="button"
                                                    className={`seleccionar-producto-variante ${varianteSeleccionada?.id === variante.id
                                                            ? "seleccionar-producto-variante--activa"
                                                            : ""
                                                        }`}
                                                    onClick={() =>
                                                        setVarianteSeleccionada(variante)
                                                    }
                                                >
                                                    <span>
                                                        <strong>{variante.nombre}</strong>

                                                        {variante.descripcion && (
                                                            <small>{variante.descripcion}</small>
                                                        )}

                                                        {variante.bajoPedido && (
                                                            <small>Se trabaja bajo pedido</small>
                                                        )}
                                                    </span>

                                                    <strong>
                                                        {formatearDinero(variante.precioBase)}
                                                    </strong>
                                                </button>
                                            ))}

                                            {variantesDisponibles.length === 0 && (
                                                <p>
                                                    Este producto no tiene variantes activas.
                                                </p>
                                            )}
                                        </div>

                                        {varianteSeleccionada && (
                                            <div className="seleccionar-producto-final">
                                                <label>
                                                    Cantidad
                                                    <input
                                                        className="campo"
                                                        type="number"
                                                        min="1"
                                                        step="1"
                                                        value={cantidad}
                                                        onChange={(e) => {
                                                            const valor = Number(e.target.value);
                                                            setCantidad(
                                                                Number.isInteger(valor) && valor > 0
                                                                    ? valor
                                                                    : 1
                                                            );
                                                        }}
                                                    />
                                                </label>

                                                <div className="seleccionar-producto-subtotal">
                                                    <span>Subtotal</span>
                                                    <strong>
                                                        {formatearDinero(
                                                            varianteSeleccionada.precioBase * cantidad
                                                        )}
                                                    </strong>
                                                </div>

                                                <button
                                                    type="button"
                                                    className="boton boton--principal"
                                                    onClick={agregarVarianteTemporal}
                                                >
                                                    + Añadir variante
                                                </button>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="seleccionar-producto-acciones">
                        <button
                            type="button"
                            className="boton boton--secundario"
                            onClick={onCerrar}
                        >
                            Cancelar
                        </button>
                    </div>
                </section>

                {/* PANEL LATERAL: SELECCIÓN ACUMULADA */}
                <aside className="superficie seleccionar-producto-carrito">
                    <div className="seleccionar-producto-carrito-encabezado">
                        <div>
                            <h3>Catálogo de selección</h3>
                            <p>{seleccionTemporal.length} variantes agregadas</p>
                        </div>
                    </div>

                    <div className="seleccionar-producto-carrito-lista">
                        {seleccionTemporal.length === 0 ? (
                            <div className="seleccionar-producto-carrito-vacio">
                                <p>Aún no has agregado variantes.</p>
                                <small>
                                    Selecciona un producto para comenzar.
                                </small>
                            </div>
                        ) : (
                            seleccionTemporal.map((item) => (
                                <div
                                    className="seleccionar-producto-carrito-item"
                                    key={item.variante.id}
                                >
                                    <div>
                                        <strong>{item.producto.nombre}</strong>
                                        <span>{item.variante.nombre}</span>
                                        <small>
                                            {formatearDinero(item.variante.precioBase)}
                                            {" × "}
                                            {item.cantidad}
                                        </small>
                                    </div>

                                    <div className="seleccionar-producto-carrito-item-total">
                                        <strong>
                                            {formatearDinero(
                                                item.variante.precioBase * item.cantidad
                                            )}
                                        </strong>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                quitarVarianteTemporal(item.variante.id)
                                            }
                                        >
                                            Quitar
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="seleccionar-producto-carrito-pie">
                        <div className="seleccionar-producto-carrito-total">
                            <span>Total seleccionado</span>
                            <strong>{formatearDinero(totalTemporal)}</strong>
                        </div>

                        <button
                            type="button"
                            className="boton boton--principal"
                            disabled={seleccionTemporal.length === 0}
                            onClick={() => onAgregar(seleccionTemporal)}
                        >
                            Agregar al pedido ({seleccionTemporal.length})
                        </button>
                    </div>
                </aside>
            </div>
        </div>
    );
}
