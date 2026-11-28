"use client";

import { fetchClientsByIds, fetchServiceLogs } from "../data/queries";
import { periodRangeUTC } from "../domain/period";
import type { Client, ServiceLog } from "../domain/types";
import { useSite } from "../site/SiteProvider";
import { useAsync, type AsyncState } from "./useAsync";

export type LogsWithClients = { key: string; logs: ServiceLog[]; clients: Map<string, Client> };

/**
 * Servicios de un rango de días locales (incluidos), con sus clientes.
 * Mientras se cargan los de un filtro nuevo, `data` queda vacío: nunca se
 * muestran cifras del filtro anterior (p. ej. de otro negocio).
 */
export function useServiceLogs(businessIds: string[], from: string, to: string, extra?: { employeeId?: string }): AsyncState<LogsWithClients> {
  const { membership } = useSite();
  const tz = membership.timezone;
  const key = [businessIds.join(","), from, to, tz, extra?.employeeId ?? ""].join("|");
  const state = useAsync<LogsWithClients>(async () => {
    const { start, end } = periodRangeUTC({ from, to }, tz);
    const logs = await fetchServiceLogs({ businessIds, startISO: start.toISOString(), endISO: end.toISOString(), employeeId: extra?.employeeId });
    const clients = await fetchClientsByIds(logs.map((l) => l.client_id ?? ""));
    return { key, logs, clients: new Map(clients.map((c) => [c.id, c])) };
  }, [key]);
  return { ...state, data: state.data && state.data.key === key ? state.data : undefined };
}
