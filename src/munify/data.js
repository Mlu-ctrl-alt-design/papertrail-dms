// Ezra360 Munify AFS — the engagement, and the trial balance it is built on.
//
// Munify manages each year's Annual Financial Statements as an **engagement**:
// a locked set of figures, a locked mSCOA chart version, a defined team, a
// stage the work has reached, and an audit trail of every adjustment between
// the trial balance that came out of the financial system and the statements
// that go to the Auditor-General.
//
// Everything below is demonstration data for a fictional engagement.

import { validate, itemByCode } from "./mscoa.js";

export const MUNICIPALITY = {
  name: "Mahikeng Local Municipality",
  short: "Mahikeng LM",
  demarcation: "NW383",
  category: "Category B — Local Municipality",
  province: "North West",
  district: "Ngaka Modiri Molema District Municipality",
  wards: 31,
  cfo: "N. Ndaba CA(SA)",
  mm: "M. Sebetha",
};

export const ENGAGEMENT = {
  id: "AFS-2026",
  name: "Annual Financial Statements 2025/26",
  yearEnd: "30 June 2026",
  yearStart: "1 July 2025",
  priorYearEnd: "30 June 2025",
  framework: "Standards of GRAP",
  specimen: "National Treasury AFS specimen — Local Government (GRAP), 2025/26",
  basis: "Accrual",
  currency: "ZAR",
  // MFMA s126(1)(a): AFS to the Auditor-General within two months of year end.
  statutoryDue: "31 August 2026",
  agSubmitted: null,
  preparer: "Ezra360 Munify AFS",
  status: "In progress",
  // Where the work has reached. The dashboard reads this.
  stage: "review",
};

// ─── The stages an AFS engagement moves through ───────────────────────────────
// Each is a gate: the next cannot start until the one before it is signed. The
// percentages are what the dashboard reports as progress.
export const STAGES = [
  {
    id: "import",
    n: 1,
    name: "Import trial balance",
    blurb: "Trial balance drawn from the financial system at year end, with all seven mSCOA segments per line.",
    owner: "Budget and Treasury Office",
    done: true,
    at: "14 Jul 2026",
    by: "T. Mokgatlhe",
  },
  {
    id: "validate",
    n: 2,
    name: "Validate against mSCOA",
    blurb: "Every line checked against the adopted chart version and the Treasury business rules. No line may carry a non-posting segment.",
    owner: "Budget and Treasury Office",
    done: true,
    at: "18 Jul 2026",
    by: "T. Mokgatlhe",
  },
  {
    id: "map",
    n: 3,
    name: "Map mSCOA to the AFS",
    blurb: "Item segment mapped to the National Treasury specimen line items. The mapping is configuration, not a spreadsheet.",
    owner: "Financial Reporting",
    done: true,
    at: "22 Jul 2026",
    by: "P. Nkabini",
  },
  {
    id: "lead",
    n: 4,
    name: "Lead sheets and working papers",
    blurb: "A lead sheet per statement area, each agreeing to the mapped trial balance and supported by its working papers.",
    owner: "Financial Reporting",
    done: true,
    at: "04 Aug 2026",
    by: "P. Nkabini",
  },
  {
    id: "journals",
    n: 5,
    name: "Audit adjustment journals",
    blurb: "Adjustments raised, approved and posted to the engagement — never back to the financial system without a controlled re-import.",
    owner: "Chief Financial Officer",
    done: true,
    at: "11 Aug 2026",
    by: "N. Ndaba",
  },
  {
    id: "qa",
    n: 6,
    name: "Quality assurance",
    blurb: "Automated checks: statements cast and cross-cast, prior year agrees to the signed AFS, GRAP disclosure checklist complete.",
    owner: "Financial Reporting",
    done: true,
    at: "15 Aug 2026",
    by: "Munify QA",
  },
  {
    id: "review",
    n: 7,
    name: "Review",
    blurb: "Tick marks and review points against every statement and note. A review point must be cleared, not just answered.",
    owner: "Chief Financial Officer",
    done: false,
    at: null,
    by: null,
  },
  {
    id: "signoff",
    n: 8,
    name: "Staged sign-off",
    blurb: "Preparer, reviewer, Chief Financial Officer, Accounting Officer. Each signature locks what came before it.",
    owner: "Accounting Officer",
    done: false,
    at: null,
    by: null,
  },
  {
    id: "print",
    n: 9,
    name: "Print in specimen format",
    blurb: "The National Treasury specimen, page for page, with the mSCOA data string behind every figure.",
    owner: "Financial Reporting",
    done: false,
    at: null,
    by: null,
  },
];

