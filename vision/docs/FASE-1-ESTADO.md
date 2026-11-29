# Fase 1 — Aplicación administrativa: entrega (28 nov 2026)

**URL:** https://smart-business-vision.netlify.app (Netlify, plan gratuito).
**Base de datos:** proyecto propio de Supabase `mwyerhivkvumsepxynyq`, esquema
`vision` (plan gratuito). No se tocaron los proyectos de Good Barber ni de
Finanzas. No se activó ningún pago.

Decisión del propietario (28 nov): la Fase 1 entrega la aplicación
administrativa completa. La conexión de las cámaras, la detección de personas,
el conteo, la ocupación y las alertas automáticas pasan a la **Fase 2**.

## Funciones terminadas

Todas leen y guardan datos reales en Supabase. Los indicadores dicen
«Sin datos» hasta que se capturan servicios: no hay datos de ejemplo.

| Módulo | Qué hace | Dónde |
|---|---|---|
| Dashboard general y comparativo | Servicios, ingresos y clientes de hoy; ingresos de la semana y del mes; mejor empleado del mes; tabla comparativa Good Barber / Glamour Studio; últimos servicios | Inicio |
| Página de cada negocio | Los mismos indicadores solo de ese negocio, horario, estaciones, cámaras (Fase 2) y seguridad | Inicio → negocio |
| Administración de negocios | Nombre, color, activo, nombre del establecimiento | Ajustes → Negocios |
| Horarios comerciales | Semana por negocio, confirmación del propietario | Ajustes → Horarios |
| Empleados | Alta, edición, desactivación y borrado (solo sin historial); negocio o ambos; puesto; teléfono; % de comisión; fecha de ingreso; cuenta vinculada; notas | Ajustes → Empleados |
| Puestos | Alta, edición, desactivación y borrado | Ajustes → Empleados |
| Horario por empleado | Semana con días de trabajo y de descanso; tabla semanal | Ajustes → Empleados → Horario |
| Catálogo de servicios y precios | Por negocio: nombre, precio, duración, activo; no se borra si tiene ventas | Ajustes → Servicios y precios |
| Registro de servicios realizados | Negocio, servicio (propone precio y duración), quién atendió, cliente (buscar o dar de alta en el momento), fecha y hora, duración, precio, propina, forma de pago, notas; edición y borrado | Servicios (y desde la ficha del cliente) |
| Clientes e historial | Búsqueda por nombre, teléfono o correo; teléfono no duplicado; ficha con visitas, total gastado, ticket promedio, última visita, servicio favorito, empleado que más le atiende e historial | Clientes |
| Productividad e ingresos por empleado | Servicios, ingresos, comisión, propinas, duración promedio, horas trabajadas contra horas de su horario (desde su ingreso), ocupación e ingreso por hora | Reportes |
| Reportes diario, semanal y mensual | Por negocio o ambos y por empleado; ingresos por día; comparativo por negocio; servicios más vendidos; formas de pago; servicios por hora; clientes nuevos; exportación a CSV | Reportes |
| Inventario y configuración de cámaras | Modelo, ubicación, perfil, líneas de entrada y salida (la lectura del video es Fase 2) | Ajustes → Cámaras |
| Zonas y estaciones | Estaciones por negocio y su zona dibujada sobre la imagen | Ajustes → Estaciones |
| Usuarios, roles y seguridad | El propietario **crea cuentas desde la app** (contraseña temporal) o da acceso a cuentas existentes, cambia roles, quita el acceso y pone contraseñas temporales; tabla de permisos | Ajustes → Usuarios y permisos |
| Mi cuenta | Cambio de contraseña y cierre de sesión | Ajustes → Mi cuenta |
| Diseño móvil y navegación | Barra inferior en iPhone (Inicio · Servicios · Clientes · Reportes · Ajustes), columna lateral en escritorio, PWA instalable | Toda la app |

### Roles (los aplica la base de datos con RLS)

| Permiso | Propietario | Administrador | Empleado | Solo lectura |
|---|---|---|---|---|
| Ver dashboard, clientes y reportes | ✓ | ✓ | ✓ | ✓ |
| Registrar servicios y clientes | ✓ | ✓ | ✓ | — |
| Corregir servicios de otros | ✓ | ✓ | — (solo los suyos) | — |
| Catálogo, empleados, horarios, cámaras, estaciones | ✓ | ✓ | — | — |
| Eliminar clientes | ✓ | ✓ | — | — |
| Crear cuentas y cambiar roles | ✓ | — | — | — |

## Pruebas verificables

| Prueba | Cómo repetirla | Resultado (28 nov 2026) |
|---|---|---|
| Base de datos local: migraciones dos veces, RLS de los 4 roles, alta de cuentas autorizada, respaldo y restauración | `bash supabase/tests/run.sh` | Todas pasan |
| Lógica de dinero, periodos en America/Mexico_City, reportes, comisiones, horas de horario, CSV | `npx vitest run` | 43 de 43 |
| API real de Supabase: anónimo, propietario, puestos, empleados, horario, catálogo, clientes, servicios, separación de negocios, historial protegido, **cuenta Empleado creada desde la app** y sus límites | `node --env-file=.env.local scripts/prueba-supabase-real.mjs` (ver encabezado) | 40 de 40 |
| Navegador sobre el **sitio publicado** con la base real, en iPhone 14 y escritorio 1366×900 | `node scripts/e2e-admin.cjs <carpeta> <archivo-contraseña> <correo> mobile\|desktop` | 18 de 18 en cada uno |
| Restos de prueba en la base real | `node --env-file=.env.local scripts/limpieza-e2e.mjs …` + conteo SQL | 0 servicios, 0 clientes, 0 empleados, 0 catálogo, 0 puestos |
| Revisión de secretos del sitio compilado | `npm run secrets:check` | Sin claves secretas |
| Alertas de seguridad de Supabase | Security Advisor | Solo «protección de contraseñas filtradas» (opción del panel, ver pendientes) |

