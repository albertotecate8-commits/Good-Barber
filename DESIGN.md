---
name: Good Barber — Panel
description: El rótulo de la barbería hecho interfaz — azul marino, dorado y letra condensada de letrero.
colors:
  bg: "#000b1f"
  bg-elevated: "#03142e"
  bg-card: "#061a38"
  bg-card-2: "#0a2246"
  bg-input: "#00081a"
  border: "#15325e"
  border-soft: "#0c2546"
  border-strong: "#214884"
  text: "#f3f6fb"
  text-muted: "#9fb2ce"
  text-faint: "#8098bc"
  accent: "#d8ac52"
  accent-strong: "#efd08a"
  accent-deep: "#a9821e"
  accent-contrast: "#000b1f"
  success: "#35c780"
  danger: "#f0554c"
  warning: "#e8b968"
  info: "#5aa9e6"
typography:
  display:
    fontFamily: "Big Shoulders Display, Archivo, sans-serif"
    fontSize: "clamp(34px, 10vw, 46px)"
    fontWeight: 700
    lineHeight: 0.92
    letterSpacing: "0.005em"
  cifra:
    fontFamily: "Big Shoulders Display, Archivo, sans-serif"
    fontSize: "clamp(54px, 17vw, 76px)"
    fontWeight: 700
    lineHeight: 0.88
    letterSpacing: "0.004em"
  seccion:
    fontFamily: "Big Shoulders Display, Archivo, sans-serif"
    fontSize: "23px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.01em"
  body:
    fontFamily: "Archivo, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  etiqueta:
    fontFamily: "Archivo, sans-serif"
    fontSize: "10.5px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.11em"
rounded:
  sm: "10px"
  md: "16px"
  lg: "22px"
  xl: "28px"
  2xl: "34px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "22px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-contrast}"
    rounded: "{rounded.md}"
    padding: "14px 20px"
  button-primary-hover:
    backgroundColor: "{colors.accent-strong}"
    textColor: "{colors.accent-contrast}"
  button-ghost:
    backgroundColor: "{colors.bg-elevated}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "14px 20px"
  card:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "20px"
  input:
    backgroundColor: "{colors.bg-input}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "14px 16px"
  nav-item-active:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent}"
    rounded: "{rounded.md}"
---

# Sistema visual — Panel de Good Barber

## Overview

El panel es el rótulo de la barbería llevado a la pantalla. No hay una paleta
«elegida»: el azul marino y el dorado están muestreados del logotipo que el
dueño mandó, y la letra de los titulares es una condensada de letrero, de la
misma familia visual que el rotulado del local.

Es una superficie de **trabajo** (Operate), no un escaparate. El mundo visual
aporta cuatro cosas y solo cuatro: **tipografía, color, densidad y una firma**
—la regla dorada—. No aporta la navegación ni los controles, que siguen siendo
los que cualquiera sabe usar: pestañas, campos, listas, barra inferior.

La escena manda sobre el gusto: esto se usa de pie, con el teléfono en una
mano, dentro de una barbería con luz artificial y a veces a contraluz de la
ventana. De ahí el fondo oscuro y las cifras enormes.

## Colors

### Primary
**Dorado `#d8ac52`.** Del logotipo: `#a9821e` es el cuerpo de la letra y
`#deba60` el relieve; el token queda entre los dos. Es el color del dinero y
de la acción. Se usa con medida: la cifra del día, el botón principal, el
elemento activo de la navegación, la regla. Nada más.
`accent-strong #efd08a` para énfasis y hover; `accent-deep #a9821e` para los
filetes de la regla.

### Neutral
**Azul marino en cinco capas**, todas del fondo del logotipo (`#000d1a` a
`#00183c`, dominante `#001635`): `bg #000b1f` → `bg-elevated #03142e` →
`bg-card #061a38` → `bg-card-2 #0a2246`, con `bg-input #00081a` hundido.
Los bordes suben la misma escala: `border-soft`, `border`, `border-strong`.

El texto secundario está **teñido del propio azul** (`#9fb2ce`, `#8098bc`),
nunca gris: un gris neutro sobre una superficie de color se ve sucio.

### Named Rules
- **El dorado no se reparte.** Si todo es dorado, nada lo es. Un elemento
  dorado por pantalla manda; los demás son azul y blanco.
- **El dinero es dorado.** Cualquier cifra en pesos que importe va en dorado y
  en voz de rótulo. El verde de éxito no se usa para dinero.
- **Contraste comprobado, no supuesto.** Todo texto ≥4.5:1 (grande ≥3:1),
  verificado sobre lo renderizado, no sobre la paleta.

## Typography

Dos voces, con trabajos distintos y sin solaparse.

