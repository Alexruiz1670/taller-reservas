/* =========================================================
   PARTE 5 · ADMINISTRACIÓN
   ---------------------------------------------------------
   Lista las reservas agrupadas por día y permite marcarlas
   como hechas, cancelarlas o devolverlas a "pendiente".

   OJO: esta página NO tiene seguridad. No hay login y los
   datos están en el navegador. En un proyecto real, el
   servidor tendría que comprobar quién eres antes de
   enseñarte o dejarte cambiar las reservas.
   ========================================================= */

const listado = document.getElementById('listado');
const filtroPasadas = document.getElementById('filtro-pasadas');
const filtroCanceladas = document.getElementById('filtro-canceladas');
const mensaje = document.getElementById('mensaje-admin');

const NOMBRE_ESTADO = { pendiente: 'Pendiente', hecha: 'Hecha', cancelada: 'Cancelada' };

// Agrupa una lista de reservas en { '2026-12-01': [...], ... }
function agruparPorDia(reservas) {
  return reservas.reduce((grupos, r) => {
    (grupos[r.fecha] = grupos[r.fecha] || []).push(r);
    return grupos;
  }, {});
}

async function pintarListado() {
  const todas = await AlmacenReservas.listar();

  // Contadores
  ['pendiente', 'hecha', 'cancelada'].forEach((estado) => {
    const total = todas.filter((r) => r.estado === estado).length;
    document.getElementById(`total-${estado === 'hecha' ? 'hechas' : estado + 's'}`).textContent = total;
  });

  // Filtros
  const hoy = hoyComoTexto();
  const visibles = todas.filter((r) => {
    if (!filtroPasadas.checked && r.fecha < hoy) return false;
    if (!filtroCanceladas.checked && r.estado === 'cancelada') return false;
    return true;
  });

  listado.innerHTML = '';
  if (visibles.length === 0) {
    listado.innerHTML = `<p class="vacio">No hay reservas que mostrar.<br>
      Haz una desde la <a href="index.html#reservar">web</a> o pulsa «Cargar reservas de ejemplo».</p>`;
    return;
  }

  const grupos = agruparPorDia(visibles);
  Object.keys(grupos).sort().forEach((fecha) => {
    const seccion = document.createElement('section');
    seccion.className = 'dia';

    const titulo = document.createElement('h2');
    titulo.className = 'dia__titulo';
    titulo.textContent = fechaBonita(fecha) + (fecha === hoy ? ' · Hoy' : '');
    seccion.appendChild(titulo);

    const ul = document.createElement('ul');
    ul.className = 'reservas';
    grupos[fecha]
      .sort((a, b) => a.franja.localeCompare(b.franja))
      .forEach((r) => ul.appendChild(crearTarjeta(r)));
    seccion.appendChild(ul);
    listado.appendChild(seccion);
  });
}

function crearTarjeta(reserva) {
  const servicio = buscarServicio(reserva.servicioId);
  const li = document.createElement('li');
  li.className = `reserva reserva--${reserva.estado}`;
  li.innerHTML = `
    <div>
      <div class="reserva__cabecera">
        <span class="reserva__franja"></span>
        <span class="estado estado--${reserva.estado}">${NOMBRE_ESTADO[reserva.estado]}</span>
      </div>
      <p class="reserva__detalle"></p>
      <p class="reserva__detalle reserva__contacto"></p>
    </div>
    <div class="reserva__botones"></div>`;

  // Los datos que escribió el cliente van SIEMPRE con textContent,
  // para que nadie pueda colar código HTML en la página.
  li.querySelector('.reserva__franja').textContent = reserva.franja.replace('-', ' – ');
  li.querySelector('.reserva__detalle').textContent = servicio
    ? `${servicio.nombre} · ${formatearPrecio(servicio.precio)} · ${formatearDuracion(servicio.duracion)}`
    : 'Servicio desconocido';
  li.querySelector('.reserva__contacto').textContent = `${reserva.nombre} · ${reserva.telefono}`;

  if (reserva.comentario) {
    const p = document.createElement('p');
    p.className = 'reserva__comentario';
    p.textContent = `“${reserva.comentario}”`;
    li.firstElementChild.appendChild(p);
  }

  const botones = li.querySelector('.reserva__botones');
  if (reserva.estado === 'pendiente') {
    botones.append(
      crearBoton('Marcar como hecha', '', () => cambiar(reserva.id, 'hecha')),
      crearBoton('Cancelar', 'boton--peligro', () => {
        if (confirm(`¿Cancelar la reserva de ${reserva.nombre}? La franja quedará libre.`)) {
          cambiar(reserva.id, 'cancelada');
        }
      })
    );
  } else {
    botones.append(crearBoton('Volver a pendiente', 'boton--secundario', () => cambiar(reserva.id, 'pendiente')));
  }
  return li;
}

function crearBoton(texto, claseExtra, alPulsar) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `boton boton--pequeno ${claseExtra}`.trim();
  b.textContent = texto;
  b.addEventListener('click', alPulsar);
  return b;
}

async function cambiar(id, estado) {
  mensaje.textContent = '';
  try {
    await AlmacenReservas.cambiarEstado(id, estado);
  } catch (error) {
    mensaje.textContent = error.message === 'FRANJA_OCUPADA'
      ? 'No se puede reactivar: esa franja ya la ha reservado otra persona.'
      : 'No se ha podido actualizar la reserva.';
  }
  pintarListado();
}

/* ---------- Datos de ejemplo para enseñar la demo ---------- */

async function cargarEjemplo() {
  const nombres = ['Lucía Gómez', 'Marcos Ruiz', 'Ana Torres', 'Javier Molina', 'Sara Vidal', 'Pablo Ortega'];
  const comentarios = ['', 'El freno trasero chirría.', '', 'Es una bici eléctrica.', '', 'La cadena se sale a veces.'];
  let creadas = 0;
  const dia = new Date();

  // Recorremos los próximos días abiertos y creamos 1–2 reservas en cada uno.
  for (let i = 0; creadas < nombres.length && i < 14; i++) {
    dia.setDate(dia.getDate() + 1);
    const fecha = fechaATexto(dia);
    const franjas = franjasDelDia(fecha);
    for (let j = 0; j < Math.min(2, franjas.length) && creadas < nombres.length; j++) {
      try {
        await AlmacenReservas.crear({
          servicioId: SERVICIOS[creadas % SERVICIOS.length].id,
          fecha,
          franja: franjas[(creadas + j) % franjas.length],
          nombre: nombres[creadas],
          telefono: `600 000 00${creadas}`,
          comentario: comentarios[creadas],
        });
        creadas++;
      } catch (e) {
        // Franja ya ocupada: la saltamos.
        break;
      }
    }
  }
  if (creadas === 0) mensaje.textContent = 'Las franjas de ejemplo ya estaban ocupadas.';
  pintarListado();
}

async function borrarTodo() {
  if (confirm('¿Borrar TODAS las reservas guardadas en este navegador?')) {
    await AlmacenReservas.borrarTodo();
    pintarListado();
  }
}

/* ---------- Arranque ---------- */

filtroPasadas.addEventListener('change', pintarListado);
filtroCanceladas.addEventListener('change', pintarListado);
document.getElementById('cargar-ejemplo').addEventListener('click', cargarEjemplo);
document.getElementById('borrar-todo').addEventListener('click', borrarTodo);

// Si se hace una reserva en otra pestaña, la lista se actualiza sola.
window.addEventListener('storage', pintarListado);

pintarListado();
