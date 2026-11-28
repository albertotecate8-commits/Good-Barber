#!/usr/bin/env node
/**
 * Pruebas REALES contra el proyecto de Supabase de Smart Business Vision.
 *
 * Usa solo la URL y la clave publishable (las mismas del frontend). Las
 * contraseñas se leen de ARCHIVOS locales (nunca del repositorio):
 *
 *   VISION_OWNER_EMAIL=...            correo del propietario
 *   VISION_OWNER_PASSWORD_FILE=...    archivo con su contraseña
 *   VISION_TEST_EMAIL=...             (opcional) cuenta temporal SIN membresía
 *   VISION_TEST_PASSWORD_FILE=...     (opcional) archivo con su contraseña
 *
 * Uso (desde vision/, con .env.local configurado):
 *   node --env-file=.env.local scripts/prueba-supabase-real.mjs
 *
 * Crea y borra una estación de prueba; si hay cuenta temporal, le da acceso
 * de solo lectura y se lo quita al final. No deja datos de prueba.
 */
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SCHEMA = process.env.NEXT_PUBLIC_SUPABASE_SCHEMA || "vision";
if (!URL || !KEY) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
if (KEY.startsWith("sb_secret_")) throw new Error("Nunca uses una clave secreta para estas pruebas");

const read = (f) => (f ? readFileSync(f, "utf8").trim() : null);
const OWNER_EMAIL = process.env.VISION_OWNER_EMAIL;
const OWNER_PW = read(process.env.VISION_OWNER_PASSWORD_FILE);
const TEST_EMAIL = process.env.VISION_TEST_EMAIL;
const TEST_PW = read(process.env.VISION_TEST_PASSWORD_FILE);

const client = () =>
  createClient(URL, KEY, { db: { schema: SCHEMA }, auth: { persistSession: false, autoRefreshToken: false } });

let fallos = 0;
const ok = (m) => console.log(`  ✔ ${m}`);
const mal = (m) => { fallos++; console.log(`  ✘ ${m}`); };
const espera = (cond, bien, malo) => (cond ? ok(bien) : mal(malo ?? bien));
const denegado = (error) => !!error && (error.code === "42501" || /permission denied|row-level security/i.test(error.message));

console.log(`Proyecto: ${new globalThis.URL(URL).host} · esquema ${SCHEMA}`);

// ---------------------------------------------------------------- anónimo
console.log("1) Visitante sin sesión");
{
  const sb = client();
  const { error } = await sb.from("businesses").select("name");
  espera(denegado(error), "no puede leer negocios", `leyó negocios (${error?.message ?? "sin error"})`);
  const r = await sb.rpc("my_memberships");
  espera(denegado(r.error), "no puede ejecutar funciones de la app", "ejecutó my_memberships");
  const s = await sb.auth.signUp({ email: `registro-publico-${Date.now()}@example.com`, password: "Registro-Publico-123456" });
  espera(!!s.error, `el registro público está bloqueado (${s.error?.message})`, "el registro público creó una cuenta");
  const w = await sb.auth.signInWithPassword({ email: OWNER_EMAIL, password: "contraseña-incorrecta-123" });
  espera(!!w.error && /invalid login credentials/i.test(w.error.message), "contraseña incorrecta rechazada", `respuesta inesperada: ${w.error?.message}`);
}

