# Fase 1 — estado por entregable (27 nov 2026)

> **Corrección de inventario:** dos **Tapo C110** (no C100). La primera ve los
> espacios de ambos negocios. Ficha técnica y riesgos: `CONEXION-CAMARAS.md`.

**URL de la app:** https://smart-business-vision.netlify.app (Netlify, plan
gratuito, sitio estático; decisión del propietario ante el bloqueo de
credenciales de Cloudflare).

## Criterios de aceptación

| # | Criterio | Estado | Evidencia |
|---|---|---|---|
| 1 | App publicada y accesible desde iPhone | **Publicada**; falta verificar en un iPhone real | Rutas 200; cabeceras CSP/HSTS; manifest `application/manifest+json`; E2E en Chromium con emulación de iPhone 14 |
| 2 | Conexión real de Supabase | ✔ | Todas las llamadas del sitio publicado a `mwyerhivkvumsepxynyq` responden 200 |
| 3 | Acceso de propietario | ✔ | Inicio y cierre de sesión, sesión persistente, protección de 4 rutas privadas y contraseña incorrecta rechazada (sitio publicado) |
| 4 | Lectura real de las dos cámaras | **Bloqueado** | Ver «Bloqueos» |
| 5 | Detección de personas | ✔ **con video público**; pendiente con las cámaras | YOLOX-Nano: 17 ms/cuadro (x86, 2 hilos); revisión visual de detecciones |
| 6 | Conteo de entradas y salidas | ✔ lógica + integración; pendiente con las cámaras | 10 pruebas de lógica (anti-duplicados, temblor sobre la línea, cruces fuera del segmento); integración: 10 entradas y 10 salidas escritas por el rol limitado |
| 7 | Ocupación por zonas | ✔ lógica + integración; pendiente con las cámaras | Permanencia, tolerancia de salida, sesiones; editor de zonas probado en el sitio publicado contra la base real |
| 8 | Estadísticas reales en el dashboard | Pendiente | El dashboard ya lee las tablas reales; están vacías porque no hay cámaras conectadas (no se inventa nada) |
| 9 | Eventos de seguridad | Implementado; pendiente de prueba con las cámaras | Desconexión/reconexión y presencia fuera de horario confirmado (alerta o «sin confirmar» según la confianza), con deduplicación de 15 min |
| 10 | Estabilidad y documentación | Parcial | Reconexión con espera progresiva; las pruebas de horas continuas requieren las cámaras |

## Entregables de código

- `vision/engine/`: motor (detección, ByteTrack, líneas, zonas, vigilancia,
  métricas por hora como incrementos, latido). Usa el rol `vision_engine`.
- `vision/src/components/settings/GeometryEditor.tsx` y `CountingLines.tsx`:
  editor de zonas (Ajustes → Estaciones → «Zona») y de líneas (Ajustes →
  Cámaras → «Líneas de entrada y salida»). Usa las mismas coordenadas
  normalizadas que el motor.
- `vision/netlify.toml`: compilación estática + revisión de secretos antes de
  publicar.

## Bloqueos (no se fingen como resueltos)

1. **Cámaras → servidor de procesamiento.** Las Tapo C110 solo aceptan
   conexiones RTSP entrantes y no hay ningún equipo en el local. La única vía
   con $0 es abrir el puerto 554 del módem de Izzi **solo** hacia la IP del
   servidor gratuito. Para eso falta:
   - Saber si la línea de Izzi tiene IP pública o CGNAT. Se comprueba en el
     local; capturas de `AUDITORIA-SEGURIDAD-INTEGRACION.md` §5.4. Con CGNAT
     y sin IP pública gratuita, **la conexión remota es imposible** bajo las
     condiciones actuales.
   - Si el módem permite restringir por IP de origen. Si no, no se recomienda
     abrir el puerto.
   - La «Cuenta de cámara» en la app Tapo (usuario y contraseña RTSP) y una
     prueba con VLC en la red local, primero con una sola cámara.
   - La cuenta gratuita de Oracle Cloud. El registro exige que el
     propietario verifique su identidad con tarjeta; no existe un conector
     que pueda hacerlo.
   - Advertencia: RTSP viaja **sin cifrar** aunque tenga contraseña.
2. **Recuperación de contraseña desde el sitio publicado.** Los logs de Auth
   muestran que Supabase sustituye el destino por la Site URL por defecto
   (`http://localhost:3000`). Corregirlo exige cambiar la configuración de
   Auth (Site URL y Redirect URLs), que solo se hace desde el panel o con un
   token de la Management API que funcione. Mientras tanto, el administrador
   técnico puede restablecer contraseñas.

## Conclusión de conectividad (28 nov 2026)

Restricciones vigentes del propietario:
1. Sin equipos adicionales en el local y sin comprar nada.
2. Sin servicios de pago.
3. **No exponer los puertos 554 (RTSP) ni 2020 (ONVIF) a internet.**

Infraestructura gratuita disponible: Netlify (sitio estático), Supabase (base,
Auth, Edge Functions), GitHub y, si se crea, una VM de Oracle Always Free.

| Vía | Requisito | ¿Cumple las restricciones? |
|---|---|---|
| Túnel cifrado de salida desde el local (WireGuard, Tailscale, cloudflared) | Un equipo en el local que lo ejecute (la C110 y el módem Izzi no pueden) | **No** (restricción 1) |
| Reenvío del puerto RTSP en el módem hacia Oracle, aunque se filtre por IP de origen | IP pública sin CGNAT + abrir 554 en la WAN; el video viaja sin cifrar | **No** (restricción 3) |
| IPv6 directo | La C110 no usa IPv6 | **No es técnicamente posible** |
| Nube de Tapo | No existe API de video para terceros | **No es técnicamente posible** |
| Netlify o Supabase Edge Functions leyendo la cámara | Necesitarían conectarse a la cámara, igual que Oracle (entrada al módem) y además no admiten procesos continuos | **No** |

**Bloqueo exacto:** con las tres restricciones juntas **no existe ninguna vía**
para que un servidor gratuito reciba el video de las C110. El motor (ya
construido y probado) solo puede leer cámaras que alcance por red; desde
fuera del local, eso exige un equipo local o abrir un puerto. El resultado
del diagnóstico de CGNAT ya no cambia esta conclusión; solo importaría si el
propietario decidiera aceptar un reenvío restringido por IP de origen.

**Lo que sí funciona hoy:** la app publicada, la base y la seguridad, el
motor probado y las alertas nativas de Tapo (respaldo de vigilancia).

**Decisiones que solo el propietario puede tomar para desbloquear:**
- **A.** Aceptar un reenvío del 554 **restringido a la IP de Oracle**, con video
  sin cifrar en el trayecto. Requiere IP pública sin CGNAT; ver
  `CONEXION-CAMARAS.md`.
- **B.** Usar en el local un equipo que **ya tenga** (sin comprar), encendido
  durante el horario, para correr el motor o un túnel cifrado.
- **C.** Mantener la Fase 1 sin conteo automático: app administrativa y
  alertas de Tapo.
