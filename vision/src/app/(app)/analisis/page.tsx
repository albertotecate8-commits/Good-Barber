"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { useSite } from "@/lib/site/SiteProvider";
import { useAsync, useNow } from "@/lib/hooks/useAsync";
import { useExampleMode } from "@/lib/hooks/useExample";
import { fetchServiceLogs, fetchStations } from "@/lib/data/queries";
import { localDateISO } from "@/lib/domain/time";
import { periodContaining, periodRangeUTC, shiftPeriod, type Period, type PeriodKind } from "@/lib/domain/period";
import type { ServiceLog, Station } from "@/lib/domain/types";
import { ChairArt, TableArt } from "@/components/devices/Art";
import { ExampleBanner } from "@/components/devices/ExampleBanner";
import { DataBadge } from "@/components/ui/DataBadge";
import { ErrorBlock, LoadingBlock } from "@/components/ui/primitives";
import { IconChevronLeft, IconDots, IconUsers } from "@/components/ui/icons";

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const DAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const KIND_LABEL: Record<PeriodKind, string> = { day: "Diario", week: "Semanal", month: "Mensual" };
const PREV_LABEL: Record<PeriodKind, string> = { day: "ayer a esta hora", week: "la semana pasada a estas alturas", month: "el mes pasado a estas alturas" };
const EXAMPLE_SERIES = [148, 121, 176, 163, 171];
const EXAMPLE_STATIONS: Record<string, number> = { "Silla 1": 64, "Silla 2": 51, "Mesa 1": 29, "Mesa 2": 27 };

function label(p: Period): string {
  const [, m, d] = p.from.split("-").map(Number) as [number, number, number];
  if (p.kind === "month") return MONTHS[m - 1]!;
  if (p.kind === "week") return `${d} ${MONTHS[m - 1]!.toLowerCase()}`;
  const wd = new Date(`${p.from}T12:00:00Z`).getUTCDay();
  return `${DAYS[wd]} ${d}`;
}

