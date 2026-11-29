"use client";

/**
 * Acceso a datos. Todas las consultas pasan por aquí: si cambia el esquema,
 * este es el único archivo que hay que ajustar (junto con domain/types.ts).
 * Las reglas de acceso las impone RLS en el servidor; este código solo
 * pide lo que el usuario ya tiene permitido ver.
 */
import { getSupabase } from "../supabase/client";
import { AppError, unwrap } from "../domain/errors";
import type {
  Business,
  Client,
  Employee,
  EmployeeHoursRow,
  Position,
  ServiceLog,
  ServiceType,
  BusinessHoursRow,
  BusinessLiveState,
  CameraOverview,
  EngineNode,
  Member,
  Membership,
  Role,
  SecurityEvent,
  SecurityStatus,
  Station,
  StationLiveState,
  StationOccupancyDaily,
  TrafficDaily,
  TrafficHourlyLocal,
} from "../domain/types";

const sb = () => getSupabase();

// ------------------------------------------------------------------ sitio y miembros

export async function fetchMyMemberships(): Promise<Membership[]> {
  return unwrap(await sb().rpc("my_memberships")) ?? [];
}

export async function fetchMembers(siteId: string): Promise<Member[]> {
  return unwrap(await sb().rpc("list_members", { p_site: siteId })) ?? [];
}

export async function addMemberByEmail(siteId: string, email: string, role: Role, displayName: string | null) {
  unwrap(
    await sb().rpc("add_member_by_email", {
      p_site: siteId,
      p_email: email,
      p_role: role,
      p_display_name: displayName,
    }),
  );
}

export async function updateMember(siteId: string, userId: string, patch: { role?: Role; active?: boolean; display_name?: string | null }) {
  unwrap(await sb().from("members").update(patch).eq("site_id", siteId).eq("user_id", userId).select("user_id").single());
}

export async function updateSite(siteId: string, patch: { name?: string; timezone?: string }) {
  unwrap(await sb().from("sites").update(patch).eq("id", siteId).select("id").single());
}

// ------------------------------------------------------------------ negocios

const BUSINESS_COLS = "id, site_id, slug, name, accent_color, hours_confirmed, default_dwell_seconds, sort_order, active";

export async function fetchBusinesses(siteId: string): Promise<Business[]> {
  return unwrap(
    await sb().from("businesses").select(BUSINESS_COLS).eq("site_id", siteId).order("sort_order").order("name"),
  ) as Business[];
}

export async function createBusiness(input: Omit<Business, "id" | "hours_confirmed">) {
  unwrap(await sb().from("businesses").insert({ ...input, hours_confirmed: false }).select("id").single());
}

export async function updateBusiness(id: string, patch: Partial<Omit<Business, "id" | "site_id">>) {
  unwrap(await sb().from("businesses").update(patch).eq("id", id).select("id").single());
}

// ------------------------------------------------------------------ horarios

export async function fetchHours(businessIds: string[]): Promise<BusinessHoursRow[]> {
  if (businessIds.length === 0) return [];
  return unwrap(
    await sb().from("business_hours").select("business_id, weekday, is_closed, opens_at, closes_at").in("business_id", businessIds),
  ) as BusinessHoursRow[];
}

/** Reemplaza la semana completa de un negocio (los días "sin registrar" se eliminan). */
export async function saveWeek(businessId: string, rows: Omit<BusinessHoursRow, "business_id">[], unsetWeekdays: number[], confirmed: boolean) {
  if (rows.length > 0) {
    unwrap(
      await sb()
        .from("business_hours")
        .upsert(rows.map((r) => ({ ...r, business_id: businessId })), { onConflict: "business_id,weekday" })
        .select("weekday"),
    );
  }
  if (unsetWeekdays.length > 0) {
    unwrap(await sb().from("business_hours").delete().eq("business_id", businessId).in("weekday", unsetWeekdays).select("weekday"));
  }
  await updateBusiness(businessId, { hours_confirmed: confirmed });
}

// ------------------------------------------------------------------ cámaras

export async function fetchCameras(businessIds: string[]): Promise<CameraOverview[]> {
  if (businessIds.length === 0) return [];
  return unwrap(
    await sb().from("camera_overview").select("*").in("business_id", businessIds).order("sort_order").order("name"),
  ) as CameraOverview[];
}

export type CameraInput = {
  business_id: string;
  name: string;
  model: string;
  location_note: string | null;
  stream_profile: "stream1" | "stream2";
  analysis_enabled: boolean;
  active: boolean;
};