// ---------------------------------------------------------------- propietario
console.log("2) Propietario");
const owner = client();
let siteId = null;
let gbId = null;
{
  const { data, error } = await owner.auth.signInWithPassword({ email: OWNER_EMAIL, password: OWNER_PW });
  if (error) { mal(`inicio de sesión: ${error.message}`); process.exit(1); }
  ok(`inicio de sesión real correcto (${data.user.email})`);
  const m = await owner.rpc("my_memberships");
  espera(!m.error && m.data?.[0]?.role === "owner", `rol: ${m.data?.[0]?.role} · ${m.data?.[0]?.site_name} · ${m.data?.[0]?.timezone}`, `membresía: ${m.error?.message}`);
  siteId = m.data?.[0]?.site_id;
  const b = await owner.from("businesses").select("id, slug, name, hours_confirmed").order("sort_order");
  espera(!b.error && b.data.length === 2, `negocios desde la base real: ${b.data?.map((x) => `${x.name} (${x.hours_confirmed ? "horario confirmado" : "horario pendiente"})`).join(", ")}`, `negocios: ${b.error?.message}`);
  gbId = b.data?.find((x) => x.slug === "good-barber")?.id;
  const h = await owner.from("business_hours").select("weekday").eq("business_id", gbId);
  espera(!h.error && h.data.length === 7, "horario de Good Barber: 7 días", `horario: ${h.error?.message ?? h.data?.length}`);
  const c = await owner.from("camera_overview").select("id, business_id, name, health_status");
  espera(!c.error && c.data.length === 2 && c.data.every((x) => x.health_status === null), `cámaras: ${c.data?.map((x) => x.name).join(", ")} (sin probar)`, `cámaras: ${c.error?.message}`);
  const e = await owner.from("engine_nodes").select("id");
  espera(!e.error && e.data.length === 0, "motor de visión: sin latidos (pendiente, no se inventa)", `engine_nodes: ${e.error?.message}`);
  const t = await owner.from("traffic_daily").select("*");
  espera(!t.error && t.data.length === 0, "métricas: 0 filas (sin datos inventados)", `traffic_daily: ${t.error?.message}`);
  const lm = await owner.rpc("list_members", { p_site: siteId });
  espera(!lm.error && lm.data.length >= 1, `usuarios con acceso: ${lm.data?.length}`, `list_members: ${lm.error?.message}`);

  const ins = await owner.from("stations").insert({ business_id: gbId, name: "Prueba temporal API", kind: "otro" }).select("id").single();
  espera(!ins.error, "puede crear una estación (configuración)", `crear estación: ${ins.error?.message}`);
  if (ins.data?.id) {
    const del = await owner.from("stations").delete().eq("id", ins.data.id).select("id");
    espera(!del.error && del.data.length === 1, "y borrarla (limpieza)", `borrar estación: ${del.error?.message}`);
  }
  const cam = c.data?.find((x) => x.business_id === gbId);
  const met = await owner.from("traffic_hourly").insert({ camera_id: cam?.id, business_id: gbId, hour_start: "2026-11-27T20:00:00Z", entries: 99, observed_seconds: 3600 });
  espera(denegado(met.error), "no puede escribir métricas del motor", `escribió métricas: ${met.error?.message}`);
  const boot = await owner.rpc("bootstrap_owner", { p_email: OWNER_EMAIL });
  espera(!!boot.error, "no puede ejecutar bootstrap_owner desde la API", "ejecutó bootstrap_owner");
}

