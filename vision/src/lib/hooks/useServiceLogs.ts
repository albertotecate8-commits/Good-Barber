"use client";

import { fetchClientsByIds, fetchServiceLogs } from "../data/queries";
import { periodRangeUTC } from "../domain/period";
import type { Client, ServiceLog } from "../domain/types";
import { useSite } from "../site/SiteProvider";
import { useAsync } from "./useAsync";

export type LogsWithClients = { logs: ServiceLog[]; clients: Map<string, Client> };

/** Servicios de un rango de días locales (incluidos), con sus clientes. */
export function useServiceLogs(businessIds: string[], from: string, to: string, extra?: { employeeId?: string }) {
  const { membership } = useSite();
  const tz = membership.timezone;
  return useAsync<LogsWithClients>(async () => {
    const { start, end } = periodRangeUTC({ from, to }, tz);
    const logs = await fetchServiceLogs({ businessIds, startISO: start.toISOString(), endISO: end.toISOString(), employeeId: extra?.employeeId });
    const clients = await fetchClientsByIds(logs.map((l) => l.client_id ?? ""));
    return { logs, clients: new Map(clients.map((c) => [c.id, c])) };
  }, [businessIds.join(","), from, to, tz, extra?.employeeId ?? ""]);
}
