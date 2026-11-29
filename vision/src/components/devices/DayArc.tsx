import { formatClock, timeToMinutes } from "@/lib/domain/time";

/**
 * Arco del día (0:00 a la izquierda, 24:00 a la derecha): en tono cálido las
 * horas de apertura, en azul las horas en que el negocio está cerrado (modo
 * nocturno). Marcas en la apertura y el cierre, punto en la hora actual.
 */
export function DayArc({ opensAt, closesAt, nowMinutes }: { opensAt: string | null; closesAt: string | null; nowMinutes: number }) {
  const W = 260, R = 104, cx = W / 2, cy = 120, stroke = 34;
  const pt = (min: number, r = R) => {
    const a = Math.PI - (min / 1440) * Math.PI;
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)] as const;
  };
  const seg = (a: number, b: number) => {
    const [x1, y1] = pt(a);
    const [x2, y2] = pt(b);
    return `M ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2}`;
  };
  const open = opensAt ? timeToMinutes(opensAt) : null;
  const close = closesAt ? timeToMinutes(closesAt) : null;
  const marker = (min: number) => {
    const [x, y] = pt(min, R + stroke / 2 + 8);
    const a = Math.PI - (min / 1440) * Math.PI;
    const deg = 90 - (a * 180) / Math.PI;
    return <path d="M -6 4 L 0 -7 L 6 4 Z" fill="#2f80ed" transform={`translate(${x} ${y}) rotate(${deg})`} />;
  };
  const [nx, ny] = pt(nowMinutes);
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${cy + 14}`} style={{ maxWidth: 300 }} role="img"
      aria-label={open !== null && close !== null ? `Abierto de ${formatClock(opensAt!)} a ${formatClock(closesAt!)}; el resto del día es modo nocturno` : "Sin horario para hoy: todo el día cuenta como cerrado"}>
      <defs>
        <linearGradient id="arc-night" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#9cc2f5" />
          <stop offset="1" stopColor="#2f80ed" />
        </linearGradient>
      </defs>
      <path d={seg(0, 1440)} stroke="url(#arc-night)" strokeWidth={stroke} fill="none" opacity="0.75" />
      {open !== null && close !== null && <path d={seg(open, close)} stroke="#f2b47c" strokeWidth={stroke} fill="none" />}
      {open !== null && marker(open)}
      {close !== null && marker(close)}
      <circle cx={nx} cy={ny} r="9" fill="#fff" stroke="#101418" strokeWidth="3" />
      <text x="6" y={cy + 12} fontSize="10" fill="#7d889a">0:00</text>
      <text x={W - 30} y={cy + 12} fontSize="10" fill="#7d889a">24:00</text>
    </svg>
  );
}
