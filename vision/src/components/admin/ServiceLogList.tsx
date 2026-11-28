"use client";

import { useSite } from "@/lib/site/SiteProvider";
import { useAuth } from "@/lib/auth/AuthProvider";
import type { Catalog } from "@/lib/hooks/useCatalog";
import { employeeName, serviceName } from "@/lib/hooks/useCatalog";
import { formatMoney } from "@/lib/domain/money";
import { formatDuration } from "@/lib/domain/time";
import type { Client, ServiceLog } from "@/lib/domain/types";
import { PAYMENT_LABELS } from "@/lib/domain/types";
import { BusinessMark } from "../layout/BusinessMark";
import { Badge } from "../ui/primitives";

const timeFmt = new Map<string, Intl.DateTimeFormat>();
function fmt(tz: string, withDate: boolean) {
  const k = `${tz}|${withDate}`;
  let f = timeFmt.get(k);
  if (!f) {
    f = new Intl.DateTimeFormat("es-MX", withDate ? { timeZone: tz, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" } : { timeZone: tz, hour: "numeric", minute: "2-digit" });
    timeFmt.set(k, f);
  }
  return f;
}

/** ¿Puede este usuario corregir el servicio? (lo impone RLS; aquí solo se decide si mostrar el botón). */
export function useCanEditLog() {
  const { canManage, canOperate } = useSite();
  const auth = useAuth();
  const me = auth.status === "signed_in" ? auth.session.user.id : null;
  return (log: ServiceLog) => canManage || (canOperate && log.created_by === me);
}

export function ServiceLogList({
  logs,
  catalog,
  clients,
  onSelect,
  withDate,
  showBusiness,
}: {
  logs: ServiceLog[];
  catalog: Catalog;
  clients: Map<string, Client>;
  onSelect?: (log: ServiceLog) => void;
  withDate?: boolean;
  showBusiness?: boolean;
}) {
  const { membership, businesses } = useSite();
  const canEdit = useCanEditLog();
  const f = fmt(membership.timezone, !!withDate);
  return (
    <div className="list">
      {logs.map((l) => {
        const biz = businesses.find((b) => b.id === l.business_id);
        const client = l.client_id ? clients.get(l.client_id) : undefined;
        const editable = !!onSelect && canEdit(l);
        const content = (
          <>
            {showBusiness && biz ? <BusinessMark name={biz.name} color={biz.accent_color} small /> : <span className="log-time">{f.format(new Date(l.started_at))}</span>}
            <div className="list-main">
              <strong>
                <span>{l.service_type_id ? serviceName(catalog.serviceTypes, l.service_type_id) : l.notes?.slice(0, 40) || "Servicio sin catálogo"}</span>
                <span className="log-amount">{formatMoney(l.price_cents)}</span>
              </strong>
              <small className="muted">
                {showBusiness && `${f.format(new Date(l.started_at))} · `}
                {employeeName(catalog.employees, l.employee_id)} · {client ? client.full_name : l.client_id ? "Cliente" : "Sin cliente"}
                {l.duration_seconds ? ` · ${formatDuration(l.duration_seconds)}` : ""}
              </small>
              <div className="badges">
                {l.payment_method && <Badge tone="neutral">{PAYMENT_LABELS[l.payment_method]}</Badge>}
                {l.tip_cents > 0 && <Badge tone="success">Propina {formatMoney(l.tip_cents)}</Badge>}
              </div>
            </div>
          </>
        );
        return editable ? (
          <button type="button" key={l.id} className="list-row list-link log-row btn-reset" onClick={() => onSelect!(l)}>
            {content}
          </button>
        ) : (
          <div key={l.id} className="list-row log-row">{content}</div>
        );
      })}
    </div>
  );
}
