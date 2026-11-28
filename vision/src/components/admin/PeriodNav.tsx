"use client";

import type { Period, PeriodKind } from "@/lib/domain/period";
import { describePeriod, periodContaining, shiftPeriod } from "@/lib/domain/period";
import { Button, Segmented } from "../ui/primitives";
import { IconChevronLeft, IconChevronRight } from "../ui/icons";

export function PeriodNav({ period, onChange, todayISO, kinds = ["day", "week", "month"] }: { period: Period; onChange: (p: Period) => void; todayISO: string; kinds?: PeriodKind[] }) {
  const labels: Record<PeriodKind, string> = { day: "Día", week: "Semana", month: "Mes" };
  const atPresent = period.to >= todayISO;
  return (
    <div className="stack" style={{ gap: 8, marginBottom: 12 }}>
      {kinds.length > 1 && (
        <Segmented label="Periodo" value={period.kind} options={kinds.map((k) => ({ value: k, label: labels[k] }))} onChange={(k) => onChange(periodContaining(k, todayISO))} />
      )}
      <div className="period-nav">
        <Button variant="secondary" size="sm" icon={<IconChevronLeft size={18} />} aria-label="Periodo anterior" onClick={() => onChange(shiftPeriod(period, -1))} />
        <strong>{describePeriod(period, todayISO)}</strong>
        {!atPresent ? (
          <>
            <Button variant="ghost" size="sm" onClick={() => onChange(periodContaining(period.kind, todayISO))}>Hoy</Button>
            <Button variant="secondary" size="sm" icon={<IconChevronRight size={18} />} aria-label="Periodo siguiente" onClick={() => onChange(shiftPeriod(period, 1))} />
          </>
        ) : (
          <span style={{ width: 36 }} aria-hidden />
        )}
      </div>
    </div>
  );
}
