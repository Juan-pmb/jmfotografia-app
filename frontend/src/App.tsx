import { useEffect, useState } from "react";
import ClientesPage from "./components/clientes/ClientesPage";
import ProductosPage from "./components/productos/ProductosPage";
import PedidosPage from "./components/pedidos/PedidosPage";
import { obtenerPedidos } from "./components/pedidos/services/pedidos.service";
import { consultarClientes } from "./components/clientes/services/clientes.service";
import "./App.css";
import type { Cliente } from "./components/clientes/types/tipos";
import type { Pedido } from "./components/pedidos/types/tipos";


type Seccion =
  | "dashboard"
  | "clientes"
  | "pedidos"
  | "productos"
  | "agenda"
  | "caja"
  | "reportes";

function formatearDinero(valor: number) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(valor);
}

function obtenerSeccionDesdeRuta(ruta: string): Seccion {
  const rutas: Record<string, Seccion> = {
    "/": "dashboard",
    "/clientes": "clientes",
    "/pedidos": "pedidos",
    "/productos": "productos",
    "/agenda": "agenda",
    "/caja": "caja",
    "/reportes": "reportes",
  };

  return rutas[ruta] ?? "dashboard";
}

function obtenerRutaDesdeSeccion(seccion: Seccion): string {
  const rutas: Record<Seccion, string> = {
    dashboard: "/",
    clientes: "/clientes",
    pedidos: "/pedidos",
    productos: "/productos",
    agenda: "/agenda",
    caja: "/caja",
    reportes: "/reportes",
  };

  return rutas[seccion];
}

