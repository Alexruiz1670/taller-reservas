/* =========================================================
   PARTE 2 · ALMACÉN DE RESERVAS
   ---------------------------------------------------------
   Este es el ÚNICO archivo que sabe dónde se guardan las
   reservas. El resto de la web solo llama a estas funciones:

     AlmacenReservas.listar()
     AlmacenReservas.crear(datos)
     AlmacenReservas.cambiarEstado(id, estado)
     AlmacenReservas.franjasOcupadas(fecha)
     AlmacenReservas.borrarTodo()

   Hoy guardan en localStorage (la memoria del navegador).
   Cuando tengas una base de datos real, reescribes el interior
   de estas funciones con fetch() hacia tu servidor y el resto
   de la web no necesita cambios.

   Todas las funciones son "async" (devuelven una Promesa)
   aunque localStorage sea instantáneo. Así ya están preparadas
   para un servidor, que siempre tarda un poco en responder.
   ========================================================= */

const AlmacenReservas = (() => {
  const CLAVE = 'tallerDemo.reservas';

  // Estados posibles de una reserva.
  const ESTADOS = ['pendiente', 'hecha', 'cancelada'];

  function leer() {
    try {
      return JSON.parse(localStorage.getItem(CLAVE)) || [];
    } catch (error) {
      // Si los datos están corruptos, empezamos de cero.
      return [];
    }
  }

  function guardar(lista) {
    localStorage.setItem(CLAVE, JSON.stringify(lista));
  }

  function generarId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  // Una reserva cancelada deja la franja libre otra vez.
  function ocupaFranja(reserva) {
    return reserva.estado !== 'cancelada';
  }

  /** Devuelve todas las reservas. */
  async function listar() {
    return leer();
  }

  /** Devuelve las franjas ("10:00-12:00"...) ya ocupadas en una fecha. */
  async function franjasOcupadas(fecha) {
    return leer()
      .filter((r) => r.fecha === fecha && ocupaFranja(r))
      .map((r) => r.franja);
  }

  /**
   * Guarda una reserva nueva.
   * datos = { servicioId, fecha, franja, nombre, telefono, comentario }
   * Lanza un error si la franja ya está ocupada (un servidor real
   * también debe comprobarlo, nunca fiarse solo del navegador).
   */
  async function crear(datos) {
    const lista = leer();
    const yaOcupada = lista.some(
      (r) => r.fecha === datos.fecha && r.franja === datos.franja && ocupaFranja(r)
    );
    if (yaOcupada) {
      throw new Error('FRANJA_OCUPADA');
    }
    const reserva = {
      id: generarId(),
      servicioId: datos.servicioId,
      fecha: datos.fecha,
      franja: datos.franja,
      nombre: datos.nombre,
      telefono: datos.telefono,
      comentario: datos.comentario || '',
      estado: 'pendiente',
      creadaEn: new Date().toISOString(),
    };
    lista.push(reserva);
    guardar(lista);
    return reserva;
  }

  /** Cambia el estado de una reserva: 'pendiente', 'hecha' o 'cancelada'. */
  async function cambiarEstado(id, estado) {
    if (!ESTADOS.includes(estado)) throw new Error('ESTADO_NO_VALIDO');
    const lista = leer();
    const reserva = lista.find((r) => r.id === id);
    if (!reserva) throw new Error('NO_ENCONTRADA');

    // Al reactivar una cancelada, comprobamos que nadie haya cogido su franja.
    if (reserva.estado === 'cancelada' && estado !== 'cancelada') {
      const conflicto = lista.some(
        (r) => r.id !== id && r.fecha === reserva.fecha && r.franja === reserva.franja && ocupaFranja(r)
      );
      if (conflicto) throw new Error('FRANJA_OCUPADA');
    }

    reserva.estado = estado;
    guardar(lista);
    return reserva;
  }

  /** Borra todas las reservas (útil en la demo). */
  async function borrarTodo() {
    localStorage.removeItem(CLAVE);
  }

  return { listar, crear, cambiarEstado, franjasOcupadas, borrarTodo };
})();
