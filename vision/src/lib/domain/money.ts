/**
 * Dinero en centavos de peso mexicano (enteros: sin errores de redondeo).
 */

const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export function formatMoney(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "—";
  return mxn.format(cents / 100);
}

/**
 * "150" → 15000 · "150.5" → 15050 · "$1,250.00" → 125000 · "" → null.
 * Devuelve NaN si el texto no es una cantidad válida (más de 2 decimales,
 * letras, negativos…).
 */
export function parseMoneyToCents(input: string): number | null {
  const s = input.trim().replace(/^\$\s*/, "").replace(/\s/g, "");
  if (s === "") return null;
  const normalized = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s) ? s.replace(/,/g, "") : s;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return Number.NaN;
  const [whole, frac = ""] = normalized.split(".") as [string, string?];
  const cents = Number(whole) * 100 + Number((frac + "00").slice(0, 2));
  return cents > 100_000_000 ? Number.NaN : cents;
}

/** Centavos → texto editable "150.50" (sin símbolo). */
export function centsToInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "";
  const whole = Math.floor(cents / 100);
  const frac = cents % 100;
  return frac === 0 ? String(whole) : `${whole}.${String(frac).padStart(2, "0")}`;
}

/** Comisión en centavos (redondeada al centavo) o null si no hay porcentaje. */
export function commissionCents(revenueCents: number, percent: number | null): number | null {
  if (percent === null || percent === undefined) return null;
  return Math.round((revenueCents * percent) / 100);
}
