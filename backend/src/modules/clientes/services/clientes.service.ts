import { ClientesRepository } from "../repositories/clientes.repository.js";
import { formatearTexto } from "../../../utils/formato.js";
import { CrearClienteDTO } from "../dto/crear-cliente.dto.js";


export class ClientesService {

  private repository = new ClientesRepository();

  async obtenerClientes() {
    return this.repository.obtenerClientes();
  }

  async obtenerCliente(id: number) {

    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("El identificador del cliente no es válido.");
    }

    const cliente = await this.repository.obtenerCliente(id);

    if (!cliente) {
      throw new Error("Cliente no encontrado.")
    }
    return cliente;
  }

  async obtenerPedidosCliente(clienteId: number) {
    if (!Number.isInteger(clienteId) || clienteId <= 0) {
      throw new Error("El identificador del cliente no es válido.");
    }

    const cliente = await this.repository.obtenerCliente(clienteId);

    if (!cliente) {
      throw new Error("Cliente no encontrado.");
    }

    return this.repository.obtenerPedidosCliente(clienteId);
  }

  // ---  CREAR CLIENTE ---

  async crearCliente(dto: CrearClienteDTO) {

    const {
      nombres,
      apellidos,
      documento,
      telefono,
      correo,
      observaciones,
    } = dto;

    if (
      typeof nombres !== "string" ||
      nombres.trim() === ""
    ) {
      throw new Error(
        "Debes escribir el nombre del cliente."
      );
    }

    const contactoValidado = validarContacto(telefono);

    const nombresFormateados = formatearTexto(nombres);

    const apellidosFormateados =
      typeof apellidos === "string"
        ? formatearTexto(apellidos)
        : "";

    const data = {

      nombres: nombresFormateados,

      apellidos:
        apellidosFormateados
          ? apellidosFormateados
          : null,

      documento:
        typeof documento === "string" &&
          documento.trim()
          ? documento.trim()
          : null,

      telefono: contactoValidado,

      correo:
        typeof correo === "string" &&
          correo.trim()
          ? correo.trim().toLowerCase()
          : null,

      observaciones:
        typeof observaciones === "string" &&
          observaciones.trim()
          ? observaciones.trim()
          : null,

    };

    return this.repository.crearCliente(data);

  }

  // --- ACTUALIZAR CLIENTE ---

  async actualizarCliente(
    id: number,
    dto: CrearClienteDTO,
  ) {

    const {
      nombres,
      apellidos,
      documento,
      telefono,
      correo,
      observaciones,
    } = dto;

    if (!Number.isInteger(id) || id <= 0) {
      throw new Error(
        "El identificador del cliente no es válido."
      );
    }

    if (
      typeof nombres !== "string" ||
      nombres.trim() === "" ||
      typeof telefono !== "string" ||
      telefono.trim() === ""
    ) {
      throw new Error(
        "Los nombres y el teléfono son obligatorios"
      );
    }

    const cliente =
      await this.repository.obtenerCliente(id);

    if (!cliente) {
      throw new Error(
        "Cliente no encontrado."
      );
    }

    const nombresFormateados = formatearTexto(nombres);

    const apellidosFormateados =
      typeof apellidos === "string"
        ? formatearTexto(apellidos)
        : "";

    const data = {

      nombres: nombresFormateados,

      apellidos:
        apellidosFormateados
          ? apellidosFormateados
          : null,

      documento:
        typeof documento === "string" &&
          documento.trim()
          ? documento.trim()
          : null,

      telefono: telefono.trim(),

      correo:
        typeof correo === "string" &&
          correo.trim()
          ? correo.trim().toLowerCase()
          : null,

      observaciones:
        typeof observaciones === "string" &&
          observaciones.trim()
          ? observaciones.trim()
          : null,

    };

    const clienteActualizado =
      await this.repository.actualizarCliente(
        id,
        data,
      );
    return clienteActualizado;

  }

  //Activar o desactivar cliente

  async cambiarEstadoCliente(id: number, activo: boolean) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("El identificador del cliente no es válido.");
    }

    const cliente = await this.repository.obtenerCliente(id);

    if (!cliente) {
      throw new Error("Cliente no encontrado.");
    }

    if (cliente.activo === activo) {
      return cliente;
    }

    return this.repository.actualizarCliente(id, { activo });
  }


}


function validarContacto(telefono: unknown): string {
  if (typeof telefono !== "string" || !telefono.trim()) {
    throw new Error(
      "Debes escribir un teléfono o usuario de contacto."
    );
  }

  const contacto = telefono.trim();

  const esTelefono = /^\d+$/.test(contacto);
  const esUsuario = /^@[a-zA-Z0-9._]+$/.test(contacto);

  if (!esTelefono && !esUsuario) {
    throw new Error(
      "Contacto inválido. Escribe un número telefónico o un usuario como @fer_90."
    );
  }

  return contacto;
}
