"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useSite } from "@/lib/site/SiteProvider";
import { useAsync } from "@/lib/hooks/useAsync";
import { useCatalog, employeeName, serviceName } from "@/lib/hooks/useCatalog";
import { deleteClientRecord, fetchClient, fetchServiceLogs } from "@/lib/data/queries";
import { totalsOf } from "@/lib/domain/reports";
import { formatMoney } from "@/lib/domain/money";
import { formatDateTime, formatRelative } from "@/lib/domain/time";
import { friendlyError } from "@/lib/domain/errors";
import type { ServiceLog } from "@/lib/domain/types";
import { ClientSheet } from "@/components/admin/ClientSheet";
import { ServiceLogSheet } from "@/components/admin/ServiceLogSheet";
import { ServiceLogList } from "@/components/admin/ServiceLogList";
import { Kpi } from "@/components/admin/Kpi";
import { ConfirmSheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { Badge, Button, Card, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Section } from "@/components/ui/primitives";
import { IconChart, IconChevronLeft, IconPlus } from "@/components/ui/icons";

function topBy<T extends string | null>(logs: ServiceLog[], key: (l: ServiceLog) => T): T | null {
  const m = new Map<T, number>();
  for (const l of logs) m.set(key(l), (m.get(key(l)) ?? 0) + 1);
  let best: T | null = null;
  let n = 0;
  for (const [k, v] of m) if (k && v > n) { best = k; n = v; }
  return best;
}

function ClientDetail({ id }: { id: string }) {
  const { membership, businesses, canOperate, canManage } = useSite();
  const router = useRouter();
  const toast = useToast();
  const catalog = useCatalog();
  const client = useAsync(() => fetchClient(id), [id]);
  const history = useAsync(() => fetchServiceLogs({ businessIds: businesses.map((b) => b.id), clientId: id }), [id, businesses.map((b) => b.id).join(",")]);
  const [editing, setEditing] = useState(false);
  const [logSheet, setLogSheet] = useState<{ log: ServiceLog | null } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (client.error || history.error || catalog.error) return <ErrorBlock message={(client.error || history.error || catalog.error)!} onRetry={() => { void client.reload(); void history.reload(); }} />;
  if (client.data === undefined || !history.data || !catalog.data) return <LoadingBlock />;
  const c = client.data;
  if (!c) return <EmptyState title="Cliente no encontrado" action={<Link className="btn btn-secondary" href="/clientes/">Ver clientes</Link>} />;

  const logs = history.data;
  const t = totalsOf(logs);
  const last = logs[0];
  const favService = topBy(logs, (l) => l.service_type_id);
  const favEmployee = topBy(logs, (l) => l.employee_id);
  const clientsMap = new Map([[c.id, c]]);

  async function remove() {
    setDeleting(true);
    try {
      await deleteClientRecord(c!.id);
      toast.success("Cliente eliminado. Sus servicios se conservan sin cliente.");
      router.push("/clientes/");
    } catch (e) {
      toast.error(friendlyError(e));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  return (
    <>
      <PageHeader
        title={c.full_name}
        subtitle={[c.phone, c.email].filter(Boolean).join(" · ") || "Sin datos de contacto"}
        action={canOperate ? <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>Editar</Button> : undefined}
      />
      <div className="badges" style={{ marginBottom: 12 }}>
        {!c.active && <Badge tone="neutral">Inactivo</Badge>}
        <Badge tone="info">Cliente desde {formatDateTime(c.created_at, membership.timezone)}</Badge>
      </div>
      {c.notes && <Card><p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{c.notes}</p></Card>}

      <Section title="Resumen">
        <div className="metric-grid">
          <Kpi label="Visitas" value={t.services} empty={t.services === 0} />
          <Kpi label="Total gastado" value={formatMoney(t.revenueCents)} empty={t.services === 0} sub={t.tipsCents ? `+ ${formatMoney(t.tipsCents)} de propinas` : undefined} />
          <Kpi label="Ticket promedio" value={formatMoney(t.avgTicketCents)} empty={t.avgTicketCents === null} />
          <Kpi label="Última visita" value={last ? formatRelative(last.started_at) : "—"} empty={!last} />
          <Kpi label="Servicio más frecuente" value={favService ? serviceName(catalog.data.serviceTypes, favService) : "—"} empty={!favService} />
          <Kpi label="Le atiende más" value={favEmployee ? employeeName(catalog.data.employees, favEmployee) : "—"} empty={!favEmployee} />
        </div>
      </Section>

      <Section title="Historial" action={canOperate ? <Button size="sm" icon={<IconPlus size={16} />} onClick={() => setLogSheet({ log: null })}>Registrar servicio</Button> : undefined}>
        {logs.length === 0 ? (
          <EmptyState icon={<IconChart />} title="Sin servicios registrados" />
        ) : (
          <ServiceLogList logs={logs} catalog={catalog.data} clients={clientsMap} withDate showBusiness={businesses.length > 1} onSelect={(l) => setLogSheet({ log: l })} />
        )}
      </Section>

      {canManage && (
        <Section title="Zona de cuidado">
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>Eliminar cliente</Button>
        </Section>
      )}

      <ClientSheet open={editing} client={c} onClose={() => setEditing(false)} onSaved={() => void client.reload()} />
      <ServiceLogSheet open={!!logSheet} log={logSheet?.log} catalog={catalog.data} defaultClient={c} onClose={() => setLogSheet(null)} onSaved={() => void history.reload()} />
      <ConfirmSheet
        open={confirmDelete}
        title="Eliminar cliente"
        message={`Se borrarán los datos de ${c.full_name}. Sus ${logs.length} servicio(s) se conservan en los reportes, pero sin cliente. Si solo dejó de venir, mejor márcalo como inactivo.`}
        confirmLabel="Eliminar"
        danger
        loading={deleting}
        onConfirm={() => void remove()}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}

function Content() {
  const id = useSearchParams().get("id");
  return (
    <>
      <Link href="/clientes/" className="back-link"><IconChevronLeft size={18} /> Clientes</Link>
      {id ? <ClientDetail key={id} id={id} /> : <EmptyState title="Falta el cliente" />}
    </>
  );
}

export default function ClienteDetallePage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <Content />
    </Suspense>
  );
}
