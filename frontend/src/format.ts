export const money = (v: string | number) =>
  Number(v).toLocaleString("es-CO", { style: "currency", currency: "USD", minimumFractionDigits: 2 });

/** Keeps a typable amount string: no leading zeros, one decimal separator. */
export function normalizeAmountInput(raw: string): string {
  let s = raw.replace(/[^\d.,]/g, "");
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma !== -1 && lastComma > lastDot) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else {
    s = s.replace(/,/g, "");
  }
  const [intRaw = "", ...fracParts] = s.split(".");
  const frac = fracParts.join("").slice(0, 2);
  const int = intRaw.replace(/^0+(?=\d)/, "");
  if (fracParts.length > 0) return `${int || "0"}.${frac}`;
  return int;
}

export function parseAmount(value: string): number | null {
  if (value.trim() === "") return null;
  const n = Number(value.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export function maskAccount(num: string) {
  const digits = num.replace(/^ACC-/, "");
  if (digits.length <= 4) return num;
  return `ACC-••••${digits.slice(-4)}`;
}
