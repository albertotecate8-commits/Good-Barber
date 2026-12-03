// Iconos de Good Barber, dibujados a mano en SVG.
//
// Antes esto eran emoji (🏠 ✂️ 💈 💵). En el teléfono pasaban; en la
// computadora, el azul y el rojo de los emoji chocaban de frente con el azul
// marino y el dorado del rótulo. Un emoji además lo dibuja el sistema: cada
// aparato pinta el suyo, y ninguno es de la barbería.
//
// Todos comparten la misma rejilla de 24, el mismo grosor de trazo y los
// mismos remates. Heredan el color del texto (`currentColor`), así que el
// dorado del estado activo sale solo, sin una segunda versión de cada icono.

const TRAZOS = {
  // Inicio: la fachada de la barbería, no una casita genérica.
  inicio: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/>',

  // Agenda: calendario con el día marcado.
  agenda: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M7.5 14.5h3v3h-3z" fill="currentColor" stroke="none"/>',

  // Servicios: las tijeras, el oficio.
  servicios: '<circle cx="6" cy="18" r="2.6"/><circle cx="18" cy="18" r="2.6"/><path d="M7.8 16.2 18.5 4.5M16.2 16.2 5.5 4.5"/>',

  // Clientes: dos personas, la de atrás a medias.
  clientes: '<circle cx="9.5" cy="8" r="3.4"/><path d="M3.5 20c0-3.3 2.7-5.6 6-5.6s6 2.3 6 5.6"/><path d="M16.5 5.2a3.4 3.4 0 0 1 0 6.1"/><path d="M17.6 14.8c2.1.6 3.6 2.4 3.6 5.2"/>',

  // Historial: el reloj que va hacia atrás.
  historial: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.2 2"/>',

  // Perfil: una sola persona.
  perfil: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20.5c0-3.6 3.1-6.1 7-6.1s7 2.5 7 6.1"/>',

  // Resumen: las barras del dinero, de menor a mayor.
  resumen: '<path d="M4 20.5h16"/><path d="M7 20.5V13M12 20.5V7.5M17 20.5v-9"/>',

  // Barberos: el poste de barbería, con su espiral.
  barberos: '<rect x="8" y="6" width="8" height="13" rx="4"/><path d="M8 10.5 16 7.2M8 14.2l8-3.3M8 17.8l8-3.3"/><path d="M6.5 4.5h11M6.5 20.5h11"/>',

  // Ventas: el billete.
  ventas: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 10v4M18 10v4"/>',

  // Semanas: el corte semanal, la columna que se cierra.
  semanas: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="m8.5 15 2.3 2.3 4.7-4.6"/>',

  // Configuración: controles deslizantes. Un engrane de trazo a 24px se
  // convierte en un sol; esto no se confunde con nada.
  configuracion: '<path d="M4 7.5h10M18.5 7.5H20M4 16.5h3.5M12 16.5h8"/><circle cx="16" cy="7.5" r="2.4"/><circle cx="9.5" cy="16.5" r="2.4"/>',

  // Más: las tres de siempre.
  mas: '<circle cx="5.5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.5" fill="currentColor" stroke="none"/>',

  // Salir: el interruptor.
  salir: '<path d="M12 3v9"/><path d="M18.4 6.4a9 9 0 1 1-12.8 0"/>',
};

/* Devuelve el SVG del icono. `tam` solo cambia la caja: el trazo se mantiene
   para que todos pesen lo mismo en pantalla, que es de lo que vive un juego
   de iconos. */
export function icono(nombre, tam = 24) {
  const trazos = TRAZOS[nombre];
  if (!trazos) return "";
  return `<svg class="ico" width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true" focusable="false">${trazos}</svg>`;
}

export function existeIcono(nombre) {
  return Object.prototype.hasOwnProperty.call(TRAZOS, nombre);
}