**Big Shoulders Display** (condensada, de letrero) para titulares de pantalla,
titulares de sección, cifras de dinero y valores de estadística. Siempre en
MAYÚSCULAS en los titulares. Nunca en texto corrido.

**Archivo** para todo lo que se lee: etiquetas, párrafos, campos, botones,
navegación. Es una grotesca de trabajo, legible a 11px y a un brazo de
distancia.

Las dos se sirven desde el propio sitio (`assets/fonts/*.woff2`), no desde
Google: la aplicación se instala en el teléfono y tiene que verse igual sin
conexión.

### Hierarchy
| Papel | Voz | Tamaño |
|---|---|---|
| Titular de pantalla | display, mayúsculas | `clamp(34px, 10vw, 46px)` |
| Cifra del día | display | `clamp(54px, 17vw, 76px)` |
| Titular de sección | display, mayúsculas | 23px |
| Valor de estadística | display | 34px |
| Texto | Archivo | 15px |
| Etiqueta | Archivo 700, mayúsculas, `0.11em` | 10.5px |

### Named Rules
- Los titulares van en mayúsculas; el texto corrido, nunca.
- Toda cifra lleva `font-variant-numeric: tabular-nums`: una columna de precios
  que baila no se puede leer.

## Layout

Teléfono primero. `.container` a 960px como máximo, 16px de margen. En móvil
reserva abajo `nav-height + 54px + safe-area` para la barra flotante — y esa
reserva va en el contenido que se desplaza, no en `#app`, porque `.app-shell`
mide 100vh y un relleno por fuera deja el hueco debajo del cascarón.

De 981px en adelante aparece la barra lateral con el emblema completo, y el
encabezado deja de repetir la marca.

Rejilla de estadísticas a dos columnas. **Tres tarjetas no dejan una huérfana:**
la tercera ocupa el ancho (`.stat-box-ancho`).

## Elevation & Depth

### Shadow Vocabulary
Las sombras son **oscuras**, con desplazamiento y desenfoque, como las de un
objeto iluminado desde arriba: `--shadow-xs` a `--shadow-lg`, más
`--inset-hairline` (una línea clara de 1px arriba) que insinúa el canto.

### Named Rules
- **Ningún resplandor de color.** Un halo dorado sin desplazamiento no es
  profundidad, es adorno — y emborrona el canto del propio botón dorado.
  La elevación se declara una vez: borde **o** sombra, nunca las dos
  compitiendo.

## Shapes

Radios de 10px (controles pequeños) a 34px (paneles flotantes). Las tarjetas
van a 22px. Las píldoras se reservan a controles pequeños: pestañas y chips.

**La regla dorada** es la firma de la casa: dos filetes y un rombo al centro,
el ornamento del logotipo reducido a lo que se lee a 9px de alto. Va debajo de
cada titular de pantalla y debajo de la cifra del día. 108px de ancho, siempre
corta y alineada a la izquierda — es un remate, no un subrayado.

## Components

### Buttons
Primario: degradado dorado, texto azul marino (9.3:1), 16px de radio, mínimo
44px de alto. Fantasma: superficie elevada con borde.

### Cards / Containers
Degradado vertical sutil de `bg-card-2` a `bg-card`, borde `border-soft`,
22px de radio. **Tarjetas anidadas, nunca** — salvo la rejilla de estadísticas
dentro de la tarjeta de la semana, que es una rejilla, no una tarjeta dentro
de otra.

### Iconos
Dibujados en SVG (`js/iconos.js`), rejilla de 24, trazo 1.7, remates
redondeados, `currentColor`. **Nunca emoji**: cada sistema dibuja el suyo y
ninguno es de la barbería.

### Inputs / Fields
Fondo hundido (`bg-input`), borde que se vuelve dorado al enfocar. El anillo
de foco con teclado es `outline: 2px solid var(--accent)` con 2px de
separación, global.

### Superficies del navegador
La selección, el cursor de texto, el anillo de foco y la barra de
desplazamiento están tematizados. Lo que no se dibuja también es de la casa.

## Do's and Don'ts

**Sí**
- Sacar cualquier color nuevo del logotipo, muestreándolo.
- Comprobar el contraste sobre lo renderizado antes de dar algo por bueno.
- Dejar que la cifra del día sea lo más grande de su pantalla.
- Objetivos táctiles de 44px: se usa con el pulgar y con prisa.
- Respetar `prefers-reduced-motion` en toda animación.

**No**
- Emoji como iconos.
- Resplandores de color sobre el fondo oscuro.
- Dorado repartido por toda la pantalla.
- Gris neutro para texto secundario sobre el azul.
- Cortar una etiqueta con puntos suspensivos: se acorta el texto.
- `animation-fill-mode: both` con transformaciones en un contenedor: la matriz
  identidad que deja crea bloque contenedor y rompe cualquier hijo
  `position: fixed`. Se usa `backwards`.