// ---------------------------------------------------------------- cuenta ajena
if (TEST_EMAIL && TEST_PW) {
  console.log("3) Cuenta sin membresía");
  const ajena = client();
  const { error } = await ajena.auth.signInWithPassword({ email: TEST_EMAIL, password: TEST_PW });
  if (error) { mal(`inicio de sesión de prueba: ${error.message}`); } else {
    ok("inicio de sesión de la cuenta de prueba");
    const m = await ajena.rpc("my_memberships");
    espera(!m.error && m.data.length === 0, "no tiene membresía", `membresía: ${JSON.stringify(m.data ?? m.error)}`);
    const b = await ajena.from("businesses").select("id");
    espera(!b.error && b.data.length === 0, "ve 0 negocios", `ve ${b.data?.length} negocios`);
    const self = await ajena.from("members").insert({ site_id: siteId, user_id: (await ajena.auth.getUser()).data.user.id, role: "owner" });
    espera(denegado(self.error), "no puede autoasignarse propietario", `autoasignación: ${self.error?.message ?? "permitida"}`);
    const add = await ajena.rpc("add_member_by_email", { p_site: siteId, p_email: TEST_EMAIL, p_role: "owner" });
    espera(denegado(add.error), "no puede usar add_member_by_email", "usó add_member_by_email");

    console.log("4) La misma cuenta con rol de solo lectura");
    const give = await owner.rpc("add_member_by_email", { p_site: siteId, p_email: TEST_EMAIL, p_role: "viewer", p_display_name: "Prueba temporal" });
    espera(!give.error, "el propietario le da acceso de solo lectura", `dar acceso: ${give.error?.message}`);
    const b2 = await ajena.from("businesses").select("name");
    espera(!b2.error && b2.data.length === 2, "ahora ve los 2 negocios", `ve ${b2.data?.length}`);
    const up = await ajena.from("businesses").update({ name: "Hackeado" }).eq("id", gbId).select("id");
    espera(!up.error && up.data.length === 0, "no puede editar negocios (0 filas)", `edición: ${up.error?.message ?? up.data?.length}`);
    const st = await ajena.from("stations").insert({ business_id: gbId, name: "Viewer" });
    espera(denegado(st.error), "no puede crear estaciones", `crear estación: ${st.error?.message ?? "permitido"}`);
    const uid = (await ajena.auth.getUser()).data.user.id;
    const rm = await owner.from("members").delete().eq("site_id", siteId).eq("user_id", uid).select("user_id");
    espera(!rm.error && rm.data.length === 1, "el propietario le quita el acceso (limpieza)", `quitar acceso: ${rm.error?.message}`);
    const b3 = await ajena.from("businesses").select("id");
    espera(!b3.error && b3.data.length === 0, "sin acceso vuelve a ver 0 negocios", `ve ${b3.data?.length}`);
    await ajena.auth.signOut();
  }
}

