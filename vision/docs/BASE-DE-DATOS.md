# Base de datos — proyecto de Supabase propio de Smart Business Vision

## 0. Estado actual del proyecto (27 nov 2026)

| Dato | Valor |
|---|---|
| Organización | «Camaraia» (plan **Free**), cuenta independiente de Good Barber y Finanzas |
| Proyecto | `smart-business-vision` · ref `mwyerhivkvumsepxynyq` · us-east-1 · PostgreSQL 17 |
| URL | `https://mwyerhivkvumsepxynyq.supabase.co` |
| Costo | $0 (Supabase lo creó sin pedir confirmación de costo) |
| Propietario | `albertotecate8@gmail.com`, rol `owner`, correo confirmado |
| Frontend | `vision/.env.local` (ignorado por git) con URL y clave **publishable** |

### 0.1 Configuración realizada por el conector (sin entrar al panel)

| Tarea | Cómo se hizo | Verificación real |
|---|---|---|
| Esquema, RLS, datos iniciales, rol del motor | Migraciones 1–3 | 19 tablas, 0 sin RLS |
| **Registro público bloqueado** | Migración `…130000_vision_bloqueo_registro`: un trigger en `auth.users` rechaza las cuentas creadas por `/auth/v1/signup` y los accesos anónimos | `POST /auth/v1/signup` → «Database error saving new user» y 0 filas creadas |
| **`vision` expuesto en la Data API** | Migración `…130100_vision_api_esquema_expuesto` (`pgrst.db_schemas` del rol `authenticator`) | `anon` pasa de «Invalid schema» a «permission denied» (expuesto pero sin acceso); el propietario lee datos |
| Políticas sin solapamiento + índices | Migración `…130200_vision_politicas_e_indices` (INSERT/UPDATE/DELETE separados, misma condición) | Pruebas locales y reales iguales; Performance Advisor solo marca «índices sin uso» (tablas vacías) |
| Cuenta del propietario | `INSERT` en `auth.users` + `auth.identities` con hash bcrypt generado localmente (la contraseña nunca pasó por SQL, chat ni repositorio) y `vision.bootstrap_owner` | Inicio de sesión real con contraseña correcta; la incorrecta se rechaza |
| Acceso de red para pruebas | Host `mwyerhivkvumsepxynyq.supabase.co` agregado al entorno de la sesión (aprobado por el propietario) | — |

### 0.2 Pruebas reales (API de Supabase, 27 nov 2026)

`scripts/prueba-supabase-real.mjs` (27 comprobaciones, todas correctas):

- **Sin sesión:** no lee negocios, no ejecuta funciones, el registro está bloqueado y la contraseña incorrecta se rechaza.
- **Propietario:**
  - Inicia sesión y su rol es `owner`.
  - Lee los 2 negocios (Good Barber con horario confirmado; Glamour Studio pendiente), los 7 días de horario y las 2 cámaras sin probar.
  - Motor: 0 latidos. Métricas: 0 filas.
  - Crea y borra una estación.
  - No puede escribir métricas ni ejecutar `bootstrap_owner`.
- **Cuenta temporal sin membresía** (creada y **borrada** después):
  - Ve 0 negocios.
  - No puede autoasignarse propietario ni usar `add_member_by_email`.
  - Con rol `viewer` ve los 2 negocios, pero no edita negocios ni crea estaciones.
  - Al quitarle el acceso vuelve a ver 0 negocios.
- **App compilada contra el proyecto real** (Chromium emulando iPhone 14):
  - Inicio de sesión del propietario.
  - Inicio, Good Barber y Glamour Studio con datos reales e indicadores «Pendiente».
  - Ajustes y Usuarios.
  - Todas las llamadas a Supabase respondieron 200; 0 errores en la página.
- **Security Advisor:** una sola advertencia, «Leaked Password Protection Disabled» (ver §0.3).

Estado final: 1 cuenta (la del propietario), 1 miembro, 0 estaciones, 0 métricas y 0 eventos. No quedaron datos de prueba.

### 0.3 No completado (y por qué)

