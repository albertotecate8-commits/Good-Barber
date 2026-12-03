---
name: Good Barber — Panel
description: El diseño de la referencia de calle —botones de píldora, recuadros planos, letra condensada— con los colores de Good Barber: negro y dorado.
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
  accent: "#d8ac52"
  accent-strong: "#efd08a"
  accent-deep: "#a9821e"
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

El panel toma de la referencia que puso el dueño su ESQUELETO y su manera,
no su paleta.

El esqueleto no apila tarjetas iguales una tras otra, que era lo que hacía
Good Barber. Alterna cuatro densidades distintas, y eso es lo que hace que
la pantalla se lea de un vistazo:

1. **El anuncio** ocupa la primera pantalla con una sola cifra enorme.
2. **El carrusel** se desplaza en horizontal, con láminas.
3. **La lista** es corta y tiene salida («Ver todo →»).
4. **La tira** cierra al pie con cuatro columnas de dato duro.

Y su manera: botones de píldora con la palabra en mayúsculas condensadas y
una flecha, planos con un filete visible en vez de degradados, encabezados
de sección discretos y navegación de iconos de línea donde el activo se
marca con color, no con cápsula.

Los colores son los de Good Barber: el negro de fondo y el dorado del
rótulo.

Es una superficie de **trabajo** (Operate), no un escaparate. El mundo aporta
cuatro cosas y solo cuatro: **tipografía, color, densidad y una firma** —el
subrayado de marcador—. No aporta la navegación ni los controles, que siguen
siendo los que cualquiera sabe usar.

La escena manda sobre el gusto: esto se usa de pie, con el teléfono en una
mano, dentro de una barbería con luz artificial. De ahí el fondo negro y las
cifras enormes.

## Colors

### Primary
**Dorado `#d8ac52`**, del rótulo de la barbería: `#a9821e` es el cuerpo de la
letra y `#deba60` el relieve; el token queda entre los dos. Es el color de la
acción y del dinero, y se usa con medida: la cifra del día, el botón
principal, el elemento activo de la navegación, el subrayado. Nada más.
`accent-strong #efd08a` para énfasis; `accent-deep #a9821e` para hundidos.
Sobre el dorado, el texto va en `#0a0a0a` (9.4:1).

### Neutral
**Negro plano en cinco capas**, desde el `#080808` de la referencia:
`bg #080808` → `bg-elevated #121212` → `bg-card #161616` → `bg-card-2 #1d1d1d`,
con `bg-input #0b0b0b` hundido. Los bordes suben la misma escala.

Texto `#f5f5f5`, secundario `#a9a9a9` (8.5:1), terciario `#8c8c8c` (6:1).
Sobre un negro neutro el secundario es neutro; el teñido se reserva a
superficies de color.

### Named Rules
- **El dorado no se reparte.** Si todo es dorado, nada lo es. Un elemento
  dorado manda por pantalla; el resto es negro y blanco.
- **El dinero es dorado.** Cualquier cifra en pesos que importe va en dorado
  y en voz de rótulo. El verde de «éxito» no se usa para dinero.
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

**La portada no usa tarjetas.** `.anuncio`, `.bloque`, `.renglon` y `.tira`
se separan con filetes, no con cajas: una pila de recuadros iguales es el
contenedor perezoso, y era justo el problema del diseño anterior.

El carrusel (`.rail`) se sale 16px del margen derecho a propósito, para que
se vea que hay más a la derecha. La tira pasa de cuatro a dos columnas por
debajo de 400px, donde cuatro aprietan el dinero.

## Elevation & Depth

### Shadow Vocabulary
Las sombras son **negras**, con desplazamiento y desenfoque, como las de un
objeto iluminado desde arriba: `--shadow-xs` a `--shadow-lg`, más
`--inset-hairline` (una línea clara de 1px arriba) que insinúa el canto.

### Named Rules
- **Ningún resplandor de color.** Un halo dorado sin desplazamiento no es
  profundidad, es adorno — y emborrona el canto del propio botón dorado.
  La elevación se declara una vez: borde **o** sombra, nunca compitiendo.

## Shapes

Radios de 10px (controles pequeños) a 34px (paneles flotantes). Las tarjetas
van a 22px. Las píldoras (`999px`) son del botón principal, las pestañas y los chips.