export async function createCamera(input: CameraInput) {
  unwrap(await sb().from("cameras").insert(input).select("id").single());
}

export async function updateCamera(id: string, input: Partial<CameraInput>) {
  unwrap(await sb().from("cameras").update(input).eq("id", id).select("id").single());
}

export async function deleteCamera(id: string) {
  unwrap(await sb().from("cameras").delete().eq("id", id).select("id").single());
}

// ------------------------------------------------------------------ estaciones

const STATION_COLS = "id, business_id, camera_id, name, kind, zone, dwell_threshold_seconds, release_grace_seconds, sort_order, active";

export async function fetchStations(businessIds: string[]): Promise<Station[]> {
  if (businessIds.length === 0) return [];
  return unwrap(
    await sb().from("stations").select(STATION_COLS).in("business_id", businessIds).order("sort_order").order("name"),
  ) as Station[];
}

export type StationInput = Omit<Station, "id" | "zone" | "sort_order">;

export async function createStation(input: StationInput & { sort_order: number }) {
  unwrap(await sb().from("stations").insert(input).select("id").single());
}

export async function updateStation(id: string, input: Partial<StationInput>) {
  unwrap(await sb().from("stations").update(input).eq("id", id).select("id").single());
}

export async function deleteStation(id: string) {
  unwrap(await sb().from("stations").delete().eq("id", id).select("id").single());
}

// ------------------------------------------------------------------ métricas

export type DashboardData = {
  engineNodes: EngineNode[];
  trafficToday: TrafficDaily[];
  trafficHourlyRecent: TrafficHourlyLocal[];
  occupancyToday: StationOccupancyDaily[];
  stationLive: StationLiveState[];
  businessLive: BusinessLiveState[];
  openSecurityByBusiness: Record<string, number>;
};

export async function fetchDashboard(siteId: string, businessIds: string[], todayISO: string, sinceISO: string): Promise<DashboardData> {
  if (businessIds.length === 0) {
    return { engineNodes: [], trafficToday: [], trafficHourlyRecent: [], occupancyToday: [], stationLive: [], businessLive: [], openSecurityByBusiness: {} };
  }
  const c = sb();
  const [engine, today, hourly, occ, sLive, bLive, security] = await Promise.all([
    c.from("engine_nodes").select("id, site_id, version, started_at, last_heartbeat_at").eq("site_id", siteId),
    c.from("traffic_daily").select("*").in("business_id", businessIds).eq("local_date", todayISO),
    c.from("traffic_hourly_local").select("*").in("business_id", businessIds).gte("local_date", sinceISO).lte("local_date", todayISO),
    c.from("station_occupancy_daily").select("*").in("business_id", businessIds).eq("local_date", todayISO),
    c.from("station_live_state").select("station_id, state, since, updated_at"),
    c.from("business_live_state").select("business_id, people_inside_estimate, updated_at").in("business_id", businessIds),
    c.from("security_events").select("business_id").in("business_id", businessIds).eq("status", "open").limit(1000),
  ]);
  const openRows = (unwrap(security) ?? []) as { business_id: string }[];
  const openSecurityByBusiness: Record<string, number> = {};
  for (const id of businessIds) openSecurityByBusiness[id] = 0;
  for (const r of openRows) openSecurityByBusiness[r.business_id] = (openSecurityByBusiness[r.business_id] ?? 0) + 1;
  return {
    engineNodes: (unwrap(engine) ?? []) as EngineNode[],
    trafficToday: (unwrap(today) ?? []) as TrafficDaily[],
    trafficHourlyRecent: (unwrap(hourly) ?? []) as TrafficHourlyLocal[],
    occupancyToday: (unwrap(occ) ?? []) as StationOccupancyDaily[],
    stationLive: (unwrap(sLive) ?? []) as StationLiveState[],
    businessLive: (unwrap(bLive) ?? []) as BusinessLiveState[],
    openSecurityByBusiness,
  };
}

// ------------------------------------------------------------------ seguridad

const SECURITY_COLS =
  "id, business_id, camera_id, category, kind, severity, source, occurred_at, status, reviewed_by, reviewed_at, review_note";

export async function fetchSecurityEvents(
  businessIds: string[],
  opts: { onlyOpen: boolean; limit?: number },
): Promise<SecurityEvent[]> {
  if (businessIds.length === 0) return [];
  let q = sb().from("security_events").select(SECURITY_COLS).in("business_id", businessIds);
  if (opts.onlyOpen) q = q.eq("status", "open");
  return unwrap(await q.order("occurred_at", { ascending: false }).limit(opts.limit ?? 50)) as SecurityEvent[];
}