| Tarea | Motivo | Efecto actual |
|---|---|---|
| Apagar el interruptor «Allow new users to sign up» | Es configuración del servicio Auth: solo se cambia desde el panel o la Management API (requiere un token personal de la cuenta). El conector no tiene esa función | Ninguno en la práctica: el trigger de base de datos bloquea el registro (probado). `GET /auth/v1/settings` seguirá mostrando `disable_signup: false` |
| Site URL y Redirect URLs | Misma razón (configuración de Auth) | Supabase usa por defecto `http://localhost:3000` como Site URL. No se verificó el enlace de recuperación porque probarlo envía un correo real |
| Protección de contraseñas filtradas (HaveIBeenPwned) | Configuración de Auth; además, Supabase la ofrece en planes de pago | Sin cambio. La app exige al menos 10 caracteres |
| Correos de recuperación | El SMTP por defecto de Supabase envía solo a miembros del equipo del proyecto y con un límite bajo por hora | No probado (evita enviar correos reales) |

Para completar esas tres configuraciones sin entrar al panel haría falta un
**token personal de acceso** de la cuenta «Camaraia» (Management API). Ese
token se crea en el panel de la cuenta, así que requiere tu intervención una
sola vez.

### 0.4 Módulos administrativos (28 nov 2026)

- `20261128120000_vision_administracion.sql`: rol `staff` (Empleado) y función
  `can_operate`; tablas `positions`, `employee_hours` y `clients`; columnas
  nuevas de `employees` (puesto, teléfono, comisión, ingreso, cuenta, notas) y
  de `service_logs` (cliente, propina, forma de pago); un servicio del
  catálogo o un empleado con ventas no se pueden borrar; triggers que impiden
  mezclar referencias de otro negocio; `created_by` lo fija la base.
- `20261128130000_vision_alta_cuentas.sql`: `account_provisioning`, lista de
  altas autorizadas de un solo uso (10 min). Solo la Edge Function
  `vision-usuarios` (clave secreta del lado del servidor, tras comprobar que
  quien llama es propietario) escribe en ella. El guardián de registro
  (`guard_auth_user_insert`) debe seguir siendo SECURITY INVOKER.
- Edge Function `supabase/functions/vision-usuarios` (verify_jwt = false; la
  autorización está en el código): `create_user` y `set_password`.

## 1. Decisión

Smart Business Vision usa un **proyecto de Supabase nuevo e independiente**,
exclusivo para esta app:

- **No** usa el proyecto de Good Barber (`sisgfnykjzovnaxylxyq`) ni el de
  Finanzas (`mwskrwkkiuifedatuvca`). El frontend se niega a arrancar si se le
  configura cualquiera de esas dos URL (`src/lib/env.ts`, con prueba).
- Auth, usuarios, RLS, esquema `vision`, permisos y respaldos son
  **independientes**. Ningún cambio aquí afecta a las otras apps.
- El proyecto lo crea **el propietario**. Este repositorio no crea recursos en
  la nube.

> **Antes de crearlo — plan gratuito:** Supabase permite **2 proyectos
> gratuitos activos** sumando todas las organizaciones donde eres propietario
> o administrador, y ya existen Good Barber y Finanzas. Si al crear el
> proyecto el panel pide pausar otro proyecto o cambiar a un plan de pago,
> **no aceptes**: no pauses Good Barber ni Finanzas y no actives el plan Pro.
> Detente y decidamos juntos.
>
> Además, los proyectos gratuitos se **pausan tras ~1 semana sin actividad**.
> Mientras no exista el motor de visión, entrar a la app de vez en cuando
> mantiene el proyecto activo. Si se pausa, se reactiva desde el panel.

## 2. Migraciones (`vision/supabase/migrations/`)

| Orden | Archivo | Contenido |
|---|---|---|
| 1 | `20261127120000_vision_etapa1_base.sql` | Esquema `vision`, tablas, vistas, funciones, RLS y permisos de la app |
| 2 | `20261127120100_vision_etapa1_datos_iniciales.sql` | Establecimiento, 2 negocios, horario confirmado de Good Barber y 2 cámaras (registradas como C100; el modelo de cada una se corrige al confirmarlo en la app Tapo) |
| 3 | `20261127120200_vision_rol_motor.sql` | Rol `vision_engine` con permisos mínimos para el motor (sin login) |
| 4 | `20261127130000_vision_bloqueo_registro.sql` | Trigger que bloquea el registro público y anónimo en `auth.users` |
| 5 | `20261127130100_vision_api_esquema_expuesto.sql` | Expone `vision` en la Data API (sin dar acceso a nadie) |
| 6 | `20261127130200_vision_politicas_e_indices.sql` | Políticas INSERT/UPDATE/DELETE separadas (mismas condiciones) e índices de llaves foráneas |
| 7 | `20261127140000_vision_diagnostico_red.sql` | Diagnóstico de red del local (`network_checks`, solo owner/admin) |
| 8 | `20261127150000_vision_c110_cobertura_compartida.sql` | Modelo por defecto **Tapo C110** (sin tocar las cámaras existentes); una cámara puede observar ambos negocios del establecimiento; métricas por cámara + negocio + hora |

