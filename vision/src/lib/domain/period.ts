/**
 * Periodos de reporte (día, semana, mes) en la zona horaria del
 * establecimiento. Las semanas empiezan el lunes.
 */
import { addDaysISO, localParts } from "./time";

export type PeriodKind = "day" | "week" | "month";

export type Period = {
  kind: PeriodKind;
  /** Primer día local, "YYYY-MM-DD". */
  from: string;
  /** Último día local (incluido). */
  to: string;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Día de la semana (0 = domingo) de una fecha "YYYY-MM-DD". */
export function weekdayOfISO(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function periodContaining(kind: PeriodKind, anchorISO: string): Period {
  if (kind === "day") return { kind, from: anchorISO, to: anchorISO };
  if (kind === "week") {
    const wd = weekdayOfISO(anchorISO);
    const from = addDaysISO(anchorISO, -((wd + 6) % 7));
    return { kind, from, to: addDaysISO(from, 6) };
  }
  const [y, m] = anchorISO.split("-").map(Number) as [number, number];
  const from = `${y}-${pad(m)}-01`;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { kind, from, to: `${y}-${pad(m)}-${pad(last)}` };
}

/** Periodo anterior (-1) o siguiente (+1) del mismo tipo. */
export function shiftPeriod(p: Period, step: -1 | 1): Period {
  if (p.kind === "day") return periodContaining("day", addDaysISO(p.from, step));
  if (p.kind === "week") return periodContaining("week", addDaysISO(p.from, 7 * step));
  const [y, m] = p.from.split("-").map(Number) as [number, number];
  const dt = new Date(Date.UTC(y, m - 1 + step, 1));
  return periodContaining("month", `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-01`);
}

/** Lista de días del periodo. */
export function daysOf(p: { from: string; to: string }): string[] {
  const out: string[] = [];
  for (let d = p.from; d <= p.to; d = addDaysISO(d, 1)) out.push(d);
  return out;
}

function offsetMs(instant: number, timeZone: string): number {
  const p = localParts(new Date(instant), timeZone);
  const asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  return asUTC - Math.floor(instant / 60_000) * 60_000;
}

/** Instante UTC en que empieza (00:00 local) el día "YYYY-MM-DD" en la zona. */
export function localMidnightUTC(iso: string, timeZone: string): Date {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const guess = Date.UTC(y, m - 1, d);
  let t = guess - offsetMs(guess, timeZone);
  t = guess - offsetMs(t, timeZone);
  return new Date(t);
}

/** Rango [desde, hasta) en UTC que cubre el periodo local completo. */
export function periodRangeUTC(p: { from: string; to: string }, timeZone: string): { start: Date; end: Date } {
  return { start: localMidnightUTC(p.from, timeZone), end: localMidnightUTC(addDaysISO(p.to, 1), timeZone) };
}

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1]!.slice(0, 3)} ${y}`;
}

export function describePeriod(p: Period, todayISO: string): string {
  if (p.kind === "day") {
    if (p.from === todayISO) return "Hoy";
    if (p.from === addDaysISO(todayISO, -1)) return "Ayer";
    return shortDate(p.from);
  }
  if (p.kind === "week") return `Semana del ${shortDate(p.from)} al ${shortDate(p.to)}`;
  const [y, m] = p.from.split("-").map(Number) as [number, number];
  const name = MONTHS[m - 1]!;
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${y}`;
}

/** "YYYY-MM-DDTHH:MM" local (para <input type="datetime-local">). */
export function toLocalInput(date: Date, timeZone: string): string {
  const p = localParts(date, timeZone);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

/** "YYYY-MM-DDTHH:MM" interpretado en la zona del establecimiento → Date. */
export function fromLocalInput(value: string, timeZone: string): Date | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const midnight = localMidnightUTC(m[1]!, timeZone).getTime();
  return new Date(midnight + (Number(m[2]) * 60 + Number(m[3])) * 60_000);
}