export const stageIndex = STAGES.findIndex((s) => s.id === ENGAGEMENT.stage);
export const stagesDone = STAGES.filter((s) => s.done).length;
export const progressPct = Math.round((stagesDone / STAGES.length) * 100);

// ─── Trial balance ────────────────────────────────────────────────────────────
// Signed amounts: debits positive, credits negative, so the trial balance sums
// to nil and the statements are derived rather than keyed.
//
// `d` builds a line with sensible segment defaults; the interesting lines
// override them. Six lines carry deliberate mSCOA failures — they are what the
// validation screen is for, and they are the reason this is not just a
// spreadsheet with a chart of accounts taped to it.
let seq = 0;
const d = (item, amount, over = {}) => {
  seq += 1;
  return {
    id: `TB-${String(seq).padStart(4, "0")}`,
    item,
    amount,
    project: "PRJ-OP-DEF",
    function: "FNC-FINADM",
    funding: "FND-OWN-ACC",
    costing: "CST-DEF",
    region: "REG-WHOLE",
    msc: "MSC-V02",
    ...over,
  };
};

export const TRIAL_BALANCE = [
  // ── Revenue — exchange ─────────────────────────────────────────────────────
  d("ITM-REV-EXC-ELE", -612480113, { function: "FNC-ENERGY", funding: "FND-OWN-SVC", msc: "MSC-V08" }),
  d("ITM-REV-EXC-WAT", -221340560, { function: "FNC-WATER", funding: "FND-OWN-SVC", msc: "MSC-V07" }),
  d("ITM-REV-EXC-REF", -68912440, { function: "FNC-WASTE", funding: "FND-OWN-SVC", msc: "MSC-V09" }),
  d("ITM-REV-EXC-SAN", -54770210, { function: "FNC-WASTEW", funding: "FND-OWN-SVC", msc: "MSC-V07" }),
  d("ITM-REV-EXC-INT", -93445210, { funding: "FND-OWN-SVC" }),
  d("ITM-REV-EXC-AGN", -9440000, { function: "FNC-PLAN", msc: "MSC-V04" }),
  d("ITM-REV-EXC-OTH", -16000000),
  // Secondary cost allocation carried on a revenue line.
  d("ITM-REV-EXC-OTH", -2330115, { costing: "CST-SEC-PLT" }),

  // ── Revenue — non-exchange ─────────────────────────────────────────────────
  d("ITM-REV-NEX-RTS", -289110775, { funding: "FND-OWN-RTS" }),
  d("ITM-REV-NEX-TRF", -486220000, { funding: "FND-GRT-EQS" }),
  d("ITM-REV-NEX-CAP", -148220000, { project: "PRJ-CAP-WS-014", function: "FNC-WATER", funding: "FND-GRT-MIG", region: "REG-NW383-W05", msc: "MSC-V07" }),
  d("ITM-REV-NEX-CAP", -66440000, { project: "PRJ-CAP-EL-007", function: "FNC-ENERGY", funding: "FND-GRT-INEP", region: "REG-NW383-W18", msc: "MSC-V08" }),
  d("ITM-REV-NEX-FIN", -12880340, { function: "FNC-COMM", msc: "MSC-V05" }),
  d("ITM-REV-NEX-LIC", -7110220, { function: "FNC-PLAN", msc: "MSC-V04" }),

  // ── Expenditure ────────────────────────────────────────────────────────────
  d("ITM-EXP-EMP", 184330115, { function: "FNC-ENERGY", msc: "MSC-V08" }),
  d("ITM-EXP-EMP", 142880200, { function: "FNC-WATER", msc: "MSC-V07" }),
  d("ITM-EXP-EMP", 96110440, { function: "FNC-ROADS", msc: "MSC-V06" }),
  d("ITM-EXP-EMP", 60000000, { function: "FNC-WASTE", msc: "MSC-V09" }),
  // Waste-management salaries keyed to the water vote.
  d("ITM-EXP-EMP", 14899660, { function: "FNC-WASTE", msc: "MSC-V07" }),
  d("ITM-EXP-CLR", 28110900, { function: "FNC-EXEC", msc: "MSC-V01" }),
  d("ITM-EXP-BLK", 542330780, { function: "FNC-ENERGY", funding: "FND-OWN-SVC", msc: "MSC-V08" }),
  d("ITM-EXP-INV", 61220340, { function: "FNC-WATER", msc: "MSC-V07" }),
  d("ITM-EXP-DEP", 188440220, { function: "FNC-ROADS", msc: "MSC-V06" }),
  d("ITM-EXP-FIN", 42110500, { funding: "FND-BOR-LT" }),
  d("ITM-EXP-IMP", 210330660),
  d("ITM-EXP-CON", 126000000, { function: "FNC-ROADS", msc: "MSC-V06" }),
  // Regional indicator never populated by the legacy interface.
  d("ITM-EXP-CON", 8220880, { function: "FNC-WATER", msc: "MSC-V07", region: "" }),
  d("ITM-EXP-TRF", 8440200, { function: "FNC-COMM", msc: "MSC-V05" }),
  d("ITM-EXP-OPR", 79890000),
  // Posted to a rollup level of the Function segment.
  d("ITM-EXP-OPR", 12330445, { function: "FNC-CORE", msc: "MSC-V03" }),
  // A funding code retired in an earlier chart version.
  d("ITM-EXP-OPR", 4110000, { funding: "FND-GRT-RBIG" }),
  d("ITM-EXP-LOS", 3220110, { function: "FNC-ROADS", msc: "MSC-V06" }),

  // ── Assets ─────────────────────────────────────────────────────────────────
  d("ITM-AST-NCU-PPE", 3603120660, { function: "FNC-ROADS", msc: "MSC-V06" }),
  // Capital grant spend coded to the whole municipality rather than a ward.
  d("ITM-AST-NCU-PPE", 214660000, { project: "PRJ-CAP-RD-033", function: "FNC-ROADS", funding: "FND-GRT-MIG", region: "REG-WHOLE", msc: "MSC-V06" }),
  // Funded from own revenue, but the project was approved against INEP.
  d("ITM-AST-NCU-PPE", 66440000, { project: "PRJ-CAP-EL-007", function: "FNC-ENERGY", funding: "FND-OWN-ACC", region: "REG-NW383-W18", msc: "MSC-V08" }),
  d("ITM-AST-NCU-INV", 142330000, { function: "FNC-PLAN", msc: "MSC-V04" }),
  d("ITM-AST-NCU-INT", 18440220),
  d("ITM-AST-NCU-HER", 6110000, { function: "FNC-COMM", msc: "MSC-V05" }),
  d("ITM-AST-NCU-REC", 12220440),
  d("ITM-AST-CUR-INY", 34220110, { function: "FNC-WATER", msc: "MSC-V07" }),
  d("ITM-AST-CUR-REX", 412330880, { funding: "FND-OWN-SVC" }),
  d("ITM-AST-CUR-RNX", 188440220, { funding: "FND-OWN-RTS" }),
  d("ITM-AST-CUR-VAT", 62110330),
  d("ITM-AST-CUR-CSH", 184330770),

  // ── Liabilities ────────────────────────────────────────────────────────────
  d("ITM-LIA-NCU-BOR", -312440220, { funding: "FND-BOR-LT" }),
  d("ITM-LIA-NCU-EMP", -148330110),
  d("ITM-LIA-NCU-PRV", -92220440, { function: "FNC-WASTE", msc: "MSC-V09" }),
  d("ITM-LIA-CUR-PAY", -528330990),
  d("ITM-LIA-CUR-DEP", -38110220, { funding: "FND-OWN-SVC" }),
  d("ITM-LIA-CUR-GRT", -74220110, { funding: "FND-GRT-MIG" }),
  d("ITM-LIA-CUR-BOR", -62330440, { funding: "FND-BOR-LT" }),
  d("ITM-LIA-CUR-PRV", -28110330),

  // ── Net assets ─────────────────────────────────────────────────────────────
  d("ITM-NET-RES", -284110000),
  d("ITM-NET-ACC", -3100826237),
];