Todas son **idempotentes** (se pueden volver a ejecutar).

Datos iniciales (solo hechos confirmados):

- Good Barber, horario **confirmado**: lunes a viernes 2:00–8:00 p. m.,
  sábado 11:00 a. m.–8:00 p. m., domingo cerrado.
- Glamour Studio: **sin horario**, marcado como pendiente de confirmar.
- Dos cámaras **TP-Link Tapo C110** (corrección del propietario; la primera ve ambos negocios), con el análisis
  desactivado.
- Zona horaria `America/Mexico_City` (Durango, UTC−6).
- **Cero** estaciones, empleados, métricas o eventos.

## 3. Crear y configurar el proyecto (lo haces tú)

1. **Crear el proyecto** (supabase.com → New project):
   - Nombre sugerido: `smart-business-vision`.
   - Plan: **Free** (confirma que diga $0).
   - Región: la más cercana a México de las que ofrezca el panel (por ejemplo,
     una de Estados Unidos).
   - Contraseña de la base de datos: genera una larga y guárdala en tu gestor
     de contraseñas. **No me la envíes.** Solo se necesitará para el
     respaldo y, si lo autorizas, para crear el usuario del motor.
2. **Auth → Sign In / Providers → Email**:
   - Proveedor de correo y contraseña **activado**.
   - **Desactiva «Allow new users to sign up»**. Las cuentas las creas tú; no
     hay registro público.
3. **Auth → Policies / Passwords** (si el panel lo ofrece): longitud mínima
   10, igual que la app.
4. **Auth → URL Configuration**:
   - *Site URL*: la URL donde se publique la app. Mientras no exista,
     `http://localhost:3000`.
   - *Redirect URLs*: `http://localhost:3000/restablecer/` y, cuando exista,
     `https://<tu-sitio>/restablecer/`.
5. **SQL Editor → New query**: ejecuta las tres migraciones **en orden**,
   pegando cada archivo completo.
6. **Project Settings → Data API → Exposed schemas**: agrega `vision`.
   Opcional, para endurecer: como `public` queda vacío en este proyecto,
   puedes quitarlo de la lista.
7. **Primer propietario**:
   1. *Authentication → Users → Add user*: tu correo y una contraseña (marca
      «Auto confirm» si aparece).
   2. En el SQL Editor:
      ```sql
      select vision.bootstrap_owner('tu-correo@ejemplo.com', 'Propietario');
      ```
      Esta función no se puede ejecutar desde el navegador ni con la clave
      publishable.
8. **Verificación** (solo lectura, en el SQL Editor). Debe devolver
   exactamente lo indicado en cada comentario:
   ```sql
   -- 0 filas: ninguna tabla de vision sin RLS
   select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'vision' and c.relkind = 'r' and not c.relrowsecurity;

   -- false, false, false: anon no ve nada y el motor no ve auth
   select has_schema_privilege('anon', 'vision', 'usage') as anon_vision,
          has_schema_privilege('vision_engine', 'auth', 'usage') as motor_auth,
          has_table_privilege('vision_engine', 'vision.members', 'select') as motor_members;

   -- 1 fila con role = 'owner'
   select user_id, role, active from vision.members;
   ```
   Revisa también **Advisors → Security Advisor** del panel y comparte
   conmigo cualquier advertencia.

## 4. Conectar la app (variables de entorno)

Datos que necesito de ti. Son **públicos** y se pueden enviar sin riesgo:

| Dato | Dónde está en el panel | Variable |
|---|---|---|
| Project URL | Project Settings → Data API (o «Connect») | `NEXT_PUBLIC_SUPABASE_URL` |
| Clave **publishable** (`sb_publishable_…`) o «anon» | Project Settings → API Keys | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |

**No me envíes nunca:** la contraseña de la base de datos, la clave
`service_role` / `sb_secret_…`, la cadena de conexión con contraseña ni la
contraseña de tu cuenta.

En local:

```bash
cd vision
cp .env.example .env.local
# editar .env.local:
#   NEXT_PUBLIC_SUPABASE_URL=https://<ref-del-proyecto-de-vision>.supabase.co
#   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
#   NEXT_PUBLIC_SUPABASE_SCHEMA=vision
npm run dev
```

En el hosting (cuando se autorice): las mismas tres variables en la
configuración del proyecto (Cloudflare Pages → Settings → Variables), y
volver a compilar. Como las variables `NEXT_PUBLIC_*` se incrustan al
compilar, cambiar de proyecto exige un build nuevo.

Protecciones del frontend (`src/lib/env.ts`):

- Si falta una variable → pantalla «Configuración requerida».
- Si la clave es `service_role` o `sb_secret_` → se niega a usarla.
- Si la URL es la de Good Barber o Finanzas → se niega a arrancar.

## 5. Roles y RLS

| Quién | Puede |
|---|---|
| `anon` (sin sesión) | **Nada** del esquema `vision` |
| Cuenta de Auth sin fila en `vision.members` | **Nada** |
| `viewer` | Leer todo lo de su establecimiento |
| `admin` | Además: configurar negocios, horarios, cámaras, estaciones y líneas; revisar eventos |
| `owner` | Además: administrar usuarios y el nombre del establecimiento |
| `vision_engine` (motor) | Leer configuración; escribir resultados. Nada más (ver §6) |
| `service_role` | Tiene acceso total por diseño de Supabase. **No la usa nadie**: ni la app ni el motor |

Reglas comprobadas por las pruebas (`supabase/tests/10_rls_tests.sql`):

- Nadie puede asignarse un rol a sí mismo. Solo el propietario da acceso
  (`add_member_by_email`), y nunca se puede quitar al último propietario.
- Borrar una cuenta en Auth elimina su membresía en cascada sin bloquear Auth.
- La app no puede escribir métricas ni eventos del motor. Los eventos de
  seguridad solo se revisan con `review_security_event` (owner/admin).
- No se borran negocios (se desactivan). Tampoco cámaras o estaciones que
  tengan historial.
- Se validan coordenadas de zonas y líneas, horarios y zona horaria.

## 5b. Cuentas de usuario

Con el registro público bloqueado, las cuentas nuevas se crean así (lo hace el
administrador técnico; nadie más puede):

1. Generar localmente una contraseña temporal y su hash bcrypt
   (`$2a$10$…`). La contraseña no se escribe en SQL, en el chat ni en el
   repositorio.
2. Insertar la fila en `auth.users` (correo confirmado y
   `raw_app_meta_data.vision_provisioned = true`) y su fila en `auth.identities`
   (`provider = 'email'`).
3. Darle acceso desde la app (Ajustes → Usuarios → «Dar acceso») o, para el
   primer propietario, con `vision.bootstrap_owner(correo)`.
4. La persona cambia la contraseña en la app: Ajustes → Mi cuenta.

El botón «Add user» del panel de Supabase queda bloqueado por el trigger. Si
algún día se usa la API de administración, debe enviar
`app_metadata: { "vision_provisioned": true }`.

## 6. Usuario del motor de visión (Etapa 2 — no crear todavía)

El motor **no usa la `service_role`**. Se conecta a PostgreSQL con un usuario
propio que hereda de `vision_engine`:

| Permiso | Tablas |
|---|---|
| Leer | `sites`, `businesses`, `business_hours`, `cameras`, `stations`, `counting_lines` |
| Leer, insertar y actualizar (upsert) | `engine_nodes`, `camera_health`, `traffic_hourly`, `station_occupancy_hourly`, `station_live_state`, `business_live_state` |
| Solo insertar | `vision_events`, `camera_status_events` |
| Leer e insertar (sin modificar) | `security_events` |
| **Prohibido** | `members`, empleados, servicios, `auth.*`, borrar filas, cambiar la configuración, revisar eventos |

Cuando se autorice la Etapa 2, el propietario lo crearía así, en el SQL Editor:

```sql
create role vision_motor_oracle login password 'CONTRASEÑA-LARGA-GENERADA'
  in role vision_engine connection limit 4;
alter role vision_motor_oracle set statement_timeout = '15s';
```