Las 18 comprobaciones en navegador cubren: inicio de sesión; las 5 secciones;
catálogo; puesto, empleado con comisión y horario; cliente y ficha; servicio
con precio propuesto y propina; lista del día; búsqueda; reporte mensual con
comisión correcta, CSV y vistas día/semana; dashboard; página del negocio;
usuarios; configuración sin desbordes; **datos separados** de Good Barber y
Glamour Studio (catálogo, reportes y página de cada negocio); **editar y
desactivar empleado** (deja de ofrecerse y su historial sigue); **alta de una
cuenta Empleado** que entra, solo registra y luego pierde el acceso; borrado
de todo por la interfaz; cierre de sesión.

Capturas: `docs/evidencia/fase1-admin/`.

### Errores encontrados por las pruebas y corregidos

1. El bloqueo de registro público impedía también que el propietario creara
   cuentas desde la app (Supabase Auth agrega el metadato después de crear
   al usuario). Solución: lista de altas autorizadas de un solo uso y
   caducidad de 10 min, que solo llena la función del propietario
   (migración `20261128130000`). Durante la corrección, una primera versión
   «security definer» habría abierto el registro público; se detectó y se
   corrigió en el acto. La prueba real confirma que el registro público
   sigue bloqueado.
2. El distintivo «Powered by Netlify» tapaba botones de los formularios en
   el iPhone: se oculta mientras hay un formulario abierto.
3. Al cambiar de negocio en Reportes se veían un instante las cifras del
   filtro anterior: ahora se muestra «Cargando…».
4. Etiquetas del gráfico diario encimadas en el iPhone; horas de horario
   contadas antes de la fecha de ingreso del empleado.

## Dashboard estilo iOS (29 nov 2026)

Diseño de la referencia del propietario (fondo gris azulado, tarjetas
blancas, azul #2F80ED, navegación flotante de 4 iconos). KPIs y jerarquía:
`DASHBOARD-KPIS.md`.

| Pantalla | Ruta | Datos |
|---|---|---|
| Mis Cámaras | `/dispositivos/` | 2 cámaras y 4 estaciones reales (Silla 1 y 2 en Good Barber; Mesa 1 y 2 en Glamour Studio); estado real («Sin conexión al sistema», «Sin datos aún»); interruptor «Análisis» que se guarda |
| Análisis del negocio | `/analisis/` | Clientes atendidos del periodo (diario, semanal, mensual) con comparación real; barras de 5 periodos; uso por estación desde el registro de servicios |
| Controlador | `/dispositivos/estacion/?id=…` | Permanencia mínima y tolerancia de salida (se guardan); ocupación de hoy (Fase 2); modo nocturno calculado del horario |

Vista de ejemplo del diseño: agregar `?ejemplo=1`; siempre muestra el aviso
«Datos de ejemplo» y no guarda nada. Pruebas: `scripts/e2e-dashboard.cjs`
(7 de 7 en iPhone y escritorio sobre el sitio publicado) y la regresión
`scripts/e2e-admin.cjs` (sin la parte del propietario).

## Pendiente

| Pendiente | Por qué | Quién |
|---|---|---|
| Capturar los datos reales: empleados, puestos, catálogo y precios de cada negocio, horario de Glamour Studio | No se inventan | Propietario, en la app |
| Correo de recuperación de contraseña | Supabase envía el enlace a `localhost:3000` porque la Site URL de Auth no está configurada. Alternativa ya funcionando: el propietario pone una contraseña temporal desde Usuarios | Propietario: Supabase → Authentication → URL Configuration → Site URL `https://smart-business-vision.netlify.app` y Redirect URL `https://smart-business-vision.netlify.app/restablecer/` |
| Protección de contraseñas filtradas | Opción del panel de Auth | Propietario: Authentication → Passwords (si su plan gratuito la ofrece) |
| Prueba en un iPhone físico | Se probó con la emulación de iPhone 14 de Chromium/Playwright, no en Safari real | Propietario: abrir la URL en Safari → Compartir → Agregar a inicio |
| Índice de `employees.user_id` | Aviso informativo de rendimiento; irrelevante con pocos empleados | Siguiente migración |
| Cuentas de prueba | Quedan 3 cuentas `prueba-empleado-…@example.com` **sin acceso** (desactivadas) | Opcional: borrarlas en Authentication → Users |

## Fase 2 — Inteligencia artificial y cámaras (no iniciada)

Conexión de las Tapo C110, detección de personas, conteo de entradas y
salidas, ocupación de estaciones y alertas automáticas. El motor
(`vision/engine/`), sus tablas y los editores de zonas y líneas ya existen y
están probados sin cámaras; el bloqueo de conectividad está documentado en
`CONEXION-CAMARAS.md` (sin equipo en el local y sin abrir los puertos 554 ni
2020 no hay vía gratuita para que un servidor reciba el video).
