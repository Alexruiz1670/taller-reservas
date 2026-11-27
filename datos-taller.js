const FESTIVOS = ['2026-12-08', '2026-12-25', '2027-01-01', '2027-01-06'];
/* =========================================================
   PARTE 1 · DATOS DEL TALLER
   ---------------------------------------------------------
   Aquí está toda la información "fija" del negocio ficticio:
   servicios, horario y franjas. Si quieres cambiar un precio
   o añadir un servicio, solo tocas este archivo.
   ========================================================= */

const TALLER = {
  nombre: 'Taller Demo',
  direccion: 'Calle Ejemplo 123, 00000 Ciudad Ficticia',
  telefono: '000 000 000', // número inventado
};

// Lista de servicios. El "id" se guarda en cada reserva.
const SERVICIOS = [
  {
    id: 'puesta-a-punto',
    nombre: 'Puesta a punto',
    descripcion: 'Limpieza, engrase de cadena, ajuste de frenos y presión de ruedas.',
    precio: 35,
    duracion: 60, // minutos
  },
  {
    id: 'pinchazo',
    nombre: 'Reparación de pinchazo',
    descripcion: 'Cambio o parcheo de cámara y revisión de la cubierta.',
    precio: 12,
    duracion: 20,
  },
  {
    id: 'ajuste-cambios',
    nombre: 'Ajuste de cambios',
    descripcion: 'Ajuste de desviadores y tensión del cable para cambios suaves.',
    precio: 20,
    duracion: 30,
  },
  {
    id: 'revision-completa',
    nombre: 'Revisión completa',
    descripcion: 'Revisión a fondo: transmisión, frenos, ruedas, dirección y tornillería.',
    precio: 65,
    duracion: 120,
  },
];

// Franjas horarias de 2 horas. Ningún servicio dura más de 2 h,
// así que cada reserva ocupa exactamente una franja.
const FRANJAS_ENTRE_SEMANA = ['10:00-12:00', '12:00-14:00', '16:00-18:00', '18:00-20:00'];
const FRANJAS_SABADO = ['10:00-12:00', '12:00-14:00'];

// Franjas por día de la semana (0 = domingo, 1 = lunes ... 6 = sábado).
const HORARIO = {
  0: [], // domingo: cerrado
  1: FRANJAS_ENTRE_SEMANA,
  2: FRANJAS_ENTRE_SEMANA,
  3: FRANJAS_ENTRE_SEMANA,
  4: FRANJAS_ENTRE_SEMANA,
  5: FRANJAS_ENTRE_SEMANA,
  6: FRANJAS_SABADO,
};

// Cuántos días hacia delante se puede reservar.
const DIAS_MAXIMOS_ANTELACION = 60;

/* ---------- Pequeñas funciones de ayuda con fechas ---------- */

// Devuelve una fecha como texto "AAAA-MM-DD" usando la hora local.
function fechaATexto(fecha) {
  const a = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${a}-${m}-${d}`;
}

// Convierte "AAAA-MM-DD" en un objeto Date local (sin líos de zona horaria).
function textoAFecha(texto) {
  const [a, m, d] = texto.split('-').map(Number);
  return new Date(a, m - 1, d);
}

function hoyComoTexto() {
  return fechaATexto(new Date());
}

// "2026-12-03" -> "jueves, 3 de diciembre de 2026"
function fechaBonita(texto) {
  return textoAFecha(texto).toLocaleDateString('es-ES', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

function franjasDelDia(texto) {
   if (FESTIVOS.includes(texto)) {
    return [];
  }
  return HORARIO[textoAFecha(texto).getDay()] || [];
}

function buscarServicio(id) {
  return SERVICIOS.find((s) => s.id === id);
}

function formatearPrecio(euros) {
  return euros.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
}

function formatearDuracion(minutos) {
  if (minutos < 60) return `${minutos} min`;
  const h = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto ? `${h} h ${resto} min` : `${h} h`;
}
