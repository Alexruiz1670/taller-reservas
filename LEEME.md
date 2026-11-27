# Taller Demo · Web de reservas (proyecto de portfolio)

Web de demostración para un taller de bicicletas **ficticio**. Los datos, precios, dirección y reservas son inventados. Hecha con HTML, CSS y JavaScript, sin frameworks.

## Archivos

```
taller-reservas/
├── index.html               Página principal + formulario de reserva
├── admin.html               Administración (SIN seguridad, solo demo)
├── css/estilos.css          Todos los estilos (primero móvil)
└── js/
    ├── datos-taller.js      Parte 1: servicios, horario, ayudas de fechas
    ├── almacen-reservas.js  Parte 2: guardar y leer reservas (localStorage)
    ├── reserva.js           Parte 4: lógica del formulario
    └── admin.js             Parte 5: lógica de la administración
```

## Explicación por partes

### Parte 1 · Datos del taller (`js/datos-taller.js`)
Toda la información del negocio está en un solo sitio: los 4 servicios (con precio y duración en minutos), el horario y las franjas. Las franjas duran 2 horas porque ningún servicio dura más, así cada reserva ocupa exactamente una franja. Si quieres cambiar un precio, solo tocas este archivo y la web se actualiza sola, porque las tarjetas y el desplegable se crean a partir de estos datos.

También hay funciones pequeñas para fechas. Las fechas se guardan como texto `AAAA-MM-DD`, que es fácil de comparar (`"2026-12-01" < "2026-12-05"`) y evita problemas de zona horaria.

### Parte 2 · Almacén de reservas (`js/almacen-reservas.js`)
Es el **único** archivo que sabe que las reservas viven en `localStorage`. El resto de la web solo llama a `AlmacenReservas.listar()`, `crear()`, `cambiarEstado()`, `franjasOcupadas()` y `borrarTodo()`.

Todas son `async` aunque `localStorage` sea instantáneo. Así, el día que conectes una base de datos real, reescribes el interior de estas funciones con `fetch('/api/reservas')` y las demás páginas no cambian. Ejemplo:

```js
async function listar() {
  const respuesta = await fetch('/api/reservas');
  return respuesta.json();
}
```

`crear()` comprueba que la franja no esté ya ocupada. Una reserva cancelada deja su franja libre otra vez.

### Parte 3 · Página principal y diseño (`index.html`, `css/estilos.css`)
HTML semántico: `header`, `nav`, `main`, `section`, `footer`. Un aviso amarillo arriba dice que es una demo, y el pie lo repite.

El CSS es *mobile first*: los estilos normales son para móvil y con `@media (min-width: ...)` se reparten en más columnas en pantallas grandes. Los colores están en variables (`--color-primario`...) para cambiar el aspecto en un solo sitio.

Los scripts se cargan con `<script src>` normal (no módulos) para que la web funcione con doble clic en `index.html`, sin servidor.

### Parte 4 · Formulario de reserva (`js/reserva.js`)
1. Al elegir un día, se piden las franjas ocupadas y se pintan como botones. Las ocupadas o ya empezadas (si es hoy) salen tachadas y no se pueden elegir.
2. Al enviar, `validar()` revisa todo: servicio, día (no pasado, no domingo, máximo 60 días), franja, nombre (solo letras, mínimo 2) y teléfono (9 a 15 cifras). Los errores salen debajo de cada campo y el foco va al primero.
3. Se guarda con `AlmacenReservas.crear()`. Si justo otra persona cogió la franja, se avisa y se recargan las franjas.
4. Se oculta el formulario y se muestra el resumen.

Los textos que escribe el usuario se muestran con `textContent`, no con `innerHTML`, para que nadie pueda meter código HTML en la página.

### Parte 5 · Administración (`admin.html`, `js/admin.js`)
Lista las reservas agrupadas por día y ordenadas por franja, con contadores de pendientes, hechas y canceladas. Cada reserva pendiente se puede marcar como hecha o cancelar; las hechas o canceladas pueden volver a pendiente (si su franja sigue libre). Hay filtros para ver días pasados y canceladas, un botón para cargar reservas de ejemplo y otro para borrarlas todas.

**Importante:** esta página **no es segura**. No tiene login: cualquiera que conozca la dirección puede abrirla. Además, como los datos están en `localStorage`, cada navegador ve solo sus propias reservas. Para un taller real, haría falta un servidor con base de datos y autenticación que compruebe quién eres antes de mostrar o cambiar reservas.

## Cómo probarla

1. Abre `index.html` con doble clic (o arrástralo a Chrome, Firefox o Safari).
2. Pulsa «Confirmar reserva» con el formulario vacío y mira los errores.
3. Elige un día pasado o un domingo: verás el aviso.
4. Haz una reserva completa y mira la confirmación.
5. Pulsa «Hacer otra reserva», elige el mismo día: la franja sale «Ocupada».
6. Abre `admin.html` (enlace en el pie). Pulsa «Cargar reservas de ejemplo», marca una como hecha y cancela otra.
7. Vuelve a la web: la franja cancelada vuelve a estar libre.
8. Prueba en móvil: en Chrome, F12 → icono de móvil (Ctrl+Shift+M / Cmd+Shift+M).
9. Para ver los datos guardados: F12 → pestaña *Application* → *Local Storage*.

## Dos mejoras para hacer tú solo

1. **Días festivos cerrados.** Añade en `datos-taller.js` una lista como `const FESTIVOS = ['2026-12-25', '2027-01-01'];` y en `franjasDelDia()` devuelve `[]` si la fecha está en esa lista. Practicas arrays y condiciones, y verás que no hace falta tocar nada más.
2. **Buscador en la administración.** Añade un `<input type="search">` en `admin.html` y, en `pintarListado()`, filtra las reservas cuyo nombre o teléfono contengan el texto escrito (`r.nombre.toLowerCase().includes(texto)`). Escucha el evento `input` para que filtre mientras escribes.
