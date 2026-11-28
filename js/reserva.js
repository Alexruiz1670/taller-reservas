/* =========================================================
   PARTE 4 · PÁGINA PRINCIPAL Y FORMULARIO DE RESERVA
   ---------------------------------------------------------
   1. Pinta los servicios a partir de los datos.
   2. Al elegir un día, muestra sus franjas y bloquea las ocupadas.
   3. Valida el formulario antes de guardar.
   4. Muestra la confirmación con el resumen.
   ========================================================= */

// Atajo para buscar elementos por id.
const $ = (id) => document.getElementById(id);

const formulario = $('formulario-reserva');
const selectServicio = $('servicio');
const inputFecha = $('fecha');
const contenedorFranjas = $('franjas');
const inputNombre = $('nombre');
const inputTelefono = $('telefono');
const inputComentario = $('comentario');
const errorGeneral = $('error-general');
const confirmacion = $('confirmacion');

/* ---------- 1. Servicios ---------- */

function pintarServicios() {
  const lista = $('lista-servicios');

  SERVICIOS.forEach((servicio) => {
    // Tarjeta en la sección "Servicios"
    const li = document.createElement('li');
    li.className = 'tarjeta';
    li.innerHTML = `
      <h3></h3>
      <p></p>
      <div class="tarjeta__datos">
        <span class="tarjeta__precio"></span>
        <span class="tarjeta__duracion"></span>
      </div>`;
    // Usamos textContent para meter el texto: es más seguro que innerHTML.
    li.querySelector('h3').textContent = servicio.nombre;
    li.querySelector('p').textContent = servicio.descripcion;
    li.querySelector('.tarjeta__precio').textContent = formatearPrecio(servicio.precio);
    li.querySelector('.tarjeta__duracion').textContent = '⏱ ' + formatearDuracion(servicio.duracion);
    lista.appendChild(li);

    // Opción en el desplegable del formulario
    const opcion = document.createElement('option');
    opcion.value = servicio.id;
    opcion.textContent = `${servicio.nombre} · ${formatearPrecio(servicio.precio)} · ${formatearDuracion(servicio.duracion)}`;
    selectServicio.appendChild(opcion);
  });

  $('direccion-taller').textContent = TALLER.direccion;
  $('telefono-taller').textContent = TALLER.telefono;
}

/* ---------- 2. Fechas y franjas ---------- */

function fechaMaxima() {
  const d = new Date();
  d.setDate(d.getDate() + DIAS_MAXIMOS_ANTELACION);
  return fechaATexto(d);
}

// ¿La franja ya ha empezado? (solo importa si la fecha es hoy)
function franjaYaPasada(fecha, franja) {
  if (fecha !== hoyComoTexto()) return false;
  const [horas, minutos] = franja.split('-')[0].split(':').map(Number);
  const inicio = new Date();
  inicio.setHours(horas, minutos, 0, 0);
  return new Date() >= inicio;
}

// Comprueba la fecha y devuelve un mensaje de error, o '' si está bien.
function errorDeFecha(fecha) {
  if (!fecha) return 'Elige un día.';
  if (fecha < hoyComoTexto()) return 'No se puede reservar en un día que ya ha pasado.';
  if (fecha > fechaMaxima()) return `Solo se puede reservar con ${DIAS_MAXIMOS_ANTELACION} días de antelación como máximo.`;
  if (FESTIVOS.includes(fecha)) return 'Ese día es festivo y el taller está cerrado.';
  if (franjasDelDia(fecha).length === 0) return 'Ese día el taller está cerrado. Elige de lunes a sábado.';
  return '';
}

async function pintarFranjas() {
  const fecha = inputFecha.value;
  contenedorFranjas.innerHTML = '';
  mostrarError('fecha', '');
  mostrarError('franja', '');

  const error = errorDeFecha(fecha);
  if (error) {
    if (fecha) mostrarError('fecha', error);
    contenedorFranjas.innerHTML = `<p class="franjas__vacio">${fecha ? 'No hay franjas para ese día.' : 'Primero elige un día.'}</p>`;
    return;
  }

  const ocupadas = await AlmacenReservas.franjasOcupadas(fecha);
  let libres = 0;

  franjasDelDia(fecha).forEach((franja, i) => {
    const ocupada = ocupadas.includes(franja);
    const pasada = franjaYaPasada(fecha, franja);
    const disponible = !ocupada && !pasada;
    if (disponible) libres++;

    const div = document.createElement('div');
    div.className = 'franja';
    const id = `franja-${i}`;
    div.innerHTML = `
      <input type="radio" name="franja" id="${id}" value="${franja}" ${disponible ? '' : 'disabled'}>
      <label for="${id}">${franja.replace('-', ' – ')}
        <small>${ocupada ? 'Ocupada' : pasada ? 'Ya pasó' : 'Libre'}</small>
      </label>`;
    contenedorFranjas.appendChild(div);
  });

  if (libres === 0) {
    mostrarError('franja', 'No quedan franjas libres ese día. Prueba con otro.');
  }
}

/* ---------- 3. Validación ---------- */

function mostrarError(campo, mensaje) {
  const p = $(`error-${campo}`);
  p.textContent = mensaje;
  const envoltorio = p.closest('.campo');
  if (envoltorio) envoltorio.classList.toggle('campo--con-error', Boolean(mensaje));
}