function App() {

  const [clienteParaNuevoPedido, setClienteParaNuevoPedido] =
    useState<Cliente | null>(null);

  const [seccionActiva, setSeccionActiva] =
    useState<Seccion>(() =>
      obtenerSeccionDesdeRuta(window.location.pathname)
    );

    // Manejar la navegación del navegador (botones de atrás y adelante)
  useEffect(() => {
    function manejarNavegacion() {
      setSeccionActiva(
        obtenerSeccionDesdeRuta(window.location.pathname)
      );
    }

    window.addEventListener("popstate", manejarNavegacion);

    return () => {
      window.removeEventListener("popstate", manejarNavegacion);
    };
  }, []);

  function navegarASeccion(seccion: Seccion) {
    const nuevaRuta = obtenerRutaDesdeSeccion(seccion);

    if (window.location.pathname !== nuevaRuta) {
      window.history.pushState({}, "", nuevaRuta);
    }

    setSeccionActiva(seccion);
  }

  useEffect(() => {
    if (seccionActiva !== "dashboard") return;

    let componenteActivo = true;

    async function cargarDashboard() {
      try {
        setCargandoDashboard(true);
        setErrorDashboard("");

        const [clientesApi, pedidosApi] = await Promise.all([
          consultarClientes(),
          obtenerPedidos(),
        ]);

        if (componenteActivo) {
          setTotalClientes(clientesApi.filter((cliente) => cliente.activo).length);
          setPedidos(pedidosApi);
        }
      } catch (error) {
        if (componenteActivo) {
          setErrorDashboard(
            error instanceof Error
              ? error.message
              : "No fue posible cargar las estadísticas."
          );
        }
      } finally {
        if (componenteActivo) {
          setCargandoDashboard(false);
        }
      }
    }

    void cargarDashboard();

    return () => {
      componenteActivo = false;
    };
  }, [seccionActiva]);

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [seccionActiva]);

  const [mostrarHistorialCliente, setMostrarHistorialCliente] =
    useState(false);

  const [pedidoNumeroInicial, setPedidoNumeroInicial] =
    useState<string | null>(null);

  const [volverAHistorialCliente, setVolverAHistorialCliente] = useState(false);

  const [totalClientes, setTotalClientes] = useState(0);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [cargandoDashboard, setCargandoDashboard] = useState(false);
  const [errorDashboard, setErrorDashboard] = useState("");

  const pedidosEnProceso = pedidos.filter(
    (pedido) =>
      pedido.estado === "RECIBIDO" ||
      pedido.estado === "EN_PRODUCCION"
  ).length;

  const pedidosListos = pedidos.filter(
    (pedido) => pedido.estado === "LISTO_PARA_ENTREGAR"
  ).length;

  const carteraPendiente = pedidos
    .filter(
      (pedido) =>
        pedido.estado !== "CANCELADO" &&
        pedido.estado !== "ENTREGADO"
    )
    .reduce((total, pedido) => total + pedido.saldo, 0);

  const opciones: Array<{
    id: Seccion;
    icono: string;
    texto: string;
  }> = [
      { id: "dashboard", icono: "⌂", texto: "Inicio" },
      { id: "clientes", icono: "👤", texto: "Clientes" },
      { id: "pedidos", icono: "📸", texto: "Pedidos" },
      { id: "productos", icono: "📦", texto: "Productos" },
      { id: "agenda", icono: "📅", texto: "Agenda" },
      { id: "caja", icono: "💰", texto: "Caja" },
      { id: "reportes", icono: "📊", texto: "Reportes" },
    ];

  return (
    <div
      className={
        seccionActiva === "dashboard"
          ? "aplicacion aplicacion--inicio"
          : "aplicacion"
      }
    >

      <header className="barra-navegacion">
        <div className="marca">
          <strong>JMFotografía</strong>
        </div>

        <nav className="menu">
          {opciones.map((opcion) => (
            <button
              key={opcion.id}
              className={
                seccionActiva === opcion.id
                  ? "menu-opcion activa"
                  : "menu-opcion"
              }
              onClick={() => navegarASeccion(opcion.id)}
            >
              {opcion.texto}
            </button>
          ))}
        </nav>

        <div className="navegacion-usuario">
          Administrador
        </div>
      </header>


      <main className="contenido">
        {seccionActiva !== "pedidos" && (



          <header className="encabezado">
            {seccionActiva === "clientes" && mostrarHistorialCliente ? (
              <div className="encabezado-contexto">
                <h2>Historial del cliente</h2>
                <p>Consulta los pedidos, pagos y trabajos realizados.</p>
              </div>
            ) : (
              <>
                {seccionActiva !== "dashboard" && (
                  <div>
                    <h1>
                      {opciones.find((opcion) => opcion.id === seccionActiva)?.texto}
                    </h1>

                    <p>Control de clientes, pedidos, pagos y entregas.</p>
                  </div>
                )}

              </>
            )}
          </header>



        )}

        {seccionActiva === "dashboard" && (
          <section className="inicio-dashboard">
            <div className="inicio-bienvenida">
              <span className="inicio-etiqueta">JM FOTOGRAFÍA</span>
              <h1>Bienvenido a tu estudio</h1>
              <p>Resumen general de la actividad de tu negocio.</p>
            </div>

            {errorDashboard && (
              <p className="dashboard-error">{errorDashboard}</p>
            )}

            {cargandoDashboard ? (
              <p className="dashboard-cargando">
                Cargando estadísticas...
              </p>
            ) : (
              <section className="tarjetas">
                <article className="tarjeta">
                  <span className="tarjeta-icono">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="10" cy="7" r="4" />
                      <path d="M20 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                  </span>
                  <div>
                    <p>Clientes registrados</p>
                    <strong>{totalClientes}</strong>
                    <small>Clientes activos</small>
                  </div>
                </article>

                <article className="tarjeta">
                  <span className="tarjeta-icono">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
                      <path d="M8 7l2-4h4l2 4" />
                      <circle cx="12" cy="13" r="3" />
                    </svg>
                  </span>
                  <div>
                    <p>Pedidos en proceso</p>
                    <strong>{pedidosEnProceso}</strong>
                    <small>Recibidos y en producción</small>
                  </div>
                </article>

                <article className="tarjeta">
                  <span className="tarjeta-icono">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 12v9H4v-9" />
                      <path d="M2 7h20v5H2z" />
                      <path d="M12 7v14" />
                      <path d="M12 7H7.5a2.5 2.5 0 1 1 2.5-2.5V7Z" />
                      <path d="M12 7h4.5A2.5 2.5 0 1 0 14 4.5V7Z" />
                    </svg>
                  </span>
                  <div>
                    <p>Listos para entregar</p>
                    <strong>{pedidosListos}</strong>
                    <small>Pendientes de entrega</small>
                  </div>
                </article>

                <article className="tarjeta">
                  <span className="tarjeta-icono">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="5" width="20" height="15" rx="2" />
                      <path d="M2 9h20" />
                      <path d="M16 14h.01" />
                      <path d="M6 5V3h12v2" />
                    </svg>
                  </span>
                  <div>
                    <p>Cartera pendiente</p>
                    <strong>{formatearDinero(carteraPendiente)}</strong>
                    <small>Saldo de pedidos pendientes</small>
                  </div>
                </article>
              </section>
            )}

          </section>
        )}


        {(seccionActiva === "clientes" || volverAHistorialCliente) && (
          <div style={{ display: seccionActiva === "clientes" ? "block" : "none" }}>
            <ClientesPage
              onCrearPedido={(cliente) => {
                setClienteParaNuevoPedido(cliente);
                navegarASeccion("pedidos");
              }}
              onMostrarHistorial={setMostrarHistorialCliente}
              onAbrirPedido={(numeroPedido) => {
                setVolverAHistorialCliente(true);
                setPedidoNumeroInicial(numeroPedido);
                navegarASeccion("pedidos");
              }}
            />
          </div>
        )}
        {seccionActiva === "pedidos" && (
          <PedidosPage
            pedidoNumeroInicial={pedidoNumeroInicial}
            onPedidoInicialAbierto={() => setPedidoNumeroInicial(null)}
            clienteInicial={clienteParaNuevoPedido}
            onClienteInicialCargado={() => setClienteParaNuevoPedido(null)}
            onCerrarDetalle={() => {
              if (volverAHistorialCliente) {
                navegarASeccion("clientes");
                setVolverAHistorialCliente(false);
              }
            }}
          />
        )}
        {seccionActiva === "productos" && <ProductosPage />}

        {seccionActiva !== "dashboard" &&
          seccionActiva !== "clientes" &&
          seccionActiva !== "pedidos" &&
          seccionActiva !== "productos" && (
            <section className="panel pagina-construccion">
              <span>🚧</span>

              <h2>
                Módulo de{" "}
                {
                  opciones.find(
                    (opcion) => opcion.id === seccionActiva,
                  )?.texto
                }
              </h2>

              <p>
                Esta pantalla es parte del prototipo. La construiremos más
                adelante.
              </p>
            </section>
          )}
      </main>
    </div>
  );
}

export default App;