- La contraseña se genera en tu gestor de contraseñas y **no** se escribe en
  el repositorio ni en el chat. El SQL Editor puede guardar la consulta en su
  historial: bórrala después.
- La cadena de conexión (desde el botón «Connect» del panel, modo *pooler*) se
  guarda **solo** como variable de entorno en el servidor del motor, por
  ejemplo `VISION_DB_URL`, con `sslmode=require`.
- Rotar: `alter role vision_motor_oracle password '…';` · Revocar de
  inmediato: `drop role vision_motor_oracle;`.
- **Por verificar en la Etapa 2, en el proyecto real:** que el pooler de
  Supabase acepte este usuario personalizado. Su formato suele ser
  `vision_motor_oracle.<ref>`.

## 7. Respaldo y recuperación

El plan gratuito **no incluye respaldos automáticos**. El respaldo actual del
repositorio (`.github/workflows/backup-database.yml`) es de Good Barber y
**no se toca**.

Propuesta (requiere tu autorización): un workflow **separado**, con secretos
propios (`VISION_SUPABASE_DB_URL` y `VISION_BACKUP_PASSPHRASE`). Se crearía
solo cuando lo apruebes y cuando existan esos secretos; si no, fallaría cada
día.

```yaml
# .github/workflows/backup-vision.yml  (PROPUESTA — no creado)
name: Respaldo de Smart Business Vision
on:
  schedule: [{ cron: "15 9 * * *" }]
  workflow_dispatch: {}
jobs:
  backup:
    runs-on: ubuntu-latest
    steps:
      - run: sudo apt-get update && sudo apt-get install -y postgresql-client
      - name: Respaldar solo los datos del esquema vision
        env: { DATABASE_URL: "${{ secrets.VISION_SUPABASE_DB_URL }}" }
        run: pg_dump "$DATABASE_URL" --schema=vision --data-only --no-owner --no-privileges -f vision.sql
      - name: Cifrar
        env: { PASS: "${{ secrets.VISION_BACKUP_PASSPHRASE }}" }
        run: openssl enc -aes-256-cbc -pbkdf2 -salt -in vision.sql -out vision.sql.enc -pass env:PASS && rm vision.sql
      - uses: actions/upload-artifact@v4
        with: { name: "vision-backup-${{ github.run_id }}", path: vision.sql.enc, retention-days: 90 }
```

**Restauración** (probada localmente en `supabase/tests/run.sh`):

1. Proyecto con las mismas cuentas de Auth. Ejecuta todas las migraciones
   **excepto** `…_datos_iniciales.sql` (crearía un segundo establecimiento).
2. Descifra el respaldo y ejecútalo (`psql "<conexión>" -f vision.sql`).
3. Resultado de la prueba: las mismas filas por tabla, RLS y permisos
   correctos, y `anon` sin acceso.
4. Si el proyecto se pierde por completo, las cuentas de Auth cambian de id:
   `vision.members` debe volver a enlazarse por correo.

**Reversión total:** al ser un proyecto independiente, basta con
`drop schema vision cascade; drop role vision_engine;` o con eliminar el
proyecto. Las otras apps no se ven afectadas.

## 8. Probar localmente (sin Supabase)

```bash
cd vision
bash supabase/tests/run.sh
```

Levanta un PostgreSQL temporal y simula los roles y `auth` de Supabase.
Después:

1. Aplica las migraciones dos veces, para comprobar que son idempotentes.
2. Prueba RLS con `anon`, cuenta ajena, `viewer`, `admin` y `owner`.
3. Prueba el rol del motor.
4. Prueba el borrado en cascada desde Auth.
5. Hace un ensayo de respaldo y restauración en una base nueva.

## 9. Convenciones para futuras migraciones

- Nombre `AAAAMMDDHHMMSS_descripcion.sql`, siempre idempotente, dentro de
  `vision/supabase/migrations/`.
- Toda tabla nueva lleva:
  - `enable row level security`.
  - Políticas explícitas para `authenticated` y, si aplica, para `vision_engine`.
  - Los permisos (GRANT) mínimos.
  - Un caso de prueba en `supabase/tests/10_rls_tests.sql`.
- Actualizar `src/lib/domain/types.ts` y `src/lib/data/queries.ts`.
