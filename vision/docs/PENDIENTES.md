# Pendientes y decisiones abiertas (28 nov 2026)

El estado completo, con pruebas, está en [`FASE-1-ESTADO.md`](FASE-1-ESTADO.md).

## Fase 1 (aplicación administrativa) — entregada

Pendientes que solo puede resolver el propietario:

1. Capturar los datos reales en la app: empleados, puestos, catálogo y
   precios de cada negocio, y el horario de Glamour Studio (marcarlo como
   confirmado).
2. Supabase → Authentication → URL Configuration: Site URL
   `https://smart-business-vision.netlify.app` y Redirect URL
   `https://smart-business-vision.netlify.app/restablecer/` (para que el correo
   de «olvidé mi contraseña» funcione). Mientras tanto, el propietario pone
   contraseñas temporales desde Ajustes → Usuarios.
3. Probar la app instalada en el iPhone físico (Safari → Compartir →
   Agregar a inicio).
4. Opcional: borrar las cuentas `prueba-empleado-…@example.com` (ya sin
   acceso) en Authentication → Users.

## Fase 2 (cámaras e inteligencia artificial) — en pausa

**Decisión del propietario (2 dic 2026): opción C.** No hay ningún equipo
disponible para dejar en el local y no se abrirán puertos del módem, así que
las cámaras no se conectan al sistema. Se usa la app Tapo para ver en vivo y
para las alertas, y Smart Business Vision para la administración. Las
cámaras están configuradas para la red local (Glamour Studio: IP fija
192.168.1.59, con Cuenta de cámara creada en Tapo). Se retoma si en el futuro
hay un equipo (laptop, computadora o Android) que pueda quedarse en el local.

- Conectividad de las Tapo C110: ver `CONEXION-CAMARAS.md` (opciones A, B, C).
- Confirmar modelo, hardware y firmware de cada cámara en la app Tapo.
- Detección, conteo, ocupación y alertas automáticas con las cámaras físicas.
- Notificaciones push propias, probadas en un iPhone real.
