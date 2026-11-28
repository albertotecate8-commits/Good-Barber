"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSite } from "@/lib/site/SiteProvider";
import { useAsync, useNow } from "@/lib/hooks/useAsync";
import { useCatalog, employeeName, serviceName } from "@/lib/hooks/useCatalog";
import { useServiceLogs } from "@/lib/hooks/useServiceLogs";
import { countNewClients } from "@/lib/data/queries";
import { localDateISO, formatDuration, formatHour } from "@/lib/domain/time";
import { describePeriod, periodContaining, periodRangeUTC, type Period } from "@/lib/domain/period";
import { buildReport, toCSV } from "@/lib/domain/reports";
import { formatMoney, centsToInput } from "@/lib/domain/money";
import { PAYMENT_LABELS } from "@/lib/domain/types";
import { PeriodNav } from "@/components/admin/PeriodNav";
import { BarList, Columns, Kpi } from "@/components/admin/Kpi";
import { BusinessMark } from "@/components/layout/BusinessMark";
import { DataBadge } from "@/components/ui/DataBadge";
import { Button, Card, EmptyState, ErrorBlock, LoadingBlock, Notice, PageHeader, Section, Segmented, Select } from "@/components/ui/primitives";
import { IconChart } from "@/components/ui/icons";

const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 100)} %`);
const shortDay = (iso: string) => String(Number(iso.slice(8, 10)));

function download(name: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ReportesContent() {
  const initialEmp = useSearchParams().get("e") ?? "";
  const { membership, activeBusinesses, businesses } = useSite();
  const tz = membership.timezone;
  const now = useNow();
  const today = localDateISO(now, tz);
  const [period, setPeriod] = useState<Period>(() => periodContaining("month", today));
  const [biz, setBiz] = useState("all");
  const [emp, setEmp] = useState(initialEmp);
  const catalog = useCatalog();
  const ids = biz === "all" ? activeBusinesses.map((b) => b.id) : [biz];
  const logs = useServiceLogs(ids, period.from, period.to, { employeeId: emp || undefined });
  const newClients = useAsync(() => {
    const r = periodRangeUTC(period, tz);
    return countNewClients(membership.site_id, r.start.toISOString(), r.end.toISOString());
  }, [period.from, period.to, membership.site_id, tz]);

  const report = useMemo(() => {
    if (!logs.data || !catalog.data) return null;
    return buildReport({ logs: logs.data.logs, employees: catalog.data.employees, employeeHours: catalog.data.employeeHours, from: period.from, to: period.to, todayISO: today, timeZone: tz });
  }, [logs.data, catalog.data, period.from, period.to, today, tz]);

  const bizName = (id: string) => businesses.find((b) => b.id === id)?.name ?? "—";
  const bizColor = (id: string) => businesses.find((b) => b.id === id)?.accent_color;

  function exportCSV() {
    if (!logs.data || !catalog.data) return;
    const f = new Intl.DateTimeFormat("es-MX", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const csv = toCSV(
      ["Fecha y hora", "Negocio", "Servicio", "Empleado", "Cliente", "Duración (min)", "Precio", "Propina", "Forma de pago", "Notas"],
      logs.data.logs
        .slice()
        .reverse()
        .map((l) => [
          f.format(new Date(l.started_at)),
          bizName(l.business_id),
          serviceName(catalog.data!.serviceTypes, l.service_type_id),
          employeeName(catalog.data!.employees, l.employee_id),
          l.client_id ? logs.data!.clients.get(l.client_id)?.full_name ?? "" : "",
          l.duration_seconds ? Math.round(l.duration_seconds / 60) : null,
          centsToInput(l.price_cents),
          centsToInput(l.tip_cents),
          l.payment_method ? PAYMENT_LABELS[l.payment_method] : "",
          l.notes,
        ]),
    );
    download(`servicios_${period.from}_${period.to}.csv`, csv);
  }

  const t = report?.totals;
  const empty = !t || t.services === 0;

  return (
    <>
      <PageHeader title="Reportes" subtitle="Calculados con los servicios registrados" action={report && !empty ? <Button variant="secondary" size="sm" onClick={exportCSV}>Exportar CSV</Button> : undefined} />
      <PeriodNav period={period} onChange={setPeriod} todayISO={today} />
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

      {logs.error || catalog.error ? (
        <ErrorBlock message={(logs.error || catalog.error)!} onRetry={() => { void logs.reload(); void catalog.reload(); }} />
      ) : !report || !t ? (
        <LoadingBlock />
      ) : (
        <>
          <div className="metric-grid">
            <Kpi label="Servicios" value={t.services} empty={empty} />
            <Kpi label="Ingresos" value={formatMoney(t.revenueCents)} empty={empty} sub="Precio cobrado, sin propinas" />
            <Kpi label="Ticket promedio" value={formatMoney(t.avgTicketCents)} empty={t.avgTicketCents === null} />
            <Kpi label="Propinas" value={formatMoney(t.tipsCents)} empty={empty} />
            <Kpi label="Clientes atendidos" value={t.uniqueClients} empty={empty} sub={t.withoutClient ? `${t.withoutClient} servicio(s) sin cliente registrado` : undefined} />
            <Kpi label="Clientes nuevos" value={newClients.data ?? "—"} empty={newClients.data === undefined || newClients.data === 0} sub="Dados de alta en el periodo" />
          </div>

          {empty ? (
            <Section title={describePeriod(period, today)}>
              <EmptyState icon={<IconChart />} title="No hay servicios registrados en este periodo">
                Los reportes se calculan solo con servicios capturados en «Servicios». No se muestran cifras estimadas ni de ejemplo.
              </EmptyState>
            </Section>
          ) : (
            <>
              {period.kind !== "day" && (
                <Section title="Ingresos por día">
                  <Card>
                    <Columns rows={report.byDay.map((d) => ({ key: d.date, label: report.byDay.length > 10 && ![1, 5, 10, 15, 20, 25, 30].includes(Number(d.date.slice(8, 10))) ? "" : shortDay(d.date), value: d.revenueCents }))} format={formatMoney} highlight={today} />
                  </Card>
                </Section>
              )}

              <div className="grid-2">
                {biz === "all" && activeBusinesses.length > 1 && (
                  <Section title="Comparativo por negocio">
                    <Card className="table-card">
                      <div className="table-scroll">
                        <table className="data-table">
                          <thead><tr><th>Negocio</th><th>Servicios</th><th>Ingresos</th><th>Ticket</th><th>Propinas</th></tr></thead>
                          <tbody>
                            {activeBusinesses.map((b) => {
                              const g = report.byBusiness.find((x) => x.key === b.id);
                              return (
                                <tr key={b.id}>
                                  <td><span className="th-biz"><BusinessMark name={b.name} color={b.accent_color} small /> {b.name}</span></td>
                                  <td className="num">{g?.services ?? 0}</td>
                                  <td className="num">{formatMoney(g?.revenueCents ?? 0)}</td>
                                  <td className="num">{g && g.services ? formatMoney(Math.round(g.revenueCents / g.services)) : "—"}</td>
                                  <td className="num">{formatMoney(g?.tipsCents ?? 0)}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </Card>
                  </Section>
                )}

                <Section title="Servicios más vendidos">
                  <Card>
                    <BarList rows={report.byService.slice(0, 8).map((s) => ({ key: s.key ?? "none", label: `${serviceName(catalog.data!.serviceTypes, s.key)} (${s.services})`, value: s.revenueCents }))} format={formatMoney} />
                  </Card>
                </Section>

                <Section title="Formas de pago">
                  <Card>
                    <BarList rows={report.byPayment.map((p) => ({ key: p.key ?? "none", label: `${p.key ? PAYMENT_LABELS[p.key] : "Sin registrar"} (${p.services})`, value: p.revenueCents + p.tipsCents }))} format={formatMoney} />
                    <p className="field-hint" style={{ marginTop: 8 }}>Incluye propinas: es el dinero recibido por cada medio.</p>
                  </Card>
                </Section>

                <Section title="Servicios por hora del día">
                  <Card>
                    <Columns rows={report.byHour.map((v, h) => ({ key: String(h), label: h % 3 === 0 ? formatHour(h).replace(" a. m.", "a").replace(" p. m.", "p") : "", value: v })).slice(7, 23)} format={(v) => `${v} servicio(s)`} />
                  </Card>
                </Section>
              </div>

              <Section title="Productividad e ingresos por empleado" description="Horas trabajadas = suma de la duración registrada de los servicios. Ocupación = horas trabajadas ÷ horas de su horario (solo días transcurridos).">
                <Card className="table-card">
                  <div className="table-scroll">
                    <table className="data-table">
                      <thead>
                        <tr><th>Empleado</th><th>Servicios</th><th>Ingresos</th><th>Comisión</th><th>Propinas</th><th>Duración prom.</th><th>Horas trab.</th><th>Horas horario</th><th>Ocupación</th><th>Ingreso / hora</th></tr>
                      </thead>
                      <tbody>
                        {report.byEmployee.map((r) => {
                          const e = catalog.data!.employees.find((x) => x.id === r.employee_id);
                          return (
                            <tr key={r.employee_id ?? "none"}>
                              <td>
                                {employeeName(catalog.data!.employees, r.employee_id)}
                                {e?.business_id && biz === "all" && <small className="muted"> · {bizName(e.business_id)}</small>}
                              </td>
                              <td className="num">{r.services}</td>
                              <td className="num">{formatMoney(r.revenueCents)}</td>
                              <td className="num">{r.commissionCents === null ? "—" : `${formatMoney(r.commissionCents)}`}{e?.commission_percent != null && <small className="muted"> ({e.commission_percent} %)</small>}</td>
                              <td className="num">{formatMoney(r.tipsCents)}</td>
                              <td className="num">{r.avgDurationSeconds ? formatDuration(r.avgDurationSeconds) : "—"}</td>
                              <td className="num">{r.workedSeconds ? formatDuration(r.workedSeconds) : "—"}</td>
                              <td className="num">{r.scheduledSeconds === null ? "Sin horario" : formatDuration(r.scheduledSeconds)}</td>
                              <td className="num">{pct(r.utilization)}</td>
                              <td className="num">{formatMoney(r.revenuePerHourCents)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td>Total</td>
                          <td className="num">{t.services}</td>
                          <td className="num">{formatMoney(t.revenueCents)}</td>
                          <td className="num">{formatMoney(report.byEmployee.reduce((s, r) => s + (r.commissionCents ?? 0), 0))}</td>
                          <td className="num">{formatMoney(t.tipsCents)}</td>
                          <td className="num" colSpan={5}></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </Card>
                <div className="badges" style={{ marginTop: 8 }}><DataBadge quality="manual" /><small className="muted">Datos capturados por el personal; el conteo automático con cámaras es parte de la Fase 2.</small></div>
              </Section>
              {report.byEmployee.some((r) => r.employee_id === null) && (
                <Notice tone="info">Hay servicios «Sin asignar»: edítalos en Servicios para atribuirlos a un empleado.</Notice>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}

export default function ReportesPage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <ReportesContent />
    </Suspense>
  );
}
