// Munify's own palette and type face.
//
// Sampled from the product rather than approximated: the steel-blue
// application bar, the terracotta module bar, the black command strip and
// the grey section bands are what an evaluator will recognise, and a near
// miss on any of them reads as a mock-up.
//
// Kept apart from chrome.jsx so that file exports components only.

// ─── Palette ──────────────────────────────────────────────────────────────────
export const MU = {
  appBar: "#558EB0",        // application bar
  appBarInk: "#ffffff",
  appBarSoft: "rgba(255,255,255,0.78)",
  moduleBar: "#CA6340",     // module / navigation bar
  moduleBarHover: "#B6552F",
  command: "#000000",       // command strip buttons
  commandHover: "#2b2b2b",
  close: "#D74532",         // the red close button at the end of the strip
  tabBar: "#EAEBEB",
  band: "#F5F5F5",          // section heading band
  heading: "#273061",       // section headings and the active tab
  ink: "#333333",
  label: "#444444",
  muted: "#6b6b6b",
  faint: "#949494",
  line: "#d8d8d8",
  lineSoft: "#e6e6e6",
  field: "#ffffff",
  fieldLine: "#c8c8c8",
  readOnly: "#dddddd",
  status: "#CDCCCA",
  page: "#ffffff",
  required: "#d93025",
  ok: "#1e7b1e",
  warn: "#9a6700",
  danger: "#c0392b",
  okBg: "#e6f4e6",
  warnBg: "#fdf4dc",
  dangerBg: "#fbe6e4",
  infoBg: "#eaf1f7",
};

export const FONT = "'Segoe UI',system-ui,sans-serif";

// ─── Token bridge ─────────────────────────────────────────────────────────────
// The views were written against the design system's `C` palette. Rather than
// rewrite every colour reference, the same keys are re-pointed at the platform
// palette — so a view keeps saying `C.brand` and gets Munify's navy.
export const C = {
  brand: MU.heading,
  brandDark: MU.heading,
  brandTint: MU.infoBg,
  brandTintSoft: "#f3f7fa",

  ink: MU.ink,
  text: MU.ink,
  muted: MU.muted,
  faint: MU.faint,
  hairline: MU.lineSoft,
  hairlineSoft: MU.lineSoft,
  surface: "#ffffff",
  surfaceAlt: "#fafafa",
  surfaceMute: MU.band,

  success: MU.ok,
  successBg: MU.okBg,
  warning: MU.warn,
  warningBg: MU.warnBg,
  danger: MU.danger,
  dangerBg: MU.dangerBg,
  info: MU.appBar,

  accents: [MU.appBar, MU.ok, "#6b5b95", MU.heading, "#b58900", MU.danger],
};
