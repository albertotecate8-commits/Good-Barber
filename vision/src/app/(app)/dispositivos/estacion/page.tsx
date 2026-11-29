"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useSite } from "@/lib/site/SiteProvider";
import { useAsync, useNow } from "@/lib/hooks/useAsync";
import { useExampleMode } from "@/lib/hooks/useExample";
import { fetchHours, fetchOccupancyDay, fetchStations, updateStation } from "@/lib/data/queries";
import { localDateISO, localParts, formatClock } from "@/lib/domain/time";
import { friendlyError } from "@/lib/domain/errors";
import { STATION_KIND_LABELS } from "@/lib/domain/types";
import { DayArc } from "@/components/devices/DayArc";
import { ExampleBanner } from "@/components/devices/ExampleBanner";
import { useToast } from "@/components/ui/Toast";
import { EmptyState, ErrorBlock, LoadingBlock, Notice } from "@/components/ui/primitives";
import { IconCheck, IconChevronLeft, IconClock, IconMoon, IconReset, IconX, IconChart } from "@/components/ui/icons";

const GRACE_DEFAULT = 15;
const EXAMPLE_OCCUPANCY: Record<string, number> = { "Silla 1": 0.74, "Silla 2": 0.56, "Mesa 1": 0.41, "Mesa 2": 0.63 };

function pct(v: number, min: number, max: number) {
  return `${((v - min) / (max - min)) * 100}%`;
}

