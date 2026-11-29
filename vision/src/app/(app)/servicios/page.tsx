"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSite } from "@/lib/site/SiteProvider";
import { useCatalog } from "@/lib/hooks/useCatalog";
import { useServiceLogs } from "@/lib/hooks/useServiceLogs";
import { useNow } from "@/lib/hooks/useAsync";
import { localDateISO } from "@/lib/domain/time";
import { periodContaining, type Period } from "@/lib/domain/period";
import { totalsOf } from "@/lib/domain/reports";
import { formatMoney } from "@/lib/domain/money";
import type { ServiceLog } from "@/lib/domain/types";
import { ServiceLogSheet } from "@/components/admin/ServiceLogSheet";
import { ServiceLogList } from "@/components/admin/ServiceLogList";
import { PeriodNav } from "@/components/admin/PeriodNav";
import { Kpi } from "@/components/admin/Kpi";
import { Button, EmptyState, ErrorBlock, LoadingBlock, Notice, PageHeader, Section, Segmented, Select } from "@/components/ui/primitives";
import { IconPlus, IconChart } from "@/components/ui/icons";

function ServiciosContent() {
  const wantsNew = useSearchParams().get("registrar") === "1";
  const { membership, activeBusinesses, canOperate, canManage } = useSite();
  const tz = membership.timezone;
  const now = useNow();
  const today = localDateISO(now, tz);
  const [period, setPeriod] = useState<Period>(() => periodContaining("day", today));
  const [biz, setBiz] = useState<string>("all");
  const [emp, setEmp] = useState<string>("");
  const [sheet, setSheet] = useState<{ log: ServiceLog | null } | null>(null);
  const catalog = useCatalog();
  const ids = biz === "all" ? activeBusinesses.map((b) => b.id) : [biz];
  const logs = useServiceLogs(ids, period.from, period.to, { employeeId: emp || undefined });

  useEffect(() => {
    if (wantsNew && canOperate && catalog.data) setSheet((s) => s ?? { log: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantsNew, canOperate, !!catalog.data]);

  const list = logs.data?.logs ?? [];
  const t = totalsOf(list);
  const ready = catalog.data && logs.data;

  return (
    <>
      <PageHeader
        title="Servicios"
        subtitle="Registro de servicios realizados"
        action={canOperate && catalog.data ? <Button size="sm" icon={<IconPlus size={18} />} onClick={() => setSheet({ log: null })}>Registrar</Button> : undefined}
      />
      {!canOperate && <Notice tone="info">Tu rol es de solo lectura: puedes consultar, pero no registrar servicios.</Notice>}

      <PeriodNav period={period} onChange={setPeriod} todayISO={today} kinds={["day", "week"]} />
      <div className="toolbar">
        {activeBusinesses.length > 1 && (
          <Segmented label="Negocio" value={biz} onChange={setBiz} options={[{ value: "all", label: "Ambos" }, ...activeBusinesses.map((b) => ({ value: b.id, label: b.name }))]} />
        )}
        {catalog.data && catalog.data.employees.length > 0 && (
          <Select aria-label="Empleado" className="input select toolbar-grow" value={emp} onChange={(e) => setEmp(e.target.value)}>
            <option value="">Todos los empleados</option>
            {catalog.data.employees.map((e) => <option key={e.id} value={e.id}>{e.display_name}</option>)}
          </Select>
        )}
      </div>

      {catalog.error || logs.error ? (
        <ErrorBlock message={(catalog.error || logs.error)!} onRetry={() => { void catalog.reload(); void logs.reload(); }} />
      ) : !ready ? (
        <LoadingBlock />
      ) : (
        <>
          <div className="metric-grid">
            <Kpi label="Servicios" value={t.services} empty={t.services === 0} />
            <Kpi label="Ingresos" value={formatMoney(t.revenueCents)} empty={t.services === 0} sub="Precio cobrado, sin propinas" />
            <Kpi label="Propinas" value={formatMoney(t.tipsCents)} empty={t.services === 0} />
          </div>

          {catalog.data!.serviceTypes.length === 0 && canManage && (
            <Notice tone="warning" title="Falta el catálogo de servicios" action={<Link className="btn btn-secondary btn-sm" href="/ajustes/servicios/">Configurar</Link>}>
              Registra los servicios y precios de cada negocio para capturar más rápido.
            </Notice>
          )}
          {catalog.data!.employees.length === 0 && canManage && (
            <Notice tone="warning" title="No hay empleados registrados" action={<Link className="btn btn-secondary btn-sm" href="/ajustes/empleados/">Agregar</Link>}>
              Sin empleados, los servicios quedan «sin asignar» y no hay productividad por persona.
            </Notice>
          )}

          <Section title={`${list.length} servicio${list.length === 1 ? "" : "s"}`} action={<Link className="btn btn-ghost btn-sm" href="/reportes/"><IconChart size={16} /> Reportes</Link>}>
            {list.length === 0 ? (
              <EmptyState icon={<IconChart />} title="Sin servicios registrados en este periodo">
                {canOperate ? "Usa «Registrar» cada vez que termines un servicio." : null}
              </EmptyState>
            ) : (
              <ServiceLogList logs={list} catalog={catalog.data!} clients={logs.data!.clients} onSelect={(l) => setSheet({ log: l })} withDate={period.kind !== "day"} showBusiness={biz === "all" && activeBusinesses.length > 1} />
            )}
          </Section>
          <ServiceLogSheet
            open={!!sheet}
            log={sheet?.log}
            catalog={catalog.data!}
            defaultBusinessId={biz !== "all" ? biz : undefined}
            defaultEmployeeId={emp || undefined}
            onClose={() => setSheet(null)}
            onSaved={() => void logs.reload()}
          />
        </>
      )}
    </>
  );
}

export default function ServiciosPage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <ServiciosContent />
    </Suspense>
  );
}
