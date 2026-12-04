// Formatting for municipal financial statements.
//
// The specimen prints whole rand with a space as the thousands separator, and
// negatives in brackets — not with a minus sign. A nil balance prints as a
// dash, never as a zero, because a zero in an AFS means "we counted and it was
// nothing" and a dash means "there is nothing here".
export const R = (n, { dash = true } = {}) => {
  const v = Math.round(Number(n) || 0);
  if (v === 0 && dash) return "—";
  const s = Math.abs(v).toLocaleString("en-ZA", { maximumFractionDigits: 0 }).replace(/,/g, " ");
  return v < 0 ? `(${s})` : s;
};

// Compact form for stat tiles: R 4,9 bn / R 251,2 m / R 184 k.
export const Rshort = (n) => {
  const v = Number(n) || 0;
  const a = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (a >= 1e9) return `${sign}R ${(a / 1e9).toFixed(1).replace(".", ",")} bn`;
  if (a >= 1e6) return `${sign}R ${(a / 1e6).toFixed(1).replace(".", ",")} m`;
  if (a >= 1e3) return `${sign}R ${Math.round(a / 1e3)} k`;
  return `${sign}R ${a}`;
};

export const pct = (n, digits = 1) =>
  `${n > 0 ? "+" : ""}${Number(n).toFixed(digits).replace(".", ",")}%`;

export const count = (n) => Number(n || 0).toLocaleString("en-ZA").replace(/,/g, " ");