**El subrayado de marcador** es la firma: un trazo dorado, ligeramente
inclinado y con el canto irregular, de 96×10px. Va debajo de cada titular de
pantalla y debajo de la cifra del día. Siempre corto y a la izquierda — es un
remate, no un subrayado de procesador de texto.

## Components

### Buttons
Primario: **píldora** (`999px`) con **cuerpo**. No es un plano: es una pieza
con canto.
- Una luz de 1px arriba y una sombra de 1px abajo, por dentro.
- Un **labio** sólido de 5px en `accent-deep`: el grosor de la pieza.
- Una sombra de apoyo, oscura y con desplazamiento.
- Al pulsar, `translateY(4px)` y el labio se reduce a 1px: el botón recorre
  exactamente lo que medía de grosor. Eso es lo que hace que el dedo note el
  recorrido. **No se encoge**: encogerse no es lo que hace una pieza física.

El degradado interior es de un 4% y va de arriba abajo: es iluminación, no
decoración. La palabra en mayúsculas condensadas y una flecha al final.
Texto negro (9.4:1), mínimo 48px de alto.

El fantasma tiene el mismo cuerpo en grafito: la jerarquía la da el color,
no la falta de volumen.

### El caramelo de barbería
El poste de rayas que gira en la puerta de toda barbería, puesto a trabajar
como indicador de espera. Sustituye al anillo giratorio —un anillo no es de
nadie— en las 26 pantallas donde la aplicación espera, y recorre el botón
primario mientras un guardado viaja al servidor (`.cargando`).

Gira sin trucos: las rayas son un degradado repetido en diagonal y lo que se
anima es la POSICIÓN del degradado, no el elemento. Un cilindro con rayas
helicoidales se ve exactamente así al girar, y a diferencia de rotar el
elemento, esto no cuesta un repintado de diseño. Lleva remates de latón
arriba y abajo y sombreado de cilindro a los lados.

Con `prefers-reduced-motion` el poste se queda quieto: sigue diciendo
«barbería» y no marea a nadie.

### La portada
- `.anuncio` — kicker, cifra `clamp(66px, 22vw, 108px)`, subrayado, subtítulo
  y el botón de ancho completo. La cifra lleva `padding-top: 0.06em` porque
  con `line-height: 0.82` la caja no contiene sus propios trazos ascendentes
  y se monta sobre el kicker.
- `.bloque` + `.bloque-cabecera` — título a la izquierda, `Ver todo →` o una
  nota a la derecha.
- `.rail` + `.lamina` — láminas de 118px (150px en computadora) con la foto
  del servicio. **Sin foto, la inicial en grande**, no un icono de adorno:
  una letra se lee desde lejos y no finge ser una fotografía.
- `.renglon` — rejilla de dos columnas y dos filas: nombre arriba, quién y
  cuándo debajo, importe a la derecha ocupando las dos filas.
- `.tira` + `.tira-col` — cuatro columnas separadas por filete.

### Cards / Containers
**Planos**, sin degradado y sin sombra proyectada: relleno sólido y un
filete de 1px que se ve, 22px de radio. Llevan la **misma línea de luz de
1px arriba** que el botón: es la misma lámpara iluminando toda la pantalla,
y es lo que hace que el conjunto se vea armado y no pegado. La elevación se declara una vez, y aquí es el
borde. La tarjeta de la cifra del día lleva filete dorado para distinguirse.
**Tarjetas anidadas, nunca.**

### Iconos
Dibujados en SVG (`js/iconos.js`), rejilla de 24, trazo 1.7, remates
redondeados, `currentColor`. **Nunca emoji**: cada sistema dibuja el suyo y
ninguno es de la barbería.

### El logotipo
`assets/img/*-blanco.png`, extraído del original con alfa derivado de la
luminancia. En su dorado, que es el mismo acento de la interfaz. El emblema completo con
filigrana en login y barra lateral; solo el nombre en el encabezado del
teléfono, donde la filigrana no se leería.

### Inputs / Fields
Fondo hundido (`bg-input`), borde que se vuelve dorado al enfocar. El anillo de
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
- Que un botón se encoja al pulsar. Baja, como una pieza de verdad.
- Degradados metálicos en los botones: la referencia usa planos sólidos.
- Dorado repartido por toda la pantalla.
- Cortar una etiqueta con puntos suspensivos: se acorta el texto.
- `animation-fill-mode: both` con transformaciones en un contenedor: la matriz
  identidad que deja crea bloque contenedor y rompe cualquier hijo
  `position: fixed`. Se usa `backwards`.
