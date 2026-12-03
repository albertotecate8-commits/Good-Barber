# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Tres personas reales, no perfiles inventados:

- **Joaquín y Alberto, barberos.** Trabajan de pie, con las manos ocupadas y el
  cliente enfrente. Usan la aplicación en el iPhone, instalada en la pantalla
  de inicio, entre corte y corte. Lo que hacen: registrar la venta que acaban
  de cobrar, ver cuánto llevan hoy, revisar su agenda y cuánto les toca de la
  semana. Tienen prisa y no van a leer: lo que necesiten tiene que estar a un
  toque y sin formularios.
- **Alberto, administrador** (cuenta aparte de la de barbero). Ve el dinero de
  toda la barbería: ventas del día, de la semana y del mes, rendimiento por
  barbero, liquidaciones semanales, catálogo de servicios, clientes y el
  contenido de la página pública. Usa teléfono y computadora.
- **El cliente** no entra aquí: reserva desde la página pública, que es otra
  superficie (`/cliente/`, `/reservar/`).

## Product Purpose

Que una barbería pequeña lleve su operación y su dinero sin libreta: cada corte
cobrado queda registrado, cada semana se liquida con el reparto acordado, y las
citas entran solas desde la página pública. El éxito es que el barbero registre
la venta sin pensarlo y que al final de la semana el reparto cuadre sin discutir.

## Positioning

Está hecha para esta barbería, con su reparto real (porcentaje por barbero),
sus promociones por día y su cierre semanal. No es un calendario genérico al que
se le pega un cobro: la cita, la venta y la liquidación son la misma cadena.

## Operating Context

- **Teléfono primero, siempre.** El barbero no se sienta en una computadora. El
  administrador sí, a veces, para cerrar semanas.
- **Una mano, de pie, con prisa.** La venta rápida existe por esto.
- **Instalada como aplicación** en la pantalla de inicio (PWA), no en una
  pestaña del navegador. En iPhone eso es obligatorio para las notificaciones.
- **Interior de barbería**: luz artificial, pantalla con huellas, a veces a
  contraluz de la ventana.
- **Notificación push real** cuando entra una cita nueva, aunque la aplicación
  esté cerrada.

## Capabilities and Constraints

Qué hace:

- Panel de barbero: Inicio (lo de hoy y la semana), Agenda, Servicios (venta
  rápida de un toque + lista del día), Clientes, Historial, Perfil.
- Panel de administrador: Dashboard, Agenda, Barberos, Clientes, Servicios,
  Ventas, Semanas (liquidación), Historial, Configuración.
- Reservas públicas, catálogo editable, contenido de la portada editable desde
  el panel.

Restricciones técnicas, todas confirmadas en el código:

- **JavaScript con módulos ES, sin framework, sin empaquetador, sin
  `package.json`.** No hay build: lo que está en el repositorio es lo que se
  sirve. Cualquier diseño tiene que vivir en CSS y HTML escritos a mano.
- **Un solo sitio estático** con cuatro entradas: `/` (login + panel, admin o
  barbero según `profiles.role`), `/cliente/`, `/reservar/`, `/finanzas/`.
- **Supabase** (Postgres + RLS + Auth + Edge Functions) es el servidor. El RLS
  decide quién ve qué; el frontend nunca.
- **Service worker** con caché versionada: al cambiar archivos del shell hay que
  subir la versión o los teléfonos se quedan con lo viejo.
- **Vercel** despliega desde `main`. El dominio canónico es
  `goodbarber-web.vercel.app`.
- **Todo el texto de la interfaz y los comentarios del código, en español.**

## Brand Commitments

- **Nombre:** Good Barber. **Lema:** «Mejora tu estilo». Bajo el nombre, en el
  logotipo: «Haircut and Shave».
- **Logotipo** (lo mandó el dueño, es vinculante): letras doradas con relieve y
  filigrana ornamental, sobre azul marino profundo. Tipografía display con
  serifas, condensada, de rótulo de barbería clásica.
- **Azul marino y dorado son los colores de la casa.** Vienen del logotipo, no
  de una preferencia pasajera.
- Tono: directo y llano, de taller, nunca corporativo. Se habla de usted a nadie
  y se tutea sin confianzas: «Registra», «Tu parte», «Hoy».

## Evidence on Hand

- Logotipo oficial en mano, subido por el dueño.
- Datos reales en producción: barberos Joaquín y Alberto, catálogo de servicios,
  clientes, citas y ventas.
- Referencia visual vinculante que puso el dueño para el rediseño: una interfaz
  de tienda streetwear (URBX) — titulares display condensados en mayúsculas,
  jerarquía fuerte, tarjetas con imagen, botón pill de ancho completo en el
  color de acento, navegación inferior con iconos de línea, mucho aire.
- **No hay** fotografías propias de la barbería ni del equipo dentro del panel.
  No se deben inventar: el panel se resuelve con tipografía, color y espacio.

## Product Principles

1. **El teléfono manda.** Si algo solo funciona bien en pantalla grande, está
   mal hecho.
2. **El dinero se lee de un vistazo.** La cifra del día es lo primero y lo más
   grande; todo lo demás se subordina.
3. **Un toque vale más que una pantalla bonita.** Registrar una venta no puede
   costar un formulario.
4. **Nada se borra.** Lo cancelado queda como cancelado; el historial es el
   registro de lo que pasó.
5. **El servidor decide.** Los permisos, los totales y el reparto se calculan y
   se comprueban en la base de datos, nunca en el navegador.

## Accessibility & Inclusion

- Texto normal a 4.5:1 como mínimo; ya se corrigió una vez un gris que no
  llegaba y no se puede reintroducir.
- Objetivos táctiles de 44px o más: se usa con el pulgar y con prisa.
- `prefers-reduced-motion` se respeta en toda animación.
- Interfaz en español, sin jerga técnica: los errores de la base de datos se
  traducen antes de mostrarse.