// ─── Derived ──────────────────────────────────────────────────────────────────
export const tbTotal = TRIAL_BALANCE.reduce((n, l) => n + l.amount, 0);

// Prior year. Derived deterministically so the comparative column is stable
// across reloads, but constructed to satisfy the two identities a real prior
// trial balance satisfies — otherwise the cash flow statement cannot tie:
//
//   1. the prior trial balance balances;
//   2. this year's opening accumulated surplus equals last year's opening plus
//      last year's surplus.
//
// Balance-sheet lines are scaled; the revaluation reserve is held flat because
// no revaluation was performed; accumulated surplus is rolled forward from the
// prior surplus; and the residual is absorbed by receivables, which is the line
// that genuinely moves most between two municipal year ends.
const priorFactor = (id) => {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h = (h ^ id.charCodeAt(i)) >>> 0;
    h = (h * 16777619) >>> 0;
  }
  return 0.86 + ((h % 1800) / 10000); // 0.86 – 1.04
};

const PLUG_ITEM = "ITM-AST-CUR-REX";

const scaled = TRIAL_BALANCE.map((l) => ({
  ...l,
  prior: Math.round((l.amount * priorFactor(l.id)) / 1000) * 1000,
}));

// Prior-year surplus: revenue and expenditure lines are that year's flows.
const isFlow = (code) => code.startsWith("ITM-REV") || code.startsWith("ITM-EXP");
const priorSurplus = -scaled.filter((l) => isFlow(l.item)).reduce((n, l) => n + l.prior, 0);

