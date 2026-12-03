import type {
  Cliente,
  FormularioCliente,
  PedidoCliente,
  EstadoPedido,
} from "../types/tipos";

const API_URL = "http://localhost:3000/api/clientes";

type ClienteApi = {
  id: number;
  nombres: string;
  apellidos: string | null;
  documento: string | null;
  telefono: string;
  correo: string | null;
  observaciones: string | null;
  activo: boolean;
  fechaCreacion: string;
  fechaActualiza: string;
  cantidadPedidos: number;
  saldoPendiente: number;
  ultimaVisita: string | null;
};

type PedidoClienteApi = {
  numeroPedido: string;
  clienteId: number;
  fechaPedido: string;
  estado: EstadoPedido;
  total: number;
  saldo: number;
  detalles: {
    nombreProducto: string;
    nombreVariante: string | null;
  }[];
};

function convertirCliente(cliente: ClienteApi): Cliente {
  return {
    id: cliente.id,
    nombres: cliente.nombres,
    apellidos: cliente.apellidos ?? "",
    documento: cliente.documento ?? "",
    telefono: cliente.telefono,
    correo: cliente.correo ?? "",
    observaciones: cliente.observaciones ?? "",
    cantidadPedidos: cliente.cantidadPedidos,
    saldoPendiente: cliente.saldoPendiente,
    ultimaVisita: cliente.ultimaVisita
      ? new Date(cliente.ultimaVisita).toLocaleDateString("es-CO")
      : "Sin pedidos",
    activo: cliente.activo,
    fechaCreacion: cliente.fechaCreacion,
  };
}

export async function consultarClientePorId(
  id: number,
):
  Promise<Cliente> {
  const respuesta = await fetch(`${API_URL}/${id}`);
  if (!respuesta.ok) {
    throw new Error("No fue posible consultar el cliente.")
  }
  const datos = (await respuesta.json()) as ClienteApi;

  return convertirCliente(datos)
}



export async function consultarClientes(): Promise<Cliente[]> {
  const respuesta = await fetch(API_URL);

  if (!respuesta.ok) {
    throw new Error("No fue posible consultar los clientes.");
  }

  const datos = (await respuesta.json()) as ClienteApi[];

  return datos.map(convertirCliente);
}

export async function registrarCliente(
  formulario: FormularioCliente,
): Promise<Cliente> {
  const respuesta = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      nombres: formulario.nombres,
      apellidos: formulario.apellidos || null,
      documento: formulario.documento || null,
      telefono: formulario.telefono,
      correo: formulario.correo || null,
      observaciones: formulario.observaciones || null,
    }),
  });

  const datos = (await respuesta.json()) as
    | ClienteApi
    | { mensaje?: string };

  if (!respuesta.ok) {
    throw new Error(
      "mensaje" in datos && datos.mensaje
        ? datos.mensaje
        : "No fue posible registrar el cliente.",
    );
  }

  return convertirCliente(datos as ClienteApi);
}

//actualizar cliente editado 
export async function actualizarCliente(
  id: number,
  formulario: FormularioCliente,
): Promise<Cliente> {
  const respuesta = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      nombres: formulario.nombres,
      apellidos: formulario.apellidos || null,
      documento: formulario.documento || null,
      telefono: formulario.telefono,
      correo: formulario.correo || null,
      observaciones: formulario.observaciones || null,
    }),
  });

  const datos = (await respuesta.json()) as
    | ClienteApi
    | { mensaje?: string };

  if (!respuesta.ok) {
    throw new Error(
      "mensaje" in datos && datos.mensaje
        ? datos.mensaje
        : "No fue posible actualizar el cliente.",
    );
  }

  return convertirCliente(datos as ClienteApi);
}

//cambiar estado del cliente

export async function cambiarEstadoCliente(
  id: number,
  activo: boolean,
): Promise<Cliente> {
  const respuesta = await fetch(`${API_URL}/${id}/estado`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ activo }),
  });

  const datos = (await respuesta.json()) as
    | ClienteApi
    | { mensaje?: string };

  if (!respuesta.ok) {
    throw new Error(
      "mensaje" in datos && datos.mensaje
        ? datos.mensaje
        : "No fue posible cambiar el estado del cliente.",
    );
  }

  return convertirCliente(datos as ClienteApi);
}

// Consultar pedidos asociados a un cliente
export async function consultarPedidosCliente(
  clienteId: number,
): Promise<PedidoCliente[]> {
  const respuesta = await fetch(`${API_URL}/${clienteId}/pedidos`);

  const datos = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    throw new Error(
      datos?.mensaje || "No fue posible consultar los pedidos del cliente.",
    );
  }

  const pedidos = datos as PedidoClienteApi[];

  return pedidos.map((pedido) => ({
    id: pedido.numeroPedido,
    clienteId: pedido.clienteId,
    fecha: pedido.fechaPedido,
    producto: pedido.detalles
      .map((detalle) => detalle.nombreProducto)
      .filter(Boolean)
      .join(", "),
    total: pedido.total,
    saldo: pedido.saldo,
    estado: pedido.estado,
  }));
}