// ---------------------------------------------------------------- módulos administrativos
console.log("5) Administración: puestos, empleados, catálogo, clientes y servicios (propietario)");
const stamp = Date.now().toString(36);
const creados = { logs: [], clients: [], types: [], employees: [], positions: [] };
{
  const gsId = (await owner.from("businesses").select("id, slug")).data?.find((x) => x.slug === "glamour-studio")?.id;
  const pos = await owner.from("positions").insert({ site_id: siteId, name: `Prueba ${stamp}` }).select("id").single();
  espera(!pos.error, "crea un puesto", `puesto: ${pos.error?.message}`);
  if (pos.data) creados.positions.push(pos.data.id);
  const emp = await owner.from("employees").insert({ site_id: siteId, business_id: gbId, display_name: `Empleado prueba ${stamp}`, position_id: pos.data?.id, commission_percent: 40 }).select("id, commission_percent").single();
  espera(!emp.error && Number(emp.data.commission_percent) === 40, "crea un empleado con comisión 40 %", `empleado: ${emp.error?.message}`);
  if (emp.data) creados.employees.push(emp.data.id);
  const hrs = await owner.from("employee_hours").upsert([{ employee_id: emp.data?.id, weekday: 6, is_off: false, starts_at: "11:00", ends_at: "20:00" }, { employee_id: emp.data?.id, weekday: 0, is_off: true, starts_at: null, ends_at: null }], { onConflict: "employee_id,weekday" }).select("weekday");
  espera(!hrs.error && hrs.data.length === 2, "guarda su horario semanal", `horario: ${hrs.error?.message}`);
  const bad = await owner.from("employee_hours").upsert({ employee_id: emp.data?.id, weekday: 2, starts_at: "20:00", ends_at: "11:00" }).select("weekday");
  espera(!!bad.error, "rechaza un horario invertido", "aceptó un horario invertido");
  const tipo = await owner.from("service_types").insert({ business_id: gbId, name: `Corte prueba ${stamp}`, default_price_cents: 15000, default_duration_minutes: 30 }).select("id").single();
  espera(!tipo.error, "crea un servicio en el catálogo de Good Barber", `catálogo: ${tipo.error?.message}`);
  if (tipo.data) creados.types.push(tipo.data.id);
  const tel = `618${String(Date.now()).slice(-7)}`;
  const cli = await owner.from("clients").insert({ site_id: siteId, full_name: `Cliente prueba ${stamp}`, phone: tel }).select("id").single();
  espera(!cli.error, "registra un cliente", `cliente: ${cli.error?.message}`);
  if (cli.data) creados.clients.push(cli.data.id);
  const dup = await owner.from("clients").insert({ site_id: siteId, full_name: "Duplicado", phone: tel.replace(/(\d{3})(\d{3})/, "$1 $2 ") });
  espera(dup.error?.code === "23505", "rechaza el mismo teléfono con otro formato", `duplicado: ${dup.error?.message ?? "aceptado"}`);
  const start = new Date(Date.now() - 45 * 60_000);
  const log = await owner.from("service_logs").insert({ business_id: gbId, employee_id: emp.data?.id, service_type_id: tipo.data?.id, client_id: cli.data?.id, started_at: start.toISOString(), ended_at: new Date(start.getTime() + 30 * 60_000).toISOString(), price_cents: 15000, tip_cents: 2000, payment_method: "efectivo" }).select("id, duration_seconds, created_by").single();
  espera(!log.error && log.data.duration_seconds === 1800, "registra un servicio (duración calculada 30 min)", `servicio: ${log.error?.message}`);
  if (log.data) creados.logs.push(log.data.id);
  if (gsId) {
    const cruz = await owner.from("service_logs").insert({ business_id: gsId, service_type_id: tipo.data?.id, started_at: new Date().toISOString(), price_cents: 1 });
    espera(cruz.error?.code === "23514", "rechaza un servicio de Good Barber registrado en Glamour Studio", `cruce: ${cruz.error?.message ?? "aceptado"}`);
  }
  const delTipo = await owner.from("service_types").delete().eq("id", tipo.data?.id);
  espera(delTipo.error?.code === "23503", "no borra un servicio del catálogo con ventas (historial protegido)", `borrado: ${delTipo.error?.message ?? "permitido"}`);
  const hist = await owner.from("service_logs").select("id, price_cents, tip_cents").eq("client_id", cli.data?.id);
  espera(!hist.error && hist.data.length === 1 && hist.data[0].price_cents === 15000, "el historial del cliente muestra su servicio", `historial: ${hist.error?.message}`);

  // ------------------------------------------------ cuenta de empleado creada desde la app (Edge Function)
  console.log("6) Rol Empleado con cuenta creada por el propietario (Edge Function vision-usuarios)");
  const STAFF_EMAIL = process.env.VISION_STAFF_EMAIL || "prueba-empleado-sbv@example.com";
  const staffPw = `Prueba-${crypto.randomUUID()}`;
  let staffId = null;
  const mk = await owner.functions.invoke("vision-usuarios", { body: { action: "create_user", site_id: siteId, email: STAFF_EMAIL, password: staffPw, role: "staff", display_name: "Empleado de prueba" } });
  if (!mk.error) {
    staffId = mk.data.user_id;
    ok("el propietario crea la cuenta de empleado desde la app");
  } else if (mk.error.context?.status === 409) {
    const add = await owner.rpc("add_member_by_email", { p_site: siteId, p_email: STAFF_EMAIL, p_role: "staff", p_display_name: "Empleado de prueba" });
    staffId = add.data;
    const pw = await owner.functions.invoke("vision-usuarios", { body: { action: "set_password", site_id: siteId, user_id: staffId, password: staffPw } });
    espera(!add.error && !pw.error, "la cuenta de prueba ya existía: se reactiva y se le pone contraseña temporal desde la app", `reactivar: ${add.error?.message ?? pw.error?.message}`);
  } else {
    mal(`crear cuenta: ${mk.error.context?.status} ${await mk.error.context?.text?.()}`);
  }
  if (staffId) {
    const staff = client();
    const si = await staff.auth.signInWithPassword({ email: STAFF_EMAIL, password: staffPw });
    espera(!si.error, "el empleado inicia sesión con la contraseña temporal", `inicio: ${si.error?.message}`);
    const mine = await staff.rpc("my_memberships");
    espera(mine.data?.[0]?.role === "staff", "su rol es «Empleado»", `rol: ${mine.data?.[0]?.role}`);
    const slog = await staff.from("service_logs").insert({ business_id: gbId, service_type_id: tipo.data?.id, started_at: new Date().toISOString(), price_cents: 15000, created_by: (await owner.auth.getUser()).data.user.id }).select("id, created_by").single();
    espera(!slog.error && slog.data.created_by === staffId, "registra un servicio y queda a su nombre (no puede atribuirlo a otro)", `servicio: ${slog.error?.message ?? slog.data?.created_by}`);
    if (slog.data) creados.logs.push(slog.data.id);
    const corrige = await staff.from("service_logs").update({ tip_cents: 500 }).eq("id", slog.data?.id).select("id");
    espera(!corrige.error && corrige.data.length === 1, "corrige su propio servicio", `corregir: ${corrige.error?.message}`);
    const ajeno = await staff.from("service_logs").update({ price_cents: 0 }).eq("id", log.data?.id).select("id");
    espera(!ajeno.error && ajeno.data.length === 0, "no puede modificar un servicio capturado por otra persona", `ajeno: ${ajeno.data?.length}`);
    const precio = await staff.from("service_types").update({ default_price_cents: 1 }).eq("id", tipo.data?.id).select("id");
    espera(!precio.error && precio.data.length === 0, "no puede cambiar precios del catálogo", `precio: ${precio.data?.length}`);
    const nuevoEmp = await staff.from("employees").insert({ site_id: siteId, display_name: "No autorizado" });
    espera(denegado(nuevoEmp.error), "no puede dar de alta empleados", `empleado: ${nuevoEmp.error?.message ?? "permitido"}`);
    const borraCli = await staff.from("clients").delete().eq("id", cli.data?.id).select("id");
    espera(!borraCli.error && borraCli.data.length === 0, "no puede borrar clientes", `borrar: ${borraCli.data?.length}`);
    const mem = await staff.rpc("list_members", { p_site: siteId });
    const cambia = await staff.from("members").update({ role: "owner" }).eq("site_id", siteId).eq("user_id", staffId).select("user_id");
    espera(!cambia.error && cambia.data.length === 0, "no puede subirse de rol", `rol: ${cambia.error?.message ?? cambia.data?.length}`);
    const fnStaff = await staff.functions.invoke("vision-usuarios", { body: { action: "create_user", site_id: siteId, email: "otro@example.com", password: "1234567890ab", role: "owner" } });
    espera(fnStaff.error?.context?.status === 403, "no puede crear cuentas con la función del propietario", `función: ${fnStaff.error?.context?.status ?? "permitido"}`);
    void mem;
    await staff.auth.signOut();
    const quita = await owner.from("members").update({ active: false }).eq("site_id", siteId).eq("user_id", staffId).select("user_id");
    espera(!quita.error && quita.data.length === 1, "limpieza: el propietario desactiva la cuenta de prueba", `desactivar: ${quita.error?.message}`);
  }

  // ------------------------------------------------ limpieza (sin dejar datos de prueba)
  for (const id of creados.logs) await owner.from("service_logs").delete().eq("id", id);
  for (const id of creados.clients) await owner.from("clients").delete().eq("id", id);
  for (const id of creados.types) await owner.from("service_types").delete().eq("id", id);
  for (const id of creados.employees) await owner.from("employees").delete().eq("id", id);
  for (const id of creados.positions) await owner.from("positions").delete().eq("id", id);
  const resto = await Promise.all([
    owner.from("service_logs").select("id").in("id", creados.logs.length ? creados.logs : ["00000000-0000-0000-0000-000000000000"]),
    owner.from("clients").select("id").ilike("full_name", `%${stamp}%`),
    owner.from("employees").select("id").ilike("display_name", `%${stamp}%`),
  ]);
  espera(resto.every((r) => !r.error && r.data.length === 0), "limpieza: no quedan servicios, clientes ni empleados de prueba", "quedaron datos de prueba");
}

await owner.auth.signOut();
console.log(fallos === 0 ? "\nRESULTADO: todas las pruebas reales pasaron." : `\nRESULTADO: ${fallos} prueba(s) fallaron.`);
process.exit(fallos === 0 ? 0 : 1);