const rolled = scaled.map((l) => {
  if (l.item === "ITM-NET-RES") return { ...l, prior: l.amount };
  if (l.item === "ITM-NET-ACC") return { ...l, prior: l.amount + priorSurplus };
  return l;
});

const residual = -rolled.filter((l) => l.item !== PLUG_ITEM).reduce((n, l) => n + l.prior, 0);

export const TB = rolled.map((l) => ({
  ...l,
  prior: l.item === PLUG_ITEM ? residual : l.prior,
  itemRef: itemByCode(l.item),
  findings: validate(l),
}));

export const PRIOR_SURPLUS = priorSurplus;

export const tbPriorTotal = TB.reduce((n, l) => n + l.prior, 0);

// Amount posted against one item code, across every trial-balance line.
export const byItem = (code, field = "amount") =>
  TB.filter((l) => l.item === code).reduce((n, l) => n + l[field], 0);

// ─── Audit adjustment journals ────────────────────────────────────────────────
// Raised against the engagement, never against the financial system. Each
// carries both sides at full seven-segment coding, so an adjustment cannot
// break mSCOA compliance after the trial balance has been validated.
export const ADJUSTMENTS = [
  {
    id: "AJE-001",
    title: "Impairment of consumer debtors — GRAP 104 expected credit loss",
    raisedBy: "N. Ndaba",
    approvedBy: "N. Ndaba",
    at: "08 Aug 2026",
    status: "posted",
    reason:
      "The financial system's provision is a fixed percentage by age. GRAP 104 requires an " +
      "expected credit loss, and the recoverability analysis on working paper C-120 supports a " +
      "further R18,440,000.",
    lines: [
      { item: "ITM-EXP-IMP", amount: 18440000, function: "FNC-FINADM", msc: "MSC-V02" },
      { item: "ITM-AST-CUR-REX", amount: -18440000, function: "FNC-FINADM", msc: "MSC-V02" },
    ],
  },
  {
    id: "AJE-002",
    title: "Landfill rehabilitation provision — change in discount rate",
    raisedBy: "P. Nkabini",
    approvedBy: "N. Ndaba",
    at: "10 Aug 2026",
    status: "posted",
    reason:
      "GRAP 19 remeasurement at the 30 June 2026 risk-free rate. The engineer's report on D-040 " +
      "supports a R6,110,000 increase in the obligation.",
    lines: [
      { item: "ITM-EXP-OPR", amount: 6110000, function: "FNC-WASTE", msc: "MSC-V09" },
      { item: "ITM-LIA-NCU-PRV", amount: -6110000, function: "FNC-WASTE", msc: "MSC-V09" },
    ],
  },
  {
    id: "AJE-003",
    title: "Unspent conditional grant — MIG roll-over not recognised",
    raisedBy: "P. Nkabini",
    approvedBy: null,
    at: "14 Aug 2026",
    status: "pending",
    reason:
      "R9,220,000 of MIG was recognised as revenue although the condition was not met at year end. " +
      "GRAP 23 requires it to stay a liability until the condition is satisfied. Awaiting the CFO.",
    lines: [
      { item: "ITM-REV-NEX-CAP", amount: 9220000, project: "PRJ-CAP-WS-014", function: "FNC-WATER", funding: "FND-GRT-MIG", region: "REG-NW383-W05", msc: "MSC-V07" },
      { item: "ITM-LIA-CUR-GRT", amount: -9220000, funding: "FND-GRT-MIG", function: "FNC-WATER", msc: "MSC-V07" },
    ],
  },
];

