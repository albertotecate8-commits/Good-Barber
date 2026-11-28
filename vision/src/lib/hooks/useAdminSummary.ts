"use client";

import { countClients, fetchClientsByIds, fetchServiceLogs } from "../data/queries";
import { periodContaining, periodRangeUTC } from "../domain/period";
import { localDateISO } from "../domain/time";
import type { Client, ServiceLog } from "../domain/types";
import { useSite } from "../site/SiteProvider";
import { useAsync, useRefreshWhileVisible } from "./useAsync";

export type AdminSummary = {
  today: string;
  week: { from: string; to: string };
  month: { from: string; to: string };
  /** Servicios desde el inicio de la semana o del mes (lo que empiece antes). */
  logs: ServiceLog[];
  clients: Map<string, Client>;
  clientCount: number;
  fetchedAt: Date;
};

/** Datos administrativos de hoy, la semana y el mes (para Inicio y cada negocio). */
export function useAdminSummary(businessIds: string[]) {
  const { membership } = useSite();
  const tz = membership.timezone;
  const state = useAsync<AdminSummary>(async () => {
    const today = localDateISO(new Date(), tz);
    const week = periodContaining("week", today);
    const month = periodContaining("month", today);
    const from = week.from < month.from ? week.from : month.from;
    const { start, end } = periodRangeUTC({ from, to: today }, tz);
    const [logs, clientCount] = await Promise.all([
      fetchServiceLogs({ businessIds, startISO: start.toISOString(), endISO: end.toISOString() }),
      countClients(membership.site_id),
    ]);
    const recentClientIds = logs.slice(0, 20).map((l) => l.client_id ?? "");
    const clients = await fetchClientsByIds(recentClientIds);
    return { today, week, month, logs, clients: new Map(clients.map((c) => [c.id, c])), clientCount, fetchedAt: new Date() };
  }, [businessIds.join(","), tz, membership.site_id]);
  useRefreshWhileVisible(() => void state.reload(), 120_000);
  return state;
}

/** Servicios cuya fecha local está entre `from` y `to` (incluidas). */
export function logsBetween(logs: ServiceLog[], from: string, to: string, tz: string): ServiceLog[] {
  return logs.filter((l) => {
    const d = localDateISO(new Date(l.started_at), tz);
    return d >= from && d <= to;
  });
}