export async function reviewSecurityEvent(id: number, status: SecurityStatus, note: string | null) {
  unwrap(await sb().rpc("review_security_event", { p_event: id, p_status: status, p_note: note }));
}

// ------------------------------------------------------------------ geometría (zonas y líneas)

export async function updateStationZone(id: string, zone: [number, number][] | null) {
  unwrap(await sb().from("stations").update({ zone }).eq("id", id).select("id").single());
}

export type CountingLineRow = {
  id: string;
  camera_id: string;
  business_id: string | null;
  name: string;
  point_a: [number, number];
  point_b: [number, number];
  entry_side: "left" | "right";
  active: boolean;
};

export async function fetchCountingLines(cameraIds: string[]): Promise<CountingLineRow[]> {
  if (cameraIds.length === 0) return [];
  return unwrap(
    await sb().from("counting_lines").select("id, camera_id, business_id, name, point_a, point_b, entry_side, active").in("camera_id", cameraIds).order("name"),
  ) as CountingLineRow[];
}

export async function createCountingLine(input: Omit<CountingLineRow, "id" | "active">) {
  unwrap(await sb().from("counting_lines").insert({ ...input, active: true }).select("id").single());
}

export async function deleteCountingLine(id: string) {
  unwrap(await sb().from("counting_lines").delete().eq("id", id).select("id").single());
}

// ------------------------------------------------------------------ diagnóstico de red (Fase 1)

export type NetworkCheckInput = {
  site_id: string;
  public_ipv4: string | null;
  public_ip_any: string | null;
  isp_org: string | null;
  isp_asn: string | null;
  wan_ip_modem: string | null;
  modem_model: string | null;
  source_ip_filter: "si" | "no" | "no_se";
  verdict: string;
  notes: string | null;
};

export async function insertNetworkCheck(input: NetworkCheckInput) {
  unwrap(await sb().from("network_checks").insert(input).select("id").single());
}

export async function fetchNetworkChecks(siteId: string) {
  return unwrap(
    await sb().from("network_checks").select("id, created_at, public_ipv4, wan_ip_modem, isp_org, modem_model, source_ip_filter, verdict").eq("site_id", siteId).order("created_at", { ascending: false }).limit(10),
  ) as { id: number; created_at: string; public_ipv4: string | null; wan_ip_modem: string | null; isp_org: string | null; modem_model: string | null; source_ip_filter: string; verdict: string }[];
}

// ------------------------------------------------------------------ administración: puestos


export async function fetchPositions(siteId: string): Promise<Position[]> {
  return unwrap(await sb().from("positions").select("id, site_id, name, sort_order, active").eq("site_id", siteId).order("sort_order").order("name")) as Position[];
}

export async function createPosition(siteId: string, name: string, sortOrder: number) {
  unwrap(await sb().from("positions").insert({ site_id: siteId, name, sort_order: sortOrder }).select("id").single());
}

export async function updatePosition(id: string, patch: Partial<Pick<Position, "name" | "active">>) {
  unwrap(await sb().from("positions").update(patch).eq("id", id).select("id").single());
}

export async function deletePosition(id: string) {
  unwrap(await sb().from("positions").delete().eq("id", id).select("id").single());
}

// ------------------------------------------------------------------ administración: empleados

const EMPLOYEE_COLS = "id, site_id, business_id, display_name, position_id, phone, commission_percent, hired_on, user_id, notes, sort_order, active";

export async function fetchEmployees(siteId: string): Promise<Employee[]> {
  const rows = unwrap(await sb().from("employees").select(EMPLOYEE_COLS).eq("site_id", siteId).order("sort_order").order("display_name")) as Employee[];
  // numeric llega como texto desde PostgREST.
  return rows.map((e) => ({ ...e, commission_percent: e.commission_percent === null ? null : Number(e.commission_percent) }));
}

export type EmployeeInput = Omit<Employee, "id" | "site_id" | "sort_order">;

export async function createEmployee(siteId: string, input: EmployeeInput, sortOrder: number): Promise<string> {
  const row = unwrap(await sb().from("employees").insert({ ...input, site_id: siteId, sort_order: sortOrder }).select("id").single()) as { id: string };
  return row.id;
}

export async function updateEmployee(id: string, input: Partial<EmployeeInput>) {
  unwrap(await sb().from("employees").update(input).eq("id", id).select("id").single());
}

