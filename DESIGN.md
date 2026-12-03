---
name: Good Barber — Panel
description: Negro de calle y verde ácido, con letra condensada de letrero y el rótulo de la barbería en blanco.
colors:
  bg: "#080808"
  bg-elevated: "#121212"
  bg-card: "#161616"
  bg-card-2: "#1d1d1d"
  bg-input: "#0b0b0b"
  border: "#2a2a2a"
  border-soft: "#1e1e1e"
  border-strong: "#3a3a3a"
  text: "#f5f5f5"
  text-muted: "#a9a9a9"
  text-faint: "#8c8c8c"
  accent: "#d4fb2e"
  accent-strong: "#e4ff6b"
  accent-deep: "#a8c91f"
  accent-contrast: "#0a0a0a"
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
  pill:
    backgroundColor: "{colors.bg-elevated}"
    textColor: "{colors.text}"
    rounded: "999px"
    padding: "10px 18px"
---

# Sistema visual — Panel de Good Barber

## Overview

El panel toma el mundo de la referencia que puso el dueño: una interfaz de
ropa de calle. Negro plano, verde ácido, titulares condensados en mayúsculas,
tarjetas, botón de ancho completo en el color de acción y navegación con
iconos de línea.

El rótulo de la barbería no desaparece: vive en el logotipo, en blanco, donde
en la referencia va el suyo.

Es una superficie de **trabajo** (Operate), no un escaparate. El mundo aporta
cuatro cosas y solo cuatro: **tipografía, color, densidad y una firma** —el
subrayado de marcador—. No aporta la navegación ni los controles, que siguen
siendo los que cualquiera sabe usar.

La escena manda sobre el gusto: esto se usa de pie, con el teléfono en una
mano, dentro de una barbería con luz artificial. De ahí el fondo negro y las
cifras enormes.

## Colors

### Primary
**Verde ácido `#d4fb2e`**, muestreado de la referencia. Es el color de la
acción y del dinero, y se usa con medida: la cifra del día, el botón
principal, el elemento activo de la navegación, el subrayado. Nada más.
`accent-strong #e4ff6b` para énfasis; `accent-deep #a8c91f` para hundidos.
Sobre el verde, el texto va en `#0a0a0a` (16.6:1).

### Neutral
**Negro plano en cinco capas**, desde el `#080808` de la referencia:
`bg #080808` → `bg-elevated #121212` → `bg-card #161616` → `bg-card-2 #1d1d1d`,
con `bg-input #0b0b0b` hundido. Los bordes suben la misma escala.

Texto `#f5f5f5`, secundario `#a9a9a9` (8.5:1), terciario `#8c8c8c` (6:1).
Sobre un negro neutro el secundario es neutro; el teñido se reserva a
superficies de color.

### Named Rules
- **El verde no se reparte.** Si todo es verde, nada lo es. Un elemento verde
  manda por pantalla; el resto es negro y blanco.
- **El dinero es verde.** Cualquier cifra en pesos que importe va en verde y
  en voz de rótulo. El verde de «éxito» no se usa para dinero.
- **Contraste comprobado, no supuesto.** Todo texto ≥4.5:1 (grande ≥3:1),
  verificado sobre lo renderizado.

## Typography

Dos voces, con trabajos distintos y sin solaparse.

**Big Shoulders Display** (condensada, de letrero) para titulares de pantalla,
titulares de sección, cifras de dinero y valores de estadística. Siempre en
MAYÚSCULAS en los titulares. Nunca en texto corrido.

**Archivo** para todo lo que se lee: etiquetas, párrafos, campos, botones,
navegación.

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
- Toda cifra lleva `tabular-nums`: una columna de precios que baila no se lee.

## Layout

Teléfono primero. `.container` a 960px como máximo, 16px de margen. En móvil
reserva abajo `nav-height + 54px + safe-area` para la barra flotante — y esa
reserva va en el contenido que se desplaza, no en `#app`, porque `.app-shell`
mide 100vh y un relleno por fuera deja el hueco debajo del cascarón.

De 981px en adelante aparece la barra lateral con el emblema, y el encabezado
deja de repetir la marca.

Rejilla de estadísticas a dos columnas. **Tres tarjetas no dejan una
huérfana:** la tercera ocupa el ancho (`.stat-box-ancho`).

## Elevation & Depth

### Shadow Vocabulary
Las sombras son **negras**, con desplazamiento y desenfoque, como las de un
objeto iluminado desde arriba: `--shadow-xs` a `--shadow-lg`, más
`--inset-hairline` (una línea clara de 1px arriba) que insinúa el canto.

### Named Rules
- **Ningún resplandor de color.** Un halo verde sin desplazamiento no es
  profundidad, es adorno — y emborrona el canto del propio botón verde.
  La elevación se declara una vez: borde **o** sombra, nunca compitiendo.

## Shapes

Radios de 10px (controles pequeños) a 34px (paneles flotantes). Las tarjetas
van a 22px. Las píldoras (`999px`) se reservan a pestañas y chips.

**El subrayado de marcador** es la firma: un trazo verde, ligeramente
inclinado y con el canto irregular, de 96×10px. Va debajo de cada titular de
pantalla y debajo de la cifra del día. Siempre corto y a la izquierda — es un
remate, no un subrayado de procesador de texto.

## Components

### Buttons
Primario: degradado verde, texto negro (16.6:1), 16px de radio, mínimo 44px
de alto. Fantasma: superficie elevada con borde.

### Cards / Containers
Degradado vertical sutil de `bg-card-2` a `bg-card`, borde `border-soft`,
22px de radio. **Tarjetas anidadas, nunca.**

### Iconos
Dibujados en SVG (`js/iconos.js`), rejilla de 24, trazo 1.7, remates
redondeados, `currentColor`. **Nunca emoji**: cada sistema dibuja el suyo y
ninguno es de la barbería.

### El logotipo
`assets/img/*-blanco.png`, extraído del original con alfa derivado de la
luminancia. En blanco, no en su dorado: el dorado al lado del verde ácido se
apaga, y en la referencia el logotipo va en blanco. El emblema completo con
filigrana en login y barra lateral; solo el nombre en el encabezado del
teléfono, donde la filigrana no se leería.

### Inputs / Fields
Fondo hundido (`bg-input`), borde que se vuelve verde al enfocar. El anillo de
foco con teclado es `outline: 2px solid var(--accent)` con 2px de separación.

### Superficies del navegador
La selección, el cursor de texto, el anillo de foco y la barra de
desplazamiento están tematizados. Lo que no se dibuja también es de la casa.

## Do's and Don'ts

**Sí**
- Comprobar el contraste sobre lo renderizado antes de dar algo por bueno.
- Dejar que la cifra del día sea lo más grande de su pantalla.
- Objetivos táctiles de 44px: se usa con el pulgar y con prisa.
- Respetar `prefers-reduced-motion` en toda animación.

**No**
- Emoji como iconos.
- Resplandores de color sobre el fondo negro.
- Verde repartido por toda la pantalla.
- Cortar una etiqueta con puntos suspensivos: se acorta el texto.
- `animation-fill-mode: both` con transformaciones en un contenedor: la matriz
  identidad que deja crea bloque contenedor y rompe cualquier hijo
  `position: fixed`. Se usa `backwards`.