export const postedAdjustments = ADJUSTMENTS.filter((a) => a.status === "posted");

// Adjusted amount for an item: trial balance plus posted adjustments.
export const adjustedByItem = (code) =>
  byItem(code) +
  postedAdjustments.flatMap((a) => a.lines).filter((l) => l.item === code).reduce((n, l) => n + l.amount, 0);

// ─── Review points ────────────────────────────────────────────────────────────
// A review point is cleared, not answered. Status: open → answered → cleared.
export const REVIEW_POINTS = [
  {
    id: "RP-01",
    ref: "Note 14 — Property, plant and equipment",
    raisedBy: "N. Ndaba",
    role: "Chief Financial Officer",
    at: "16 Aug 2026",
    status: "cleared",
    point: "The reconciliation of carrying amount does not disclose work in progress separately. GRAP 17 requires it.",
    response: "WIP of R214,660,000 split out and the note reissued. Agreed to the asset register at WP B-010.",
    clearedBy: "N. Ndaba",
    clearedAt: "17 Aug 2026",
  },
  {
    id: "RP-02",
    ref: "Statement of Comparison of Budget and Actual",
    raisedBy: "N. Ndaba",
    role: "Chief Financial Officer",
    at: "16 Aug 2026",
    status: "answered",
    point: "Material variances over 10% must be explained in the notes. Bulk purchases is 14.2% over and carries no explanation.",
    response: "Explanation drafted: Eskom tariff increase of 12.7% against a budget tabled at 8.0%, plus winter demand. Awaiting the CFO's clearance.",
    clearedBy: null,
    clearedAt: null,
  },
  {
    id: "RP-03",
    ref: "Note 22 — Unspent conditional grants",
    raisedBy: "N. Ndaba",
    role: "Chief Financial Officer",
    at: "17 Aug 2026",
    status: "open",
    point: "AJE-003 is still pending. The note cannot be finalised until the MIG roll-over treatment is approved.",
    response: null,
    clearedBy: null,
    clearedAt: null,
  },
  {
    id: "RP-04",
    ref: "mSCOA validation — regional indicator",
    raisedBy: "T. Mokgatlhe",
    role: "Manager: Budget and Treasury",
    at: "18 Jul 2026",
    status: "open",
    point: "Four trial-balance lines still fail the regional indicator rule. These must be corrected in the financial system and re-imported, not patched in the engagement.",
    response: null,
    clearedBy: null,
    clearedAt: null,
  },
  {
    id: "RP-05",
    ref: "Accounting policies — GRAP 104",
    raisedBy: "N. Ndaba",
    role: "Chief Financial Officer",
    at: "17 Aug 2026",
    status: "cleared",
    point: "The financial instruments policy still refers to GRAP 104 (2009). Update to the revised standard effective this year.",
    response: "Policy updated and the transitional disclosure added at Note 2.4.",
    clearedBy: "N. Ndaba",
    clearedAt: "18 Aug 2026",
  },
];

