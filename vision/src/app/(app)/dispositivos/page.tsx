"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSite } from "@/lib/site/SiteProvider";
import { useAsync, useRefreshWhileVisible } from "@/lib/hooks/useAsync";
import { useExampleMode } from "@/lib/hooks/useExample";
import { fetchCameras, fetchStationLive, fetchStations, updateCamera } from "@/lib/data/queries";
import { friendlyError } from "@/lib/domain/errors";
import type { CameraOverview, Station, StationLiveState } from "@/lib/domain/types";
import { CameraArt, ChairArt, TableArt } from "@/components/devices/Art";
import { ExampleBanner } from "@/components/devices/ExampleBanner";
import { useToast } from "@/components/ui/Toast";
import { ErrorBlock, LoadingBlock, Notice, TextInput } from "@/components/ui/primitives";
import { IconPlus, IconSearch } from "@/components/ui/icons";

function cameraState(c: CameraOverview, example: boolean): { label: string; cls: string } {
  if (example) return { label: "En línea", cls: "state-free" };
  if (c.health_status === "online") return { label: "En línea", cls: "state-free" };
  if (c.health_status === "offline" || c.health_status === "error") return { label: "Desconectada", cls: "state-off" };
  return { label: "Sin conexión al sistema", cls: "" };
}

const EXAMPLE_STATES: Record<string, StationLiveState["state"]> = { "Silla 1": "occupied", "Silla 2": "free", "Mesa 1": "free", "Mesa 2": "occupied" };

function stationState(s: Station, live: StationLiveState[], example: boolean): { label: string; cls: string } {
  const st = example ? EXAMPLE_STATES[s.name] ?? "free" : live.find((l) => l.station_id === s.id)?.state;
  if (st === "occupied") return { label: "Ocupada", cls: "state-busy" };
  if (st === "free") return { label: "Libre", cls: "state-free" };
  return { label: "Sin datos aún", cls: "" };
}

function Dispositivos() {
  const { businesses, activeBusinesses, canManage } = useSite();
  const example = useExampleMode();
  const toast = useToast();
  const [filter, setFilter] = useState<string>("all");
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const ids = businesses.map((b) => b.id);
  const data = useAsync(async () => {
    const [cameras, stations] = await Promise.all([fetchCameras(ids), fetchStations(ids)]);
    const live = await fetchStationLive(stations.map((s) => s.id));
    const order = (bid: string) => businesses.find((b) => b.id === bid)?.sort_order ?? 0;
    const sorted = stations.filter((s) => s.active).sort((a, b) => order(a.business_id) - order(b.business_id) || a.sort_order - b.sort_order);
    const cams = cameras.filter((c) => c.active).sort((a, b) => order(a.business_id) - order(b.business_id));
    return { cameras: cams, stations: sorted, live };
  }, [ids.join(",")]);
  useRefreshWhileVisible(() => void data.reload(), 30_000);

  const bizName = (id: string) => businesses.find((b) => b.id === id)?.name ?? "";
  const match = (name: string, businessId: string) =>
    (filter === "all" || businessId === filter) && (!q.trim() || `${name} ${bizName(businessId)}`.toLowerCase().includes(q.trim().toLowerCase()));

  async function toggleAnalysis(c: CameraOverview) {
    setBusy(c.id);
    try {
      await updateCamera(c.id, { analysis_enabled: !c.analysis_enabled });
      toast.success(!c.analysis_enabled ? `Análisis activado para ${c.name}.` : `Análisis desactivado para ${c.name}.`);
      await data.reload();
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      {example && <ExampleBanner realHref="/dispositivos/" />}
      <div className="ios-top">
        <h1>Mis Cámaras</h1>
        <button type="button" className="round-btn" aria-label="Buscar" aria-pressed={searching} onClick={() => { setSearching((v) => !v); setQ(""); }}>
          <IconSearch size={20} />
        </button>
      </div>
      {searching && (
        <div className="search-box">
          <TextInput type="search" autoFocus aria-label="Buscar cámara o estación" placeholder="Buscar cámara o estación" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      )}
      <div className="pills" role="group" aria-label="Filtrar por negocio">
        {[{ id: "all", name: "Todos" }, ...activeBusinesses].map((b) => (
          <button key={b.id} type="button" className="pill" aria-pressed={filter === b.id} onClick={() => setFilter(b.id)}>{b.name}</button>
        ))}
      </div>

      {data.error ? (
        <ErrorBlock message={data.error} onRetry={() => void data.reload()} />
      ) : !data.data ? (
        <LoadingBlock />
      ) : (
        <>
          <div className="dev-grid">
            {canManage && !example && (
              <Link href="/ajustes/camaras/" className="dev-card dev-add">
                <span className="dev-plus"><IconPlus size={22} /></span>
                Agregar cámara
              </Link>
            )}
            {data.data.cameras.filter((c) => match(c.name, c.business_id)).map((c) => {
              const st = cameraState(c, example);
              return (
                <div key={c.id} className="dev-card">
                  <h3>{c.name}</h3>
                  <span className="dev-sub">{c.model.replace("TP-Link ", "")}</span>
                  <div className="dev-art"><CameraArt size={78} /></div>
                  <span className={`state-dot ${st.cls}`}>{st.label}</span>
                  <div className="dev-foot">
                    <span>Análisis</span>
                    <button
                      type="button"
                      role="switch"
                      className="mini-switch"
                      aria-checked={c.analysis_enabled}
                      aria-label={`Análisis de ${c.name}`}
                      disabled={!canManage || example || busy === c.id}
                      onClick={() => void toggleAnalysis(c)}
                    />
                  </div>
                </div>
              );
            })}
            {data.data.stations.filter((s) => match(s.name, s.business_id)).map((s) => {
              const st = stationState(s, data.data!.live, example);
              return (
                <Link key={s.id} href={`/dispositivos/estacion/?id=${s.id}${example ? "&ejemplo=1" : ""}`} className="dev-card">
                  <h3>{s.name}</h3>
                  <span className="dev-sub">{bizName(s.business_id)}</span>
                  <div className="dev-art">{s.kind === "mesa" ? <TableArt size={74} /> : <ChairArt size={74} />}</div>
                  <span className={`state-dot ${st.cls}`}>{st.label}</span>
                </Link>
              );
            })}
          </div>
          {!example && (
            <Notice tone="info">
              Las cámaras todavía no envían video al sistema (Fase 2): por eso dicen «Sin conexión al sistema» y las estaciones «Sin datos aún».
              El interruptor «Análisis» guarda si quieres que el sistema analice esa cámara cuando esté conectada. <Link href="/dispositivos/?ejemplo=1">Ver ejemplo</Link>
            </Notice>
          )}
        </>
      )}
    </>
  );
}

export default function DispositivosPage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <Dispositivos />
    </Suspense>
  );
}