function Controlador({ id }: { id: string }) {
  const { businesses, membership, canManage } = useSite();
  const router = useRouter();
  const example = useExampleMode();
  const toast = useToast();
  const now = useNow(60_000);
  const tz = membership.timezone;
  const today = localDateISO(now, tz);
  const data = useAsync(async () => {
    const stations = await fetchStations(businesses.map((b) => b.id));
    const station = stations.find((s) => s.id === id) ?? null;
    if (!station) return null;
    const [hours, occ] = await Promise.all([fetchHours([station.business_id]), fetchOccupancyDay([station.id], localDateISO(new Date(), tz))]);
    return { station, hours, occ };
  }, [id, tz]);

  const [dwell, setDwell] = useState(60);
  const [grace, setGrace] = useState(GRACE_DEFAULT);
  const [saving, setSaving] = useState(false);
  const station = data.data?.station;
  const business = station ? businesses.find((b) => b.id === station.business_id) : undefined;
  const baseDwell = business?.default_dwell_seconds ?? 60;

  useEffect(() => {
    if (!station) return;
    setDwell(station.dwell_threshold_seconds ?? baseDwell);
    setGrace(station.release_grace_seconds);
  }, [station, baseDwell]);

  if (data.error) return <ErrorBlock message={data.error} onRetry={() => void data.reload()} />;
  if (data.data === undefined) return <LoadingBlock />;
  if (!station || !business) return <EmptyState title="Estación no encontrada" action={<Link className="btn btn-secondary" href="/dispositivos/">Ver dispositivos</Link>} />;

  const customized = station.dwell_threshold_seconds !== null || station.release_grace_seconds !== GRACE_DEFAULT;
  const dirty = dwell !== (station.dwell_threshold_seconds ?? baseDwell) || grace !== station.release_grace_seconds;

  const weekday = localParts(now, tz).weekday;
  const todayRow = data.data!.hours.find((h) => h.weekday === weekday);
  const opensAt = todayRow && !todayRow.is_closed ? todayRow.opens_at : null;
  const closesAt = todayRow && !todayRow.is_closed ? todayRow.closes_at : null;
  const p = localParts(now, tz);
  const nowMin = p.hour * 60 + p.minute;
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const night = !business.hours_confirmed ? null : !opensAt || !closesAt ? true : nowMin < toMin(opensAt) || nowMin >= toMin(closesAt);

  const occRow = data.data!.occ[0];
  const occ = example ? EXAMPLE_OCCUPANCY[station.name] ?? 0.5 : occRow && occRow.observed_seconds > 0 ? occRow.occupied_seconds / occRow.observed_seconds : null;

  async function apply() {
    setSaving(true);
    try {
      await updateStation(station!.id, { dwell_threshold_seconds: dwell === baseDwell ? null : dwell, release_grace_seconds: grace });
      toast.success(`Ajustes de ${station!.name} aplicados.`);
      await data.reload();
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  const close = () => router.push(example ? "/dispositivos/?ejemplo=1" : "/dispositivos/");

  return (
    <>
      {example && <ExampleBanner realHref={`/dispositivos/estacion/?id=${station.id}`} />}
      <div className="ios-top-center">
        <button type="button" className="round-btn" aria-label="Volver" onClick={() => router.back()}><IconChevronLeft size={20} /></button>
        <h1>Controlador</h1>
        <button type="button" className="round-btn" aria-label="Cerrar" onClick={close}><IconX size={18} /></button>
      </div>

      <div className="ctl-head">
        <div>
          <h2>{station.name}</h2>
          <small>{business.name} · {STATION_KIND_LABELS[station.kind]} · {customized ? "Personalizado" : "Predeterminado"}</small>
        </div>
        <button
          type="button"
          className="round-btn"
          aria-label="Volver a los valores predeterminados"
          title="Valores predeterminados"
          disabled={!canManage || example}
          onClick={() => { setDwell(baseDwell); setGrace(GRACE_DEFAULT); }}
        >
          <IconReset size={18} />
        </button>
      </div>

      <div className="ctl-row">
        <div className="ctl-row-head">
          <strong>Ocupación de hoy</strong>
          <span className="ctl-state">{occ === null ? "Sin datos aún" : `${Math.round(occ * 100)} %`}<span className="ctl-chip"><IconChart size={18} /></span></span>
        </div>
        <p className="ctl-sub">{occ === null ? "La medirá la cámara cuando esté conectada (Fase 2)." : "Tiempo ocupada ÷ tiempo observado por la cámara."}</p>
        <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={occ === null ? 0 : Math.round(occ * 100)} aria-label="Ocupación de hoy"><span style={{ width: `${occ === null ? 0 : occ * 100}%` }} /></div>
      </div>

      <div className="ctl-row">
        <div className="ctl-row-head">
          <strong>Permanencia mínima</strong>
          <span className="ctl-state">{dwell} s<span className="ctl-chip"><IconClock size={18} /></span></span>
        </div>
        <p className="ctl-sub">Tiempo que alguien debe estar en la zona para contar la estación como ocupada (predeterminado del negocio: {baseDwell} s).</p>
        <input className="range" type="range" min={5} max={600} step={5} value={dwell} style={{ ["--pct" as string]: pct(dwell, 5, 600) }} disabled={!canManage || example} aria-label="Permanencia mínima en segundos" onChange={(e) => setDwell(Number(e.target.value))} />
      </div>

      <div className="ctl-row">
        <div className="ctl-row-head">
          <strong>Tolerancia de salida</strong>
          <span className="ctl-state">{grace} s<span className="ctl-chip"><IconReset size={18} /></span></span>
        </div>
        <p className="ctl-sub">Segundos sin presencia antes de marcarla libre (evita cortes cuando alguien se mueve).</p>
        <input className="range" type="range" min={0} max={120} step={1} value={grace} style={{ ["--pct" as string]: pct(grace, 0, 120) }} disabled={!canManage || example} aria-label="Tolerancia de salida en segundos" onChange={(e) => setGrace(Number(e.target.value))} />
      </div>

      <div className="ctl-row">
        <div className="ctl-row-head">
          <strong>Modo nocturno</strong>
          <span className="ctl-state">{night === null ? "Horario sin confirmar" : night ? "On" : "Off"}<span className="ctl-chip ctl-chip-plain"><IconMoon size={18} /></span></span>
        </div>
        <p className="ctl-sub">
          {night === null
            ? `Confirma el horario de ${business.name} para activar el modo nocturno.`
            : opensAt && closesAt
              ? `Automático: se activa al cerrar (${formatClock(closesAt)}) y se apaga al abrir (${formatClock(opensAt)}).`
              : "Hoy el negocio está cerrado: modo nocturno todo el día."}{" "}
          <Link href="/ajustes/horarios/">Horarios</Link>
        </p>
        <div className="arc-wrap"><DayArc opensAt={business.hours_confirmed ? opensAt : null} closesAt={business.hours_confirmed ? closesAt : null} nowMinutes={nowMin} /></div>
        <div className="arc-legend"><span><i style={{ background: "#f2b47c" }} />Abierto</span><span><i style={{ background: "#2f80ed" }} />Modo nocturno</span><span>● Ahora</span></div>
      </div>

      {!canManage && !example && <Notice tone="info">Tu rol puede consultar, pero no cambiar estos ajustes.</Notice>}
      <button type="button" className="apply-btn" disabled={!canManage || example || !dirty || saving} onClick={() => void apply()}>
        <span className="apply-ico"><IconCheck size={20} /></span>
        <span className="apply-txt">{saving ? "Aplicando…" : "Aplicar ajustes"}</span>
        <span className="apply-ico"><IconCheck size={20} /></span>
      </button>
      <p className="field-hint" style={{ textAlign: "center", marginTop: 8 }}>Los ajustes de detección se usarán cuando la cámara envíe video (Fase 2).</p>
    </>
  );
}

function Content() {
  const id = useSearchParams().get("id");
  return id ? <Controlador key={id} id={id} /> : <EmptyState title="Falta la estación" />;
}

export default function EstacionPage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <Content />
    </Suspense>
  );
}
