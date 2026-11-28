import { describe, expect, it } from "vitest";
import { centsToInput, commissionCents, formatMoney, parseMoneyToCents } from "./money";
import { daysOf, describePeriod, fromLocalInput, localMidnightUTC, periodContaining, periodRangeUTC, shiftPeriod, toLocalInput, weekdayOfISO } from "./period";
import { buildReport, scheduledSeconds, toCSV, totalsOf } from "./reports";
import type { Employee, EmployeeHoursRow, ServiceLog } from "./types";

const TZ = "America/Mexico_City";

describe("dinero", () => {
  it("convierte texto a centavos", () => {
    expect(parseMoneyToCents("150")).toBe(15000);
    expect(parseMoneyToCents("150.5")).toBe(15050);
    expect(parseMoneyToCents("$1,250.00")).toBe(125000);
    expect(parseMoneyToCents(" 0 ")).toBe(0);
    expect(parseMoneyToCents("")).toBeNull();
    expect(parseMoneyToCents("12.345")).toBeNaN();
    expect(parseMoneyToCents("-5")).toBeNaN();
    expect(parseMoneyToCents("abc")).toBeNaN();
  });
  it("formatea y redondea comisiones", () => {
    expect(formatMoney(15050)).toMatch(/150\.50/);
    expect(formatMoney(null)).toBe("—");
    expect(centsToInput(15050)).toBe("150.50");
    expect(centsToInput(15000)).toBe("150");
    expect(commissionCents(15050, 40)).toBe(6020);
    expect(commissionCents(999, 33.33)).toBe(333);
    expect(commissionCents(1000, null)).toBeNull();
  });
});

describe("periodos", () => {
  it("semana de lunes a domingo y mes completo", () => {
    expect(weekdayOfISO("2026-11-28")).toBe(6); // sábado
    expect(periodContaining("week", "2026-11-28")).toEqual({ kind: "week", from: "2026-11-23", to: "2026-11-29" });
    expect(periodContaining("week", "2026-11-23").from).toBe("2026-11-23");
    expect(periodContaining("month", "2026-02-10")).toEqual({ kind: "month", from: "2026-02-01", to: "2026-02-28" });
    expect(periodContaining("month", "2028-02-10").to).toBe("2028-02-29");
    expect(shiftPeriod(periodContaining("month", "2026-01-15"), -1).from).toBe("2025-12-01");
    expect(shiftPeriod(periodContaining("week", "2026-11-28"), 1).from).toBe("2026-11-30");
    expect(daysOf({ from: "2026-11-29", to: "2026-12-02" })).toEqual(["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"]);
  });
  it("medianoche local de Durango/CDMX (UTC−6, sin horario de verano)", () => {
    expect(localMidnightUTC("2026-11-28", TZ).toISOString()).toBe("2026-11-28T06:00:00.000Z");
    expect(localMidnightUTC("2026-07-01", TZ).toISOString()).toBe("2026-07-01T06:00:00.000Z");
    const r = periodRangeUTC({ from: "2026-11-01", to: "2026-11-30" }, TZ);
    expect(r.end.toISOString()).toBe("2026-12-01T06:00:00.000Z");
  });
  it("entrada de fecha y hora local", () => {
    const d = fromLocalInput("2026-11-28T14:30", TZ)!;
    expect(d.toISOString()).toBe("2026-11-28T20:30:00.000Z");
    expect(toLocalInput(d, TZ)).toBe("2026-11-28T14:30");
    expect(fromLocalInput("mal", TZ)).toBeNull();
  });
  it("describe periodos", () => {
    expect(describePeriod(periodContaining("day", "2026-11-28"), "2026-11-28")).toBe("Hoy");
    expect(describePeriod(periodContaining("day", "2026-11-27"), "2026-11-28")).toBe("Ayer");
    expect(describePeriod(periodContaining("month", "2026-11-28"), "2026-11-28")).toBe("Noviembre 2026");
  });
});

const log = (p: Partial<ServiceLog>): ServiceLog => ({
  id: Math.random().toString(36),
  business_id: "gb",
  employee_id: "e1",
  station_id: null,
  service_type_id: "corte",
  client_id: null,
  started_at: "2026-11-28T20:00:00.000Z",
  ended_at: null,
  duration_seconds: null,
  price_cents: 15000,
  tip_cents: 0,
  payment_method: "efectivo",
  notes: null,
  created_by: null,
  created_at: "2026-11-28T20:00:00.000Z",
  ...p,
});

