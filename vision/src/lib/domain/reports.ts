/**
 * Reportes administrativos calculados a partir de los servicios
 * registrados (datos MANUALES). Funciones puras: se prueban con Vitest.
 */
import { commissionCents } from "./money";
import { daysOf, weekdayOfISO } from "./period";
import { localDateISO, localParts, timeToMinutes } from "./time";
import type { Employee, EmployeeHoursRow, PaymentMethod, ServiceLog } from "./types";

export type Totals = {
  services: number;
  revenueCents: number;
  tipsCents: number;
  /** Promedio por servicio cobrado (sin propina). null si no hay servicios con precio. */
  avgTicketCents: number | null;
  uniqueClients: number;
  /** Servicios sin cliente registrado. */
  withoutClient: number;
  /** Suma de duraciones de los servicios que tienen hora de fin. */
  workedSeconds: number;
  servicesWithDuration: number;
};

export type EmployeeRow = {
  employee_id: string | null;
  services: number;
  revenueCents: number;
  tipsCents: number;
  commissionCents: number | null;
  avgDurationSeconds: number | null;
  workedSeconds: number;
  /** Horas programadas en su horario (hasta hoy). null = sin horario registrado. */
  scheduledSeconds: number | null;
  /** workedSeconds / scheduledSeconds (0–1+). */
  utilization: number | null;
  revenuePerHourCents: number | null;
};

export type GroupRow<K> = { key: K; services: number; revenueCents: number; tipsCents: number };
export type DayRow = { date: string; services: number; revenueCents: number };

export type Report = {
  totals: Totals;
  byBusiness: GroupRow<string>[];
  byEmployee: EmployeeRow[];
  byService: GroupRow<string | null>[];
  byPayment: GroupRow<PaymentMethod | null>[];
  byDay: DayRow[];
  /** Hora local (0–23) → servicios iniciados. */
  byHour: number[];
};

function emptyTotals(): Totals {
  return { services: 0, revenueCents: 0, tipsCents: 0, avgTicketCents: null, uniqueClients: 0, withoutClient: 0, workedSeconds: 0, servicesWithDuration: 0 };
}

export function totalsOf(logs: ServiceLog[]): Totals {
  const t = emptyTotals();
  const clients = new Set<string>();
  let priced = 0;
  for (const l of logs) {
    t.services++;
    if (l.price_cents !== null) {
      t.revenueCents += l.price_cents;
      priced++;
    }
    t.tipsCents += l.tip_cents ?? 0;
    if (l.client_id) clients.add(l.client_id);
    else t.withoutClient++;
    if (l.duration_seconds !== null && l.duration_seconds > 0) {
      t.workedSeconds += l.duration_seconds;
      t.servicesWithDuration++;
    }
  }
  t.uniqueClients = clients.size;
  t.avgTicketCents = priced > 0 ? Math.round(t.revenueCents / priced) : null;
  return t;
}

function group<K>(logs: ServiceLog[], keyOf: (l: ServiceLog) => K): GroupRow<K>[] {
  const map = new Map<K, GroupRow<K>>();
  for (const l of logs) {
    const k = keyOf(l);
    let g = map.get(k);
    if (!g) map.set(k, (g = { key: k, services: 0, revenueCents: 0, tipsCents: 0 }));
    g.services++;
    g.revenueCents += l.price_cents ?? 0;
    g.tipsCents += l.tip_cents ?? 0;
  }
  return [...map.values()].sort((a, b) => b.revenueCents - a.revenueCents || b.services - a.services);
}

/** Segundos programados de un empleado entre dos fechas locales (incluidas). */
export function scheduledSeconds(rows: EmployeeHoursRow[], from: string, to: string): number | null {
  if (rows.length === 0) return null;
  const byWeekday = new Map(rows.map((r) => [r.weekday, r]));
  let total = 0;
  for (const d of daysOf({ from, to })) {
    const r = byWeekday.get(weekdayOfISO(d));
    if (r && !r.is_off && r.starts_at && r.ends_at) total += (timeToMinutes(r.ends_at) - timeToMinutes(r.starts_at)) * 60;
  }
  return total;
}

export function buildReport(input: {
  logs: ServiceLog[];
  employees: Employee[];
  employeeHours: EmployeeHoursRow[];
  from: string;
  to: string;
  todayISO: string;
  timeZone: string;
}): Report {
  const { logs, employees, employeeHours, from, to, todayISO, timeZone } = input;
  const totals = totalsOf(logs);

  // Productividad: horas programadas solo hasta hoy (no se cuentan días futuros).
  const schedTo = to < todayISO ? to : todayISO;
  const empById = new Map(employees.map((e) => [e.id, e]));
  const byEmpLogs = new Map<string | null, ServiceLog[]>();
  for (const l of logs) {
    const k = l.employee_id;
    const arr = byEmpLogs.get(k) ?? [];
    arr.push(l);
    byEmpLogs.set(k, arr);
  }
  const byEmployee: EmployeeRow[] = [...byEmpLogs.entries()].map(([employee_id, ls]) => {
    const t = totalsOf(ls);
    const emp = employee_id ? empById.get(employee_id) : undefined;
    // Desde su fecha de ingreso si es posterior al inicio del periodo.
    const schedFrom = emp?.hired_on && emp.hired_on > from ? emp.hired_on : from;
    const sched = employee_id && schedTo >= schedFrom ? scheduledSeconds(employeeHours.filter((h) => h.employee_id === employee_id), schedFrom, schedTo) : employee_id && emp?.hired_on && emp.hired_on > schedTo ? 0 : null;
    return {
      employee_id,
      services: t.services,
      revenueCents: t.revenueCents,
      tipsCents: t.tipsCents,
      commissionCents: emp ? commissionCents(t.revenueCents, emp.commission_percent) : null,
      avgDurationSeconds: t.servicesWithDuration > 0 ? Math.round(t.workedSeconds / t.servicesWithDuration) : null,
      workedSeconds: t.workedSeconds,
      scheduledSeconds: sched,
      utilization: sched && sched > 0 ? t.workedSeconds / sched : null,
      revenuePerHourCents: t.workedSeconds > 0 ? Math.round((t.revenueCents * 3600) / t.workedSeconds) : null,
    };
  });
  byEmployee.sort((a, b) => b.revenueCents - a.revenueCents || b.services - a.services);

  const dayMap = new Map(daysOf({ from, to }).map((d) => [d, { date: d, services: 0, revenueCents: 0 }]));
  const byHour = new Array<number>(24).fill(0);
  for (const l of logs) {
    const at = new Date(l.started_at);
    const row = dayMap.get(localDateISO(at, timeZone));
    if (row) {
      row.services++;
      row.revenueCents += l.price_cents ?? 0;
    }
    byHour[localParts(at, timeZone).hour]!++;
  }

  return {
    totals,
    byBusiness: group(logs, (l) => l.business_id),
    byEmployee,
    byService: group(logs, (l) => l.service_type_id),
    byPayment: group(logs, (l) => l.payment_method),
    byDay: [...dayMap.values()],
    byHour,
  };
}

/** Escapa un valor para CSV (Excel en español abre bien UTF-8 con BOM). */
function csvCell(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(header: string[], rows: Array<Array<string | number | null | undefined>>): string {
  return "﻿" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