function Analisis() {
  const { membership, activeBusinesses } = useSite();
  const router = useRouter();
  const example = useExampleMode();
  const tz = membership.timezone;
  const now = useNow(60_000);
  const today = localDateISO(now, tz);
  const [kind, setKind] = useState<PeriodKind>("month");
  const [biz, setBiz] = useState("all");
  const [menu, setMenu] = useState(false);
  const ids = biz === "all" ? activeBusinesses.map((b) => b.id) : [biz];

  const periods = useMemo(() => {
    const cur = periodContaining(kind, today);
    const list = [cur];
    for (let i = 0; i < 4; i++) list.unshift(shiftPeriod(list[0]!, -1));
    return list;
  }, [kind, today]);

  const key = [ids.join(","), kind, today].join("|");
  const data = useAsync(async () => {
    const { start, end } = periodRangeUTC({ from: periods[0]!.from, to: periods[4]!.to }, tz);
    const [logs, stations] = await Promise.all([
      fetchServiceLogs({ businessIds: ids, startISO: start.toISOString(), endISO: end.toISOString() }),
      fetchStations(ids),
    ]);
    const order = (bid: string) => activeBusinesses.find((b) => b.id === bid)?.sort_order ?? 0;
    return { key, logs, stations: stations.filter((s) => s.active).sort((a, b) => order(a.business_id) - order(b.business_id) || a.sort_order - b.sort_order) };
  }, [key]);
  const ready = data.data && data.data.key === key ? data.data : undefined;

  const view = useMemo(() => {
    if (!ready) return null;
    const ranges = periods.map((p) => periodRangeUTC(p, tz));
    const inRange = (l: ServiceLog, r: { start: Date; end: Date }) => {
      const t = new Date(l.started_at).getTime();
      return t >= r.start.getTime() && t < r.end.getTime();
    };
    const series = example ? EXAMPLE_SERIES : ranges.map((r) => ready.logs.filter((l) => inRange(l, r)).length);
    const cur = ranges[4]!;
    const prev = ranges[3]!;
    const elapsed = Math.min(now.getTime(), cur.end.getTime()) - cur.start.getTime();
    const prevToDate = example ? 158 : ready.logs.filter((l) => inRange(l, { start: prev.start, end: new Date(prev.start.getTime() + elapsed) })).length;
    const current = series[4]!;
    const delta = prevToDate > 0 ? Math.round(((current - prevToDate) / prevToDate) * 100) : null;
    const curLogs = ready.logs.filter((l) => inRange(l, cur));
    const perStation = ready.stations.map((s: Station) => ({ s, n: example ? EXAMPLE_STATIONS[s.name] ?? 0 : curLogs.filter((l) => l.station_id === s.id).length }));
    const withoutStation = example ? 0 : curLogs.filter((l) => !l.station_id).length;
    return { series, current, prevToDate, delta, perStation, withoutStation };
  }, [ready, periods, tz, now, example]);

  const max = view ? Math.max(1, ...view.series) : 1;
  const bizName = (id: string) => activeBusinesses.find((b) => b.id === id)?.name ?? "";

  return (
    <>
      {example && <ExampleBanner realHref="/analisis/" />}
      <div className="ios-top">
        <button type="button" className="round-btn" aria-label="Volver" onClick={() => router.back()}><IconChevronLeft size={20} /></button>
        <div style={{ position: "relative" }}>
          <button type="button" className="round-btn" aria-label="Más opciones" aria-expanded={menu} onClick={() => setMenu((v) => !v)}><IconDots size={20} /></button>
          {menu && (
            <div className="card" style={{ position: "absolute", right: 0, top: 52, zIndex: 20, width: 230, padding: 8 }}>
              <Link className="list-row list-link" href="/reportes/">Reportes completos y CSV</Link>
              <Link className="list-row list-link" href={example ? "/analisis/" : "/analisis/?ejemplo=1"}>{example ? "Ver datos reales" : "Ver ejemplo del diseño"}</Link>
            </div>
          )}
        </div>
      </div>
      <div className="ios-top" style={{ alignItems: "flex-end" }}>
        <h1>Análisis del<br />negocio</h1>
        <select className="select-pill" aria-label="Periodo" value={kind} onChange={(e) => setKind(e.target.value as PeriodKind)}>
          {(["day", "week", "month"] as PeriodKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
        </select>
      </div>
      {activeBusinesses.length > 1 && (
        <div className="pills" role="group" aria-label="Negocio">
          {[{ id: "all", name: "Ambos" }, ...activeBusinesses].map((b) => (
            <button key={b.id} type="button" className="pill" aria-pressed={biz === b.id} onClick={() => setBiz(b.id)}>{b.name}</button>
          ))}
        </div>
      )}

      {data.error ? (
        <ErrorBlock message={data.error} onRetry={() => void data.reload()} />
      ) : !view ? (
        <LoadingBlock />
      ) : (
        <>
          <section className="hero-card" aria-label="Clientes atendidos">
            <div className="hero-row">
              <div>
                <div className="hero-num">{view.current}<small>clientes</small></div>
              </div>
              <span className="hero-icon"><IconUsers size={20} /></span>
            </div>
            <div className="hero-cmp">
              {view.current === 0 && view.prevToDate === 0 ? (
                <span>Sin datos aún en este periodo</span>
              ) : view.delta === null ? (
                <span>Sin datos de {PREV_LABEL[kind]} para comparar</span>
              ) : (
                <>
                  <span>{view.delta >= 0 ? "Más" : "Menos"} que {PREV_LABEL[kind]}</span>
                  <span className="delta-chip">{Math.abs(view.delta)}%</span>
                </>
              )}
              {!example && <DataBadge quality={view.current === 0 ? "no_data" : "manual"} />}
            </div>
            <div className="bars" role="img" aria-label={periods.map((p, i) => `${label(p)}: ${view.series[i]} clientes`).join("; ")}>
              {periods.map((p, i) => {
                const v = view.series[i]!;
                const isNow = i === 4;
                return (
                  <div key={p.from} className={isNow ? "bar-col now" : "bar-col"} title={`${label(p)}: ${v} clientes`}>
                    <span className="bar-val">{v}</span>
                    <div className={isNow ? "bar bar-now" : "bar"} style={{ height: `${Math.max(3, (v / max) * 100)}%` }} />
                    <span className="bar-lbl">{label(p)}</span>
                  </div>
                );
              })}
            </div>
            <p className="field-hint" style={{ marginTop: 10 }}>
              Clientes = servicios registrados (captura manual). La barra azul es el periodo actual, hasta hoy.
            </p>
          </section>

          <section className="use-card" aria-label="Uso por estación">
            <h2>Uso por estación ({view.perStation.length})</h2>
            {view.perStation.map(({ s, n }) => (
              <div className="use-row" key={s.id}>
                <span className="use-ico">{s.kind === "mesa" ? <TableArt size={30} /> : <ChairArt size={30} />}</span>
                <div className="use-main">
                  <strong>{s.name}</strong>
                  <small>{bizName(s.business_id)}</small>
                </div>
                <span className="use-val">{n}<small>clientes</small></span>
              </div>
            ))}
            {view.perStation.every((x) => x.n === 0) && (
              <p className="field-hint" style={{ margin: "10px 4px 0" }}>
                Sin datos aún. Elige la estación al registrar cada servicio (Inicio → Servicio) y aquí verás cuántos clientes atendió cada una.
                {view.withoutStation > 0 && ` Hay ${view.withoutStation} servicio(s) sin estación en este periodo.`}
              </p>
            )}
          </section>
        </>
      )}
    </>
  );
}

export default function AnalisisPage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <Analisis />
    </Suspense>
  );
}
