"use client";

import Link from "next/link";
import { useSite } from "@/lib/site/SiteProvider";
import type { AdminSummary } from "@/lib/hooks/useAdminSummary";
import { logsBetween } from "@/lib/hooks/useAdminSummary";
import type { Catalog } from "@/lib/hooks/useCatalog";
import { employeeName } from "@/lib/hooks/useCatalog";
import { totalsOf, buildReport } from "@/lib/domain/reports";
import { formatMoney } from "@/lib/domain/money";
import { formatRelative } from "@/lib/domain/time";
import { BusinessMark } from "../layout/BusinessMark";
import { Card, EmptyState, Section } from "../ui/primitives";
import { IconChart } from "../ui/icons";
import { Kpi } from "./Kpi";
import { ServiceLogList } from "./ServiceLogList";

/** Indicadores administrativos de uno o varios negocios: hoy, semana y mes. */
export function AdminOverview({ summary, catalog, businessIds, compare }: { summary: AdminSummary; catalog: Catalog; businessIds: string[]; compare?: boolean }) {
  const { membership, businesses } = useSite();
  const tz = membership.timezone;
  const mine = summary.logs.filter((l) => businessIds.includes(l.business_id));
  const today = totalsOf(logsBetween(mine, summary.today, summary.today, tz));
  const week = totalsOf(logsBetween(mine, summary.week.from, summary.today, tz));
  const monthLogs = logsBetween(mine, summary.month.from, summary.today, tz);
  const month = totalsOf(monthLogs);
  const monthReport = buildReport({ logs: monthLogs, employees: catalog.employees, employeeHours: catalog.employeeHours, from: summary.month.from, to: summary.month.to, todayISO: summary.today, timeZone: tz });
  const top = monthReport.byEmployee.find((e) => e.employee_id);
  const bizList = businesses.filter((b) => businessIds.includes(b.id));

  return (
    <>
      <Section title="Hoy" description={`Actualizado ${formatRelative(summary.fetchedAt.toISOString())}`}>
        <div className="metric-grid">
          <Kpi label="Servicios hoy" value={today.services} empty={today.services === 0} />
          <Kpi label="Ingresos hoy" value={formatMoney(today.revenueCents)} empty={today.services === 0} sub={today.tipsCents ? `+ ${formatMoney(today.tipsCents)} de propinas` : undefined} />
          <Kpi label="Clientes atendidos hoy" value={today.uniqueClients} empty={today.services === 0} />
          <Kpi label="Ingresos de la semana" value={formatMoney(week.revenueCents)} empty={week.services === 0} sub={`${week.services} servicio(s)`} />
          <Kpi label="Ingresos del mes" value={formatMoney(month.revenueCents)} empty={month.services === 0} sub={`${month.services} servicio(s) · ticket ${formatMoney(month.avgTicketCents)}`} />
          <Kpi
            label="Mejor del mes"
            value={top ? employeeName(catalog.employees, top.employee_id) : "—"}
            empty={!top}
            sub={top ? `${formatMoney(top.revenueCents)} · ${top.services} servicio(s)` : "Sin servicios asignados a empleados"}
          />
        </div>
      </Section>

      {compare && bizList.length > 1 && (
        <Section title="Comparativo" action={<Link className="btn btn-ghost btn-sm" href="/reportes/"><IconChart size={16} /> Reportes</Link>}>
          <Card className="table-card">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Indicador</th>
                    {bizList.map((b) => <th key={b.id}><span className="th-biz"><BusinessMark name={b.name} color={b.accent_color} small /> {b.name}</span></th>)}
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const per = bizList.map((b) => {
                      const ls = mine.filter((l) => l.business_id === b.id);
                      return {
                        today: totalsOf(logsBetween(ls, summary.today, summary.today, tz)),
                        week: totalsOf(logsBetween(ls, summary.week.from, summary.today, tz)),
                        month: totalsOf(logsBetween(ls, summary.month.from, summary.today, tz)),
                      };
                    });
                    const rows: Array<[string, (i: number) => string]> = [
                      ["Servicios hoy", (i) => String(per[i]!.today.services)],
                      ["Ingresos hoy", (i) => formatMoney(per[i]!.today.revenueCents)],
                      ["Ingresos semana", (i) => formatMoney(per[i]!.week.revenueCents)],
                      ["Servicios mes", (i) => String(per[i]!.month.services)],
                      ["Ingresos mes", (i) => formatMoney(per[i]!.month.revenueCents)],
                      ["Ticket promedio mes", (i) => formatMoney(per[i]!.month.avgTicketCents)],
                      ["Propinas mes", (i) => formatMoney(per[i]!.month.tipsCents)],
                    ];
                    return rows.map(([label, f]) => (
                      <tr key={label}>
                        <td>{label}</td>
                        {bizList.map((b, i) => <td key={b.id} className="num">{f(i)}</td>)}
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </Card>
        </Section>
      )}

      <Section title="Últimos servicios" action={<Link className="btn btn-ghost btn-sm" href="/servicios/">Ver todos</Link>}>
        {mine.length === 0 ? (
          <EmptyState icon={<IconChart />} title="Aún no hay servicios registrados este mes">
            Los indicadores se llenan al registrar servicios en «Servicios». No se muestran datos de ejemplo.
          </EmptyState>
        ) : (
          <ServiceLogList logs={mine.slice(0, 6)} catalog={catalog} clients={summary.clients} withDate showBusiness={businessIds.length > 1} />
        )}
      </Section>
    </>
  );
}