// ─── Sign-off ─────────────────────────────────────────────────────────────────
// Each signature locks everything before it. The Accounting Officer's signature
// is what MFMA s126 requires before submission to the Auditor-General.
export const SIGNOFF = [
  { id: "preparer", role: "Preparer", name: "P. Nkabini", title: "Accountant: Financial Reporting", at: "15 Aug 2026", status: "signed" },
  { id: "reviewer", role: "Reviewer", name: "T. Mokgatlhe", title: "Manager: Budget and Treasury", at: "18 Aug 2026", status: "signed" },
  { id: "cfo", role: "Chief Financial Officer", name: "N. Ndaba CA(SA)", title: "Chief Financial Officer", at: null, status: "waiting" },
  { id: "ao", role: "Accounting Officer", name: "M. Sebetha", title: "Municipal Manager", at: null, status: "blocked" },
];

// ─── Open items the dashboard surfaces ────────────────────────────────────────
export const openItems = () => {
  const errors = TB.flatMap((l) => l.findings).filter((f) => f.severity === "error");
  const failedLines = new Set(TB.filter((l) => l.findings.some((f) => f.severity === "error")).map((l) => l.id));
  return [
    {
      id: "oi-mscoa",
      kind: "mSCOA validation",
      count: failedLines.size,
      label: `${failedLines.size} trial-balance line${failedLines.size === 1 ? "" : "s"} fail mSCOA validation`,
      detail: `${errors.length} errors across ${new Set(errors.map((e) => e.rule)).size} rules. Must be corrected in the financial system and re-imported.`,
      tone: failedLines.size ? "danger" : "success",
      goto: "validate",
    },
    {
      id: "oi-aje",
      kind: "Adjustments",
      count: ADJUSTMENTS.filter((a) => a.status === "pending").length,
      label: `${ADJUSTMENTS.filter((a) => a.status === "pending").length} audit adjustment awaiting approval`,
      detail: "AJE-003 — unspent MIG roll-over. Note 22 cannot be finalised until it is approved.",
      tone: "warning",
      goto: "journals",
    },
    {
      id: "oi-rp",
      kind: "Review points",
      count: REVIEW_POINTS.filter((r) => r.status !== "cleared").length,
      label: `${REVIEW_POINTS.filter((r) => r.status !== "cleared").length} review points not cleared`,
      detail: `${REVIEW_POINTS.filter((r) => r.status === "open").length} open, ${REVIEW_POINTS.filter((r) => r.status === "answered").length} answered and awaiting clearance.`,
      tone: "warning",
      goto: "review",
    },
    {
      id: "oi-sign",
      kind: "Sign-off",
      count: SIGNOFF.filter((s) => s.status !== "signed").length,
      label: `${SIGNOFF.filter((s) => s.status !== "signed").length} signatures outstanding`,
      detail: "The Chief Financial Officer signs next. The Accounting Officer is blocked until then.",
      tone: "muted",
      goto: "signoff",
    },
  ];
};

// Days to the MFMA s126 deadline, from a fixed "today" so the demo is stable.
export const TODAY = new Date("2026-08-19T08:00:00+02:00");
export const daysToDeadline = Math.round(
  (new Date("2026-08-31T00:00:00+02:00") - TODAY) / 86400000,
);

// Looked up by name from the sign-off chain and the review points, which spell
// the same person two ways ("N. Ndaba" and "N. Ndaba CA(SA)").
export const memberFor = (name) =>
  TEAM.find((t) => String(name || "").startsWith(t.name)) || null;

export const TEAM = [
  { initials: "PN", name: "P. Nkabini", role: "Preparer", colour: "#219CD6" },
  { initials: "TM", name: "T. Mokgatlhe", role: "Reviewer", colour: "#107c10" },
  { initials: "NN", name: "N. Ndaba", role: "Chief Financial Officer", colour: "#8764b8" },
  { initials: "MS", name: "M. Sebetha", role: "Accounting Officer", colour: "#a4262c" },
];