function franjaElegida() {
  const marcada = formulario.querySelector('input[name="franja"]:checked');
  return marcada ? marcada.value : '';
}

// Revisa todos los campos. Devuelve los datos limpios o null si hay errores.
function validar() {
  const datos = {
    servicioId: selectServicio.value,
    fecha: inputFecha.value,
    franja: franjaElegida(),
    nombre: inputNombre.value.trim().replace(/\s+/g, ' '),
    telefono: inputTelefono.value.trim(),
    comentario: inputComentario.value.trim(),
  };

  const errores = {
    servicio: buscarServicio(datos.servicioId) ? '' : 'Elige un servicio.',
    fecha: errorDeFecha(datos.fecha),
    franja: '',
    nombre: '',
    telefono: '',
  };

  if (!errores.fecha) {
    if (!datos.franja) errores.franja = 'Elige una franja horaria libre.';
    else if (franjaYaPasada(datos.fecha, datos.franja)) errores.franja = 'Esa franja ya ha empezado. Elige otra.';
  }

  // Nombre: al menos 2 letras; letras, espacios, apóstrofos y guiones.
  if (datos.nombre.length < 2) {
    errores.nombre = 'Escribe tu nombre (mínimo 2 letras).';
  } else if (!/^[\p{L}' -]+$/u.test(datos.nombre)) {
    errores.nombre = 'El nombre solo puede tener letras, espacios y guiones.';
  }

  // Teléfono: entre 9 y 15 cifras; se permiten espacios, guiones y un + inicial.
  const soloCifras = datos.telefono.replace(/[\s-]/g, '');
  if (!datos.telefono) {
    errores.telefono = 'Escribe un teléfono de contacto.';
  } else if (!/^\+?\d{9,15}$/.test(soloCifras)) {
    errores.telefono = 'El teléfono debe tener entre 9 y 15 cifras (ej.: 600 123 456).';
  }

  Object.entries(errores).forEach(([campo, mensaje]) => mostrarError(campo, mensaje));

  const primerError = Object.keys(errores).find((campo) => errores[campo]);
  if (primerError) {
    // Llevamos el foco al primer campo con error (útil en móvil).
    const destino = primerError === 'franja'
      ? contenedorFranjas.querySelector('input:not(:disabled)') || inputFecha
      : formulario.elements[primerError];
    if (destino) destino.focus();
    return null;
  }
  return datos;
}

/* ---------- 4. Enviar y confirmar ---------- */

async function enviarReserva(evento) {
  evento.preventDefault(); // evita que la página se recargue
  errorGeneral.textContent = '';

  const datos = validar();
  if (!datos) return;

  try {
    const reserva = await AlmacenReservas.crear(datos);
    mostrarConfirmacion(reserva);
  } catch (error) {
    if (error.message === 'FRANJA_OCUPADA') {
      errorGeneral.textContent = 'Vaya, alguien acaba de reservar esa franja. Elige otra, por favor.';
      await pintarFranjas();
    } else {
      errorGeneral.textContent = 'No se ha podido guardar la reserva. Inténtalo de nuevo.';
      console.error(error);
    }
  }
}

function mostrarConfirmacion(reserva) {
  const servicio = buscarServicio(reserva.servicioId);
  const filas = [
    ['Servicio', servicio.nombre],
    ['Día', fechaBonita(reserva.fecha)],
    ['Franja', reserva.franja.replace('-', ' – ')],
    ['Precio', formatearPrecio(servicio.precio)],
    ['Duración aprox.', formatearDuracion(servicio.duracion)],
    ['Nombre', reserva.nombre],
    ['Teléfono', reserva.telefono],
  ];
  if (reserva.comentario) filas.push(['Comentario', reserva.comentario]);

  const resumen = $('resumen');
  resumen.innerHTML = '';
  filas.forEach(([titulo, valor]) => {
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = titulo;
    dd.textContent = valor;
    resumen.append(dt, dd);
  });

  formulario.hidden = true;
  confirmacion.hidden = false;
  confirmacion.focus();
  confirmacion.scrollIntoView({ block: 'start' });
}

function nuevaReserva() {
  formulario.reset();
  $('contador-comentario').textContent = '0 / 300';
  Object.keys({ servicio: 1, fecha: 1, franja: 1, nombre: 1, telefono: 1 }).forEach((c) => mostrarError(c, ''));
  pintarFranjas();
  confirmacion.hidden = true;
  formulario.hidden = false;
  selectServicio.focus();
}

/* ---------- Arranque ---------- */

pintarServicios();
inputFecha.min = hoyComoTexto();
inputFecha.max = fechaMaxima();

inputFecha.addEventListener('change', pintarFranjas);
contenedorFranjas.addEventListener('change', () => mostrarError('franja', ''));
inputComentario.addEventListener('input', () => {
  $('contador-comentario').textContent = `${inputComentario.value.length} / 300`;
});
formulario.addEventListener('submit', enviarReserva);
$('nueva-reserva').addEventListener('click', nuevaReserva);

// Si se reserva desde otra pestaña, actualizamos las franjas.
window.addEventListener('storage', pintarFranjas);
