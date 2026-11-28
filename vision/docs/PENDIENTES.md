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

## Fase 2 (cámaras e inteligencia artificial) — no iniciada

- Conectividad de las Tapo C110: ver `CONEXION-CAMARAS.md` (opciones A, B, C).
- Confirmar modelo, hardware y firmware de cada cámara en la app Tapo.
- Detección, conteo, ocupación y alertas automáticas con las cámaras físicas.
- Notificaciones push propias, probadas en un iPhone real.