// ─── Periods ──────────────────────────────────────────────────────────────────
// A municipal financial year runs July to June, so period 1 is July and period
// 6 is December. Interim statements are produced from this same engagement at
// any period end — the only thing that changes is how much of the year is in
// the figures.
const MONTHS = [
  ["July", 2025], ["August", 2025], ["September", 2025], ["October", 2025],
  ["November", 2025], ["December", 2025], ["January", 2026], ["February", 2026],
  ["March", 2026], ["April", 2026], ["May", 2026], ["June", 2026],
];
const LAST_DAY = [31, 31, 30, 31, 30, 31, 31, 28, 31, 30, 31, 30];

export const PERIODS = MONTHS.map(([m, y], i) => ({
  n: i + 1,
  month: m,
  year: y,
  label: `Period ${i + 1} — ${m} ${y}`,
  end: `${LAST_DAY[i]} ${m} ${y}`,
  interim: i < 11,
}));

export const periodByN = (n) => PERIODS.find((p) => p.n === Number(n)) || PERIODS[11];

// Monthly profile per line, deterministic from its id so a period run is
// stable across reloads. Service revenue peaks in winter, grants arrive in
// tranches, salaries are flat — the shape matters because a presenter will be
// asked why period 6 is not simply half the year.
function profile(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h = (h ^ id.charCodeAt(i)) >>> 0;
    h = (h * 16777619) >>> 0;
  }
  const w = [];
  for (let i = 0; i < 12; i += 1) {
    h = (h * 1103515245 + 12345) >>> 0;
    w.push(0.6 + ((h % 900) / 1000)); // 0.60 – 1.50
  }
  const total = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / total);
}

const PROFILE = {};
const weightsFor = (id) => (PROFILE[id] || (PROFILE[id] = profile(id)));

// Cumulative share of the year elapsed at the end of a period, for one line.
export const cumulativeShare = (id, period) =>
  weightsFor(id).slice(0, Math.max(0, Math.min(12, period))).reduce((a, b) => a + b, 0);

// The value of a trial-balance line at a period end.
//   · flows (revenue and expenditure) accumulate month by month;
//   · balances move from last year's closing towards this year's.
// At period 12 both return exactly the audited annual figure, so the interim
// run and the annual run are the same statement at different dates.
export const isFlowItem = (code) => code.startsWith("ITM-REV") || code.startsWith("ITM-EXP");

// The value of a trial-balance line at a period end.
//   · flows (revenue and expenditure) accumulate month by month;
//   · balances move from last year's closing towards this year's;
//   · accumulated surplus does not move at all during the year — the surplus
//     to date sits in the flows and only closes to it at year end;
//   · receivables absorb the residual, which is what makes an interim trial
//     balance balance in a real ledger too: the double entry to this month's
//     revenue is this month's debtor.
//
// At period 12 every line returns exactly the audited annual figure, so the
// interim run and the annual run are the same statement at different dates.
const PERIOD_PLUG = "ITM-AST-CUR-REX";

function rawAt(line, period) {
  if (line.item === "ITM-NET-ACC" || line.item === "ITM-NET-RES") return line.amount;
  const share = cumulativeShare(line.id, period);
  if (isFlowItem(line.item)) return Math.round(line.amount * share);
  return Math.round(line.prior + (line.amount - line.prior) * share);
}

const PERIOD_CACHE = {};

function residualFor(period) {
  if (PERIOD_CACHE[period] === undefined) {
    PERIOD_CACHE[period] = -TB
      .filter((l) => l.item !== PERIOD_PLUG)
      .reduce((n, l) => n + rawAt(l, period), 0);
  }
  return PERIOD_CACHE[period];
}

export function lineAt(line, period) {
  if (!period || period >= 12) return line.amount;
  if (line.item !== PERIOD_PLUG) return rawAt(line, period);
  // Receivables carry the residual, split across the lines on that item.
  const plugLines = TB.filter((l) => l.item === PERIOD_PLUG);
  const share = 1 / plugLines.length;
  return Math.round(residualFor(period) * share);
}