export async function deleteEmployee(id: string) {
  unwrap(await sb().from("employees").delete().eq("id", id).select("id").single());
}

export async function fetchEmployeeHours(employeeIds: string[]): Promise<EmployeeHoursRow[]> {
  if (employeeIds.length === 0) return [];
  return unwrap(await sb().from("employee_hours").select("employee_id, weekday, is_off, starts_at, ends_at").in("employee_id", employeeIds)) as EmployeeHoursRow[];
}

/** Reemplaza la semana de un empleado (los días sin definir se eliminan). */
export async function saveEmployeeWeek(employeeId: string, rows: Omit<EmployeeHoursRow, "employee_id">[], unsetWeekdays: number[]) {
  if (rows.length > 0) {
    unwrap(
      await sb()
        .from("employee_hours")
        .upsert(rows.map((r) => ({ ...r, employee_id: employeeId })), { onConflict: "employee_id,weekday" })
        .select("weekday"),
    );
  }
  if (unsetWeekdays.length > 0) {
    unwrap(await sb().from("employee_hours").delete().eq("employee_id", employeeId).in("weekday", unsetWeekdays).select("weekday"));
  }
}

// ------------------------------------------------------------------ catálogo de servicios

const SERVICE_TYPE_COLS = "id, business_id, name, default_duration_minutes, default_price_cents, active";

export async function fetchServiceTypes(businessIds: string[]): Promise<ServiceType[]> {
  if (businessIds.length === 0) return [];
  return unwrap(await sb().from("service_types").select(SERVICE_TYPE_COLS).in("business_id", businessIds).order("name")) as ServiceType[];
}

export type ServiceTypeInput = Omit<ServiceType, "id">;

export async function createServiceType(input: ServiceTypeInput) {
  unwrap(await sb().from("service_types").insert(input).select("id").single());
}

export async function updateServiceType(id: string, input: Partial<ServiceTypeInput>) {
  unwrap(await sb().from("service_types").update(input).eq("id", id).select("id").single());
}

export async function deleteServiceType(id: string) {
  unwrap(await sb().from("service_types").delete().eq("id", id).select("id").single());
}

// ------------------------------------------------------------------ clientes

const CLIENT_COLS = "id, site_id, full_name, phone, email, notes, active, created_at";

/** Búsqueda por nombre, teléfono o correo. Sin texto: los más recientes. */
export async function searchClients(siteId: string, text: string, limit = 50): Promise<Client[]> {
  let q = sb().from("clients").select(CLIENT_COLS).eq("site_id", siteId);
  const t = text.trim().replace(/[%,()*\\]/g, " ").trim();
  if (t) {
    const digits = t.replace(/\D/g, "");
    const ors = [`full_name.ilike.*${t}*`, `email.ilike.*${t}*`];
    if (digits.length >= 3) ors.push(`phone.ilike.*${digits.split("").join("*")}*`);
    q = q.or(ors.join(","));
    return unwrap(await q.order("full_name").limit(limit)) as Client[];
  }
  return unwrap(await q.order("created_at", { ascending: false }).limit(limit)) as Client[];
}

export async function fetchClient(id: string): Promise<Client | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return unwrap(await sb().from("clients").select(CLIENT_COLS).eq("id", id).maybeSingle()) as Client | null;
}

export async function fetchClientsByIds(ids: string[]): Promise<Client[]> {
  const unique = [...new Set(ids)].filter(Boolean);
  if (unique.length === 0) return [];
  const out: Client[] = [];
  for (let i = 0; i < unique.length; i += 150) {
    out.push(...(unwrap(await sb().from("clients").select(CLIENT_COLS).in("id", unique.slice(i, i + 150))) as Client[]));
  }
  return out;
}

export async function countClients(siteId: string): Promise<number> {
  const res = await sb().from("clients").select("id", { count: "exact", head: true }).eq("site_id", siteId);
  if (res.error) unwrap(res);
  return res.count ?? 0;
}

export async function countNewClients(siteId: string, startISO: string, endISO: string): Promise<number> {
  const res = await sb().from("clients").select("id", { count: "exact", head: true }).eq("site_id", siteId).gte("created_at", startISO).lt("created_at", endISO);
  if (res.error) unwrap(res);
  return res.count ?? 0;
}

export type ClientInput = Omit<Client, "id" | "site_id" | "created_at">;

export async function createClientRecord(siteId: string, input: ClientInput): Promise<Client> {
  return unwrap(await sb().from("clients").insert({ ...input, site_id: siteId }).select(CLIENT_COLS).single()) as Client;
}