const emp = (id: string, pct: number | null): Employee => ({
  id, site_id: "s", business_id: null, display_name: id, position_id: null, phone: null,
  commission_percent: pct, hired_on: null, user_id: null, notes: null, sort_order: 0, active: true,
});

describe("reportes", () => {
  it("totales: ingresos, propinas, ticket promedio y clientes únicos", () => {
    const t = totalsOf([
      log({ client_id: "c1", tip_cents: 2000, duration_seconds: 1800 }),
      log({ client_id: "c1", price_cents: 25000 }),
      log({ price_cents: null }),
    ]);
    expect(t.services).toBe(3);
    expect(t.revenueCents).toBe(40000);
    expect(t.tipsCents).toBe(2000);
    expect(t.avgTicketCents).toBe(20000); // solo los 2 servicios con precio
    expect(t.uniqueClients).toBe(1);
    expect(t.withoutClient).toBe(1);
    expect(t.workedSeconds).toBe(1800);
  });
  it("sin servicios no inventa promedios", () => {
    const t = totalsOf([]);
    expect(t.avgTicketCents).toBeNull();
    expect(t.revenueCents).toBe(0);
  });
  it("horas programadas por horario semanal", () => {
    const rows: EmployeeHoursRow[] = [
      { employee_id: "e1", weekday: 6, is_off: false, starts_at: "11:00:00", ends_at: "20:00:00" },
      { employee_id: "e1", weekday: 0, is_off: true, starts_at: null, ends_at: null },
    ];
    expect(scheduledSeconds(rows, "2026-11-28", "2026-11-29")).toBe(9 * 3600);
    expect(scheduledSeconds([], "2026-11-28", "2026-11-29")).toBeNull();
  });
  it("productividad por empleado, por día y por hora local", () => {
    const r = buildReport({
      logs: [
        log({ employee_id: "e1", duration_seconds: 3600, price_cents: 20000, tip_cents: 1000 }),
        log({ employee_id: "e1", started_at: "2026-11-27T18:00:00.000Z" }),
        log({ employee_id: "e2", price_cents: 30000, service_type_id: "tinte", payment_method: "tarjeta" }),
      ],
      employees: [emp("e1", 40), emp("e2", null)],
      employeeHours: [{ employee_id: "e1", weekday: 6, is_off: false, starts_at: "11:00", ends_at: "15:00" }],
      from: "2026-11-23",
      to: "2026-11-29",
      todayISO: "2026-11-28",
      timeZone: TZ,
    });
    const e1 = r.byEmployee.find((e) => e.employee_id === "e1")!;
    expect(e1.services).toBe(2);
    expect(e1.revenueCents).toBe(35000);
    expect(e1.commissionCents).toBe(14000);
    expect(e1.scheduledSeconds).toBe(4 * 3600); // solo el sábado 28; el domingo 29 es futuro
    expect(e1.utilization).toBeCloseTo(0.25);
    expect(e1.revenuePerHourCents).toBe(35000);
    const e2 = r.byEmployee.find((e) => e.employee_id === "e2")!;
    expect(e2.commissionCents).toBeNull();
    expect(e2.scheduledSeconds).toBeNull();
    expect(r.byDay).toHaveLength(7);
    expect(r.byDay.find((d) => d.date === "2026-11-28")!.services).toBe(2);
    expect(r.byDay.find((d) => d.date === "2026-11-27")!.services).toBe(1);
    expect(r.byHour[14]).toBe(2); // 20:00 UTC = 14:00 local
    expect(r.byPayment[0]!.key).toBe("efectivo");
    expect(r.byService.find((s) => s.key === "tinte")!.revenueCents).toBe(30000);
  });
  it("las horas de horario empiezan en la fecha de ingreso", () => {
    const r = buildReport({
      logs: [log({ employee_id: "e1" })],
      employees: [{ ...emp("e1", null), hired_on: "2026-11-28" }],
      employeeHours: [{ employee_id: "e1", weekday: 6, is_off: false, starts_at: "11:00", ends_at: "20:00" }],
      from: "2026-11-01",
      to: "2026-11-30",
      todayISO: "2026-11-28",
      timeZone: TZ,
    });
    expect(r.byEmployee[0]!.scheduledSeconds).toBe(9 * 3600); // solo el sábado 28, no los 4 sábados del mes
  });
  it("CSV con BOM y comillas", () => {
    const csv = toCSV(["a", "b"], [["x,y", 'di "hola"'], [1, null]]);
    expect(csv.startsWith("﻿a,b\r\n")).toBe(true);
    expect(csv).toContain('"x,y","di ""hola"""');
    expect(csv).toContain("1,\r\n");
  });
});
