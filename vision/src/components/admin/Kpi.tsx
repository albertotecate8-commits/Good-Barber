import type { ReactNode } from "react";
import { DataBadge } from "../ui/DataBadge";

/** Indicador administrativo: los datos vienen de capturas MANUALES. */
export function Kpi({ label, value, sub, empty }: { label: string; value: ReactNode; sub?: ReactNode; empty?: boolean }) {
  return (
    <div className="metric kpi">
      <span className="metric-label">{label}</span>
      <div className={empty ? "metric-value metric-value-empty" : "metric-value"}>{value}</div>
      <div className="metric-foot">
        <DataBadge quality={empty ? "no_data" : "manual"} />
      </div>
      {sub && <p className="metric-detail">{sub}</p>}
    </div>
  );
}

/** Barras horizontales simples (sin librerías): etiqueta, barra y valor. */
export function BarList({ rows, format }: { rows: { key: string; label: ReactNode; value: number; color?: string }[]; format: (v: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0) return null;
  return (
    <div className="barlist">
      {rows.map((r) => (
        <div className="barlist-row" key={r.key}>
          <div className="barlist-label">{r.label}</div>
          <div className="barlist-track" aria-hidden>
            <span className="barlist-bar" style={{ width: `${(r.value / max) * 100}%`, background: r.color }} />
          </div>
          <div className="barlist-value">{format(r.value)}</div>
        </div>
      ))}
    </div>
  );
}

/** Columnas verticales para series por día u hora. */
export function Columns({ rows, format, highlight }: { rows: { key: string; label: string; value: number }[]; format: (v: number) => string; highlight?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="columns" role="img" aria-label={rows.map((r) => `${r.label}: ${format(r.value)}`).join("; ")}>
      {rows.map((r) => (
        <div className={r.key === highlight ? "col col-hl" : "col"} key={r.key} title={`${r.label}: ${format(r.value)}`}>
          <span className="col-bar" style={{ height: `${Math.max(r.value > 0 ? 4 : 0, (r.value / max) * 100)}%` }} />
          <span className="col-label">{r.label}</span>
        </div>
      ))}
    </div>
  );
}