export async function updateClientRecord(id: string, input: Partial<ClientInput>) {
  unwrap(await sb().from("clients").update(input).eq("id", id).select("id").single());
}

export async function deleteClientRecord(id: string) {
  unwrap(await sb().from("clients").delete().eq("id", id).select("id").single());
}

// ------------------------------------------------------------------ servicios realizados

const LOG_COLS =
  "id, business_id, employee_id, station_id, service_type_id, client_id, started_at, ended_at, duration_seconds, price_cents, tip_cents, payment_method, notes, created_by, created_at";

const PAGE = 1000;

/**
 * Servicios entre dos instantes, paginando (PostgREST devuelve como máximo
 * 1000 filas por consulta): los reportes nunca se truncan en silencio.
 */
export async function fetchServiceLogs(filter: {
  businessIds: string[];
  startISO?: string;
  endISO?: string;
  employeeId?: string;
  clientId?: string;
  limit?: number;
}): Promise<ServiceLog[]> {
  if (filter.businessIds.length === 0) return [];
  const out: ServiceLog[] = [];
  for (let offset = 0; ; offset += PAGE) {
    let q = sb().from("service_logs").select(LOG_COLS).in("business_id", filter.businessIds);
    if (filter.startISO) q = q.gte("started_at", filter.startISO);
    if (filter.endISO) q = q.lt("started_at", filter.endISO);
    if (filter.employeeId) q = q.eq("employee_id", filter.employeeId);
    if (filter.clientId) q = q.eq("client_id", filter.clientId);
    const size = filter.limit ? Math.min(PAGE, filter.limit - offset) : PAGE;
    const rows = unwrap(await q.order("started_at", { ascending: false }).order("id").range(offset, offset + size - 1)) as ServiceLog[];
    out.push(...rows);
    if (rows.length < size || (filter.limit && out.length >= filter.limit)) break;
  }
  return out;
}

export type ServiceLogInput = {
  business_id: string;
  employee_id: string | null;
  service_type_id: string | null;
  client_id: string | null;
  station_id: string | null;
  started_at: string;
  ended_at: string | null;
  price_cents: number;
  tip_cents: number;
  payment_method: ServiceLog["payment_method"];
  notes: string | null;
};

export async function createServiceLog(input: ServiceLogInput) {
  unwrap(await sb().from("service_logs").insert({ ...input, source: "manual" }).select("id").single());
}

export async function updateServiceLog(id: string, input: Partial<ServiceLogInput>) {
  unwrap(await sb().from("service_logs").update(input).eq("id", id).select("id").single());
}

export async function deleteServiceLog(id: string) {
  unwrap(await sb().from("service_logs").delete().eq("id", id).select("id").single());
}

// ------------------------------------------------------------------ cuentas (Edge Function del propietario)

async function callUsersFunction(body: Record<string, unknown>) {
  const { data, error } = await sb().functions.invoke("vision-usuarios", { body });
  if (error) {
    let message = error.message;
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === "function") {
      try {
        const j = (await ctx.json()) as { error?: string };
        if (j.error) message = j.error;
      } catch {
        /* respuesta sin JSON */
      }
    }
    if (/failed to send a request|failed to fetch/i.test(message)) message = "No se pudo contactar el servicio de cuentas. Revisa tu conexión.";
    throw new AppError(message);
  }
  return data as { ok: boolean; user_id?: string };
}

export async function createAccount(siteId: string, input: { email: string; password: string; role: Role; display_name: string | null }) {
  return callUsersFunction({ action: "create_user", site_id: siteId, ...input });
}

export async function setTemporaryPassword(siteId: string, userId: string, password: string) {
  return callUsersFunction({ action: "set_password", site_id: siteId, user_id: userId, password });
}

// ------------------------------------------------------------------ dispositivos (estado en vivo)

export async function fetchStationLive(stationIds: string[]): Promise<StationLiveState[]> {
  if (stationIds.length === 0) return [];
  return unwrap(await sb().from("station_live_state").select("station_id, state, since, updated_at").in("station_id", stationIds)) as StationLiveState[];
}

export async function fetchOccupancyDay(stationIds: string[], localDate: string): Promise<StationOccupancyDaily[]> {
  if (stationIds.length === 0) return [];
  return unwrap(await sb().from("station_occupancy_daily").select("*").in("station_id", stationIds).eq("local_date", localDate)) as StationOccupancyDaily[];
}
