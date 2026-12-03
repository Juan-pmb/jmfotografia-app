
import { useEffect, useMemo, useState } from "react";
import { consultarClientes } from "../clientes/services/clientes.service";
import type { Cliente } from "../clientes/types/tipos";
import "./SeleccionarClienteModal.css";

interface SeleccionarClienteModalProps {
  onSeleccionar: (cliente: Cliente) => void;
  onCerrar: () => void;
}

export default function SeleccionarClienteModal({
  onSeleccionar,
  onCerrar,
}: SeleccionarClienteModalProps) {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function cargarClientes() {
      try {
        const datos = await consultarClientes();
        setClientes(datos.filter((cliente) => cliente.activo));
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "No fue posible cargar los clientes."
        );
      } finally {
        setCargando(false);
      }
    }

    cargarClientes();
  }, []);

  const clientesFiltrados = useMemo(() => {
    const termino = busqueda.toLowerCase().trim();

    return clientes.filter((cliente) => {
      const nombre =
        `${cliente.nombres} ${cliente.apellidos}`.toLowerCase();

      return (
        nombre.includes(termino) ||
        cliente.documento.includes(termino) ||
        cliente.telefono.includes(termino)
      );
    });
  }, [clientes, busqueda]);

  return (
    <div className="fondo-modal" onClick={onCerrar}>
      <section
        className="superficie seleccionar-cliente-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="seleccionar-cliente-encabezado">
          <div>
            <h2>Seleccionar cliente</h2>
            <p>Busca el cliente que realizará el pedido.</p>
          </div>

          <button
            className="boton boton--secundario"
            onClick={onCerrar}
          >
            ✕
          </button>
        </div>

        <input
          className="campo"
          type="search"
          placeholder="Buscar por nombre, documento o teléfono..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />

        <div className="seleccionar-cliente-resultados">
          {cargando && <p>Cargando clientes...</p>}

          {error && <p>{error}</p>}

          {!cargando && !error && clientesFiltrados.length === 0 && (
            <p>No se encontraron clientes.</p>
          )}

          {!cargando &&
            !error &&
            clientesFiltrados.map((cliente) => (
              <button
                key={cliente.id}
                className="seleccionar-cliente-item"
                onClick={() => onSeleccionar(cliente)}
              >
                <span>
                  <strong>
                    {cliente.nombres} {cliente.apellidos}
                  </strong>
                  <small>
                    Documento: {cliente.documento || "Sin documento"}
                  </small>
                </span>

                <span className="seleccionar-cliente-telefono">
                  {cliente.telefono}
                </span>
              </button>
            ))}
        </div>
      </section>
    </div>
  );
}
