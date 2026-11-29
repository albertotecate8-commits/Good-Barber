"use client";

import Link from "next/link";
import { useSite } from "@/lib/site/SiteProvider";
import { useAdminSummary } from "@/lib/hooks/useAdminSummary";
import { useCatalog } from "@/lib/hooks/useCatalog";
import { useAsync, useNow } from "@/lib/hooks/useAsync";
import { fetchCameras, fetchHours } from "@/lib/data/queries";
import { formatLongDate } from "@/lib/domain/time";
import { describeSchedule, scheduleStatus } from "@/lib/domain/schedule";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { CameraList } from "@/components/dashboard/CameraList";
import { BusinessMark } from "@/components/layout/BusinessMark";
import { Button, EmptyState, ErrorBlock, LoadingBlock, Notice, PageHeader, Section } from "@/components/ui/primitives";
import { IconChart, IconChevronRight, IconPlus, IconReceipt, IconRefresh, IconStore, IconUsers } from "@/components/ui/icons";

export default function InicioPage() {
  const { membership, activeBusinesses, canOperate } = useSite();
  const ids = activeBusinesses.map((b) => b.id);
  const summary = useAdminSummary(ids);
  const catalog = useCatalog();
  const extra = useAsync(async () => {
    const [hours, cameras] = await Promise.all([fetchHours(ids), fetchCameras(ids)]);
    return { hours, cameras };
  }, [ids.join(",")]);
  const now = useNow();
  const tz = membership.timezone;

  return (
    <>
      <PageHeader
        title="Inicio"
        subtitle={`${formatLongDate(now, tz)} · ${membership.site_name}`}
        action={
          <div className="row-actions">
            <Button variant="ghost" size="sm" icon={<IconRefresh size={18} />} onClick={() => { void summary.reload(); void catalog.reload(); }} loading={summary.loading && !!summary.data} aria-label="Actualizar" />
          </div>
        }
      />

      {activeBusinesses.length === 0 ? (
        <EmptyState icon={<IconStore />} title="No hay negocios activos" action={<Link className="btn btn-primary" href="/ajustes/negocios/">Configurar negocios</Link>} />
      ) : summary.error || catalog.error ? (
        <ErrorBlock message={(summary.error || catalog.error)!} onRetry={() => { void summary.reload(); void catalog.reload(); }} />
      ) : !summary.data || !catalog.data ? (
        <LoadingBlock />
      ) : (
        <>
          <div className="quick-grid" style={{ marginTop: 4 }}>
            {canOperate ? (
              <Link className="quick quick-primary" href="/servicios/?registrar=1"><span className="quick-ico"><IconPlus size={18} /></span>Registrar servicio</Link>
            ) : (
              <Link className="quick" href="/servicios/"><span className="quick-ico"><IconReceipt size={18} /></span>Servicios</Link>
            )}
            <Link className="quick" href="/clientes/"><span className="quick-ico"><IconUsers size={18} /></span>Clientes</Link>
            <Link className="quick" href="/reportes/"><span className="quick-ico"><IconChart size={18} /></span>Reportes</Link>
          </div>
          {canOperate && <p className="field-hint" style={{ marginTop: 8 }}><Link href="/servicios/">Ver servicios del día</Link></p>}
          <AdminOverview summary={summary.data} catalog={catalog.data} businessIds={ids} compare />

          <Section title="Negocios">
            <div className="list">
              {activeBusinesses.map((b) => {
                const status = extra.data ? scheduleStatus(extra.data.hours.filter((h) => h.business_id === b.id), b.hours_confirmed, now, tz) : null;
                return (
                  <Link key={b.id} href={`/negocio/?n=${encodeURIComponent(b.slug)}`} className="list-row list-link">
                    <BusinessMark name={b.name} color={b.accent_color} />
                    <div className="list-main">
                      <strong>{b.name}</strong>
                      <small className="muted">{status ? describeSchedule(status) : "…"}</small>
                    </div>
                    <IconChevronRight size={18} />
                  </Link>
                );
              })}
            </div>
            <p className="field-hint" style={{ marginTop: 8 }}>Clientes registrados: {summary.data.clientCount} (compartidos por ambos negocios).</p>
          </Section>

          <Section title="Cámaras" description="Inventario registrado. El conteo automático de personas es parte de la Fase 2.">
            {extra.data ? <CameraList cameras={extra.data.cameras} businesses={activeBusinesses} now={now} showBusiness /> : <LoadingBlock />}
            <Notice tone="info">Las Tapo C110 todavía no envían video al sistema: no se muestran entradas, salidas ni ocupación (ningún dato inventado).</Notice>
          </Section>
        </>
      )}
    </>
  );
}
