// mSCOA — the Municipal Standard Chart of Accounts.
//
// The Municipal Regulations on a Standard Chart of Accounts (GN 312 of 2014,
// effective 1 July 2017) require every municipality to classify every
// transaction across **seven segments**, at posting (breakdown) level, in a
// single integrated system. A transaction that is missing a segment, or that
// posts to a non-posting level of one, is not mSCOA compliant — the data
// string is rejected by the National Treasury Local Government Database, and
// the Auditor-General raises it.
//
// This module is the compliance spine of Munify AFS. Nothing posts, nothing
// maps to the AFS, and no statement prints unless all seven segments resolve
// to a posting-level code in the adopted chart version.
//
// Demo data. The segment structure and the rules are real; the codes below are
// a representative subset of a chart that runs to tens of thousands of items.

export const CHART_VERSION = {
  version: "6.8",
  name: "mSCOA Chart Version 6.8",
  financialYear: "2025/26",
  effective: "1 July 2025",
  gazette: "GN 312 of 2014 · Municipal Regulations on a Standard Chart of Accounts",
  note:
    "Version adopted for the 2025/26 budget and reporting year. The chart is " +
    "republished annually; an engagement is locked to the version its budget " +
    "was tabled on, so a restatement cannot silently move between charts.",
};

// ─── The seven segments ───────────────────────────────────────────────────────
// Order matters: this is the order the segments appear in a data string, and
// the order the validator reports them in.
export const SEGMENTS = [
  {
    id: "project",
    n: 1,
    name: "Project",
    short: "Proj",
    colour: "#8764b8",
    blurb:
      "What the money is being spent on as a discrete undertaking. Every transaction " +
      "carries one, including operational ones — those take a default project rather " +
      "than being left blank.",
    required: "Always. Capital transactions must carry a capital project; operational transactions carry an operational or default project.",
  },
  {
    id: "function",
    n: 2,
    name: "Function",
    short: "Func",
    colour: "#0b7ec4",
    blurb:
      "The government function the transaction belongs to, aligned to the Government " +
      "Finance Statistics classification. This is what makes one municipality's " +
      "spend on water comparable with another's.",
    required: "Always, at posting level. Core and non-core functions are distinguished.",
  },
  {
    id: "funding",
    n: 3,
    name: "Funding",
    short: "Fund",
    colour: "#107c10",
    blurb:
      "Where the money came from. The segment that makes conditional grant spend " +
      "traceable, and the one that proves a capital project was funded before it " +
      "was committed.",
    required: "Always. Expenditure funded from a conditional grant must carry that grant's funding code.",
  },
  {
    id: "item",
    n: 4,
    name: "Item (Classification)",
    short: "Item",
    colour: "#a4262c",
    blurb:
      "The account itself — revenue, expenditure, assets, liabilities or net assets. " +
      "This is the segment the Annual Financial Statements are built from, and the " +
      "only one most accountants think of as “the chart”.",
    required: "Always, at posting level. Determines the AFS line item.",
  },
  {
    id: "costing",
    n: 5,
    name: "Costing",
    short: "Cost",
    colour: "#c8a116",
    blurb:
      "Secondary cost allocation — recovering internal costs such as plant, workshop " +
      "or administration onto the function that consumed them. Most transactions take " +
      "the default; the ones that do not are what make service costing possible.",
    required: "Always, but “Costing — Default” is the correct value for a transaction that is not a secondary allocation.",
  },
  {
    id: "region",
    n: 6,
    name: "Regional Indicator",
    short: "Reg",
    colour: "#005a9e",
    blurb:
      "Where the money was spent, down to ward level. What lets a council answer " +
      "“what did this ward get?” from the ledger rather than from a spreadsheet.",
    required: "Always. Spend that genuinely cannot be attributed to a ward takes the whole-of-municipality code.",
  },
  {
    id: "msc",
    n: 7,
    name: "Municipal Standard Classification",
    short: "MSC",
    colour: "#605e5c",
    blurb:
      "The municipality's own vote and departmental structure, standardised. This is " +
      "the segment the budget is voted and the in-year reports are published on.",
    required: "Always, at posting level, and must be a vote that exists in the approved budget.",
  },
];

export const segmentById = (id) => SEGMENTS.find((s) => s.id === id);

// ─── Segment code tables ──────────────────────────────────────────────────────
// `posting: false` is a rollup level — a transaction may not post to it. This
// is the single most common mSCOA failure in practice, so the validator checks
// it explicitly rather than only checking that the code exists.
const seg = (code, name, posting = true, parent = null, extra = {}) =>
  ({ code, name, posting, parent, ...extra });

export const PROJECTS = [
  seg("PRJ-OP", "Operational", false),
  seg("PRJ-OP-DEF", "Operational — Default", true, "PRJ-OP"),
  seg("PRJ-OP-MTN", "Operational — Maintenance", true, "PRJ-OP"),
  seg("PRJ-OP-TYP", "Operational — Typical Work Streams", true, "PRJ-OP"),
  seg("PRJ-CAP", "Capital", false),
  seg("PRJ-CAP-WS-014", "Capital — Bulk Water Supply Upgrade Ph2", true, "PRJ-CAP", { fundedBy: "FND-GRT-MIG" }),
  seg("PRJ-CAP-RD-033", "Capital — Ward 12 Road Rehabilitation", true, "PRJ-CAP", { fundedBy: "FND-GRT-MIG" }),
  seg("PRJ-CAP-EL-007", "Capital — Electrification Infill Ph4", true, "PRJ-CAP", { fundedBy: "FND-GRT-INEP" }),
  seg("PRJ-CAP-WM-002", "Capital — Landfill Cell 3 Construction", true, "PRJ-CAP", { fundedBy: "FND-OWN-ACC" }),
];

export const FUNCTIONS = [
  seg("FNC-CORE", "Core Functions", false),
  seg("FNC-ENERGY", "Energy Sources — Electricity", true, "FNC-CORE"),
  seg("FNC-WATER", "Water Management — Water Distribution", true, "FNC-CORE"),
  seg("FNC-WASTEW", "Waste Water Management — Sewerage", true, "FNC-CORE"),
  seg("FNC-WASTE", "Waste Management — Solid Waste Removal", true, "FNC-CORE"),
  seg("FNC-ROADS", "Road Transport — Roads", true, "FNC-CORE"),
  seg("FNC-COMM", "Community & Social Services — Libraries", true, "FNC-CORE"),
  seg("FNC-NONCORE", "Non-core Functions", false),
  seg("FNC-FINADM", "Finance & Administration — Finance", true, "FNC-NONCORE"),
  seg("FNC-EXEC", "Executive & Council — Municipal Manager", true, "FNC-NONCORE"),
  seg("FNC-PLAN", "Planning & Development — Town Planning", true, "FNC-NONCORE"),
];

export const FUNDING = [
  seg("FND-TRF", "Transfers and Subsidies", false),
  seg("FND-GRT-EQS", "Transfers — Equitable Share", true, "FND-TRF", { conditional: false }),
  seg("FND-GRT-MIG", "Transfers — Municipal Infrastructure Grant", true, "FND-TRF", { conditional: true }),
  seg("FND-GRT-INEP", "Transfers — Integrated National Electrification Programme", true, "FND-TRF", { conditional: true }),
  seg("FND-GRT-FMG", "Transfers — Financial Management Grant", true, "FND-TRF", { conditional: true }),
  seg("FND-OWN", "Own Revenue", false),
  seg("FND-OWN-SVC", "Own Revenue — Service Charges", true, "FND-OWN"),
  seg("FND-OWN-RTS", "Own Revenue — Property Rates", true, "FND-OWN"),
  seg("FND-OWN-ACC", "Own Revenue — Accumulated Surplus", true, "FND-OWN"),
  seg("FND-BOR", "Borrowing", false),
  seg("FND-BOR-LT", "Borrowing — Long-term Loans", true, "FND-BOR"),
];

// The Item segment is the one the AFS is built from, so each posting-level item
// carries the AFS line it maps to and its statement.
const item = (code, name, posting, parent, type, afsLine) =>
  ({ ...seg(code, name, posting, parent), type, afsLine });

export const ITEMS = [
  // ── Revenue ────────────────────────────────────────────────────────────────
  item("ITM-REV", "Revenue", false, null, "revenue", null),
  item("ITM-REV-EXC", "Revenue — Exchange Transactions", false, "ITM-REV", "revenue", null),
  item("ITM-REV-EXC-ELE", "Service Charges — Electricity", true, "ITM-REV-EXC", "revenue", "sfp-rev-service"),
  item("ITM-REV-EXC-WAT", "Service Charges — Water", true, "ITM-REV-EXC", "revenue", "sfp-rev-service"),
  item("ITM-REV-EXC-REF", "Service Charges — Refuse Removal", true, "ITM-REV-EXC", "revenue", "sfp-rev-service"),
  item("ITM-REV-EXC-SAN", "Service Charges — Sanitation", true, "ITM-REV-EXC", "revenue", "sfp-rev-service"),
  item("ITM-REV-EXC-INT", "Interest Earned — Outstanding Debtors", true, "ITM-REV-EXC", "revenue", "sfp-rev-interest"),
  item("ITM-REV-EXC-AGN", "Agency Services", true, "ITM-REV-EXC", "revenue", "sfp-rev-other"),
  item("ITM-REV-EXC-OTH", "Other Revenue — Exchange", true, "ITM-REV-EXC", "revenue", "sfp-rev-other"),
  item("ITM-REV-NEX", "Revenue — Non-exchange Transactions", false, "ITM-REV", "revenue", null),
  item("ITM-REV-NEX-RTS", "Property Rates", true, "ITM-REV-NEX", "revenue", "sfp-rev-rates"),
  item("ITM-REV-NEX-TRF", "Transfers and Subsidies — Operational", true, "ITM-REV-NEX", "revenue", "sfp-rev-transfers"),
  item("ITM-REV-NEX-CAP", "Transfers and Subsidies — Capital", true, "ITM-REV-NEX", "revenue", "sfp-rev-transfers-cap"),
  item("ITM-REV-NEX-FIN", "Fines, Penalties and Forfeits", true, "ITM-REV-NEX", "revenue", "sfp-rev-fines"),
  item("ITM-REV-NEX-LIC", "Licences and Permits", true, "ITM-REV-NEX", "revenue", "sfp-rev-other"),

  // ── Expenditure ────────────────────────────────────────────────────────────
  item("ITM-EXP", "Expenditure", false, null, "expenditure", null),
  item("ITM-EXP-EMP", "Employee Related Costs", true, "ITM-EXP", "expenditure", "sfp-exp-employee"),
  item("ITM-EXP-CLR", "Remuneration of Councillors", true, "ITM-EXP", "expenditure", "sfp-exp-councillors"),
  item("ITM-EXP-BLK", "Bulk Purchases — Electricity", true, "ITM-EXP", "expenditure", "sfp-exp-bulk"),
  item("ITM-EXP-INV", "Inventory Consumed", true, "ITM-EXP", "expenditure", "sfp-exp-inventory"),
  item("ITM-EXP-DEP", "Depreciation and Amortisation", true, "ITM-EXP", "expenditure", "sfp-exp-depreciation"),
  item("ITM-EXP-FIN", "Finance Costs", true, "ITM-EXP", "expenditure", "sfp-exp-finance"),
  item("ITM-EXP-IMP", "Debt Impairment", true, "ITM-EXP", "expenditure", "sfp-exp-impairment"),
  item("ITM-EXP-CON", "Contracted Services", true, "ITM-EXP", "expenditure", "sfp-exp-contracted"),
  item("ITM-EXP-TRF", "Transfers and Subsidies Paid", true, "ITM-EXP", "expenditure", "sfp-exp-transfers"),
  item("ITM-EXP-OPR", "Operational Costs", true, "ITM-EXP", "expenditure", "sfp-exp-operational"),
  item("ITM-EXP-LOS", "Loss on Disposal of Assets", true, "ITM-EXP", "expenditure", "sfp-exp-loss"),

  // ── Assets ─────────────────────────────────────────────────────────────────
  item("ITM-AST", "Assets", false, null, "asset", null),
  item("ITM-AST-NCU", "Non-current Assets", false, "ITM-AST", "asset", null),
  item("ITM-AST-NCU-PPE", "Property, Plant and Equipment", true, "ITM-AST-NCU", "asset", "pos-ast-ppe"),
  item("ITM-AST-NCU-INV", "Investment Property", true, "ITM-AST-NCU", "asset", "pos-ast-ip"),
  item("ITM-AST-NCU-INT", "Intangible Assets", true, "ITM-AST-NCU", "asset", "pos-ast-intangible"),
  item("ITM-AST-NCU-HER", "Heritage Assets", true, "ITM-AST-NCU", "asset", "pos-ast-heritage"),
  item("ITM-AST-NCU-REC", "Long-term Receivables", true, "ITM-AST-NCU", "asset", "pos-ast-ltrec"),
  item("ITM-AST-CUR", "Current Assets", false, "ITM-AST", "asset", null),
  item("ITM-AST-CUR-INY", "Inventory", true, "ITM-AST-CUR", "asset", "pos-ast-inventory"),
  item("ITM-AST-CUR-REX", "Receivables from Exchange Transactions", true, "ITM-AST-CUR", "asset", "pos-ast-rec-exchange"),
  item("ITM-AST-CUR-RNX", "Receivables from Non-exchange Transactions", true, "ITM-AST-CUR", "asset", "pos-ast-rec-nonexchange"),
  item("ITM-AST-CUR-VAT", "VAT Receivable", true, "ITM-AST-CUR", "asset", "pos-ast-vat"),
  item("ITM-AST-CUR-CSH", "Cash and Cash Equivalents", true, "ITM-AST-CUR", "asset", "pos-ast-cash"),

  // ── Liabilities ────────────────────────────────────────────────────────────
  item("ITM-LIA", "Liabilities", false, null, "liability", null),
  item("ITM-LIA-NCU", "Non-current Liabilities", false, "ITM-LIA", "liability", null),
  item("ITM-LIA-NCU-BOR", "Borrowings — Non-current", true, "ITM-LIA-NCU", "liability", "pos-lia-borrow-nc"),
  item("ITM-LIA-NCU-EMP", "Employee Benefit Obligations", true, "ITM-LIA-NCU", "liability", "pos-lia-employee"),
  item("ITM-LIA-NCU-PRV", "Provisions — Landfill Rehabilitation", true, "ITM-LIA-NCU", "liability", "pos-lia-provisions-nc"),
  item("ITM-LIA-CUR", "Current Liabilities", false, "ITM-LIA", "liability", null),
  item("ITM-LIA-CUR-PAY", "Payables from Exchange Transactions", true, "ITM-LIA-CUR", "liability", "pos-lia-payables"),
  item("ITM-LIA-CUR-DEP", "Consumer Deposits", true, "ITM-LIA-CUR", "liability", "pos-lia-deposits"),
  item("ITM-LIA-CUR-GRT", "Unspent Conditional Grants and Receipts", true, "ITM-LIA-CUR", "liability", "pos-lia-grants"),
  item("ITM-LIA-CUR-BOR", "Current Portion of Borrowings", true, "ITM-LIA-CUR", "liability", "pos-lia-borrow-c"),
  item("ITM-LIA-CUR-PRV", "Provisions — Current", true, "ITM-LIA-CUR", "liability", "pos-lia-provisions-c"),

  // ── Net assets ─────────────────────────────────────────────────────────────
  item("ITM-NET", "Net Assets", false, null, "net", null),
  item("ITM-NET-ACC", "Accumulated Surplus / (Deficit)", true, "ITM-NET", "net", "pos-net-accumulated"),
  item("ITM-NET-RES", "Reserves — Revaluation", true, "ITM-NET", "net", "pos-net-reserves"),
];

export const COSTING = [
  seg("CST-DEF", "Costing — Default", true),
  seg("CST-SEC", "Secondary Cost", false),
  seg("CST-SEC-PLT", "Secondary Cost — Plant and Vehicle Recovery", true, "CST-SEC"),
  seg("CST-SEC-WRK", "Secondary Cost — Workshop Recovery", true, "CST-SEC"),
  seg("CST-SEC-ADM", "Secondary Cost — Administration Recovery", true, "CST-SEC"),
];

export const REGIONS = [
  seg("REG-WHOLE", "Whole of the Municipality", true),
  seg("REG-NW383", "NW383 Mahikeng", false),
  seg("REG-NW383-W01", "NW383 Ward 1 — Mmabatho Unit 1", true, "REG-NW383"),
  seg("REG-NW383-W05", "NW383 Ward 5 — Montshioa", true, "REG-NW383"),
  seg("REG-NW383-W12", "NW383 Ward 12 — Danville", true, "REG-NW383"),
  seg("REG-NW383-W18", "NW383 Ward 18 — Lonely Park", true, "REG-NW383"),
  seg("REG-NW383-W24", "NW383 Ward 24 — Tshidilamolomo", true, "REG-NW383"),
];

export const MSC = [
  seg("MSC-VOTE", "Votes", false),
  seg("MSC-V01", "Vote 1 — Executive and Council", true, "MSC-VOTE"),
  seg("MSC-V02", "Vote 2 — Budget and Treasury Office", true, "MSC-VOTE"),
  seg("MSC-V03", "Vote 3 — Corporate Services", true, "MSC-VOTE"),
  seg("MSC-V04", "Vote 4 — Planning and Development", true, "MSC-VOTE"),
  seg("MSC-V05", "Vote 5 — Community and Public Safety", true, "MSC-VOTE"),
  seg("MSC-V06", "Vote 6 — Technical Services — Roads", true, "MSC-VOTE"),
  seg("MSC-V07", "Vote 7 — Technical Services — Water and Sanitation", true, "MSC-VOTE"),
  seg("MSC-V08", "Vote 8 — Technical Services — Electricity", true, "MSC-VOTE"),
  seg("MSC-V09", "Vote 9 — Waste Management", true, "MSC-VOTE"),
];

export const TABLES = {
  project: PROJECTS,
  function: FUNCTIONS,
  funding: FUNDING,
  item: ITEMS,
  costing: COSTING,
  region: REGIONS,
  msc: MSC,
};

export const codesFor = (segmentId) => TABLES[segmentId] || [];
export const lookup = (segmentId, code) => codesFor(segmentId).find((c) => c.code === code) || null;
export const postingCodes = (segmentId) => codesFor(segmentId).filter((c) => c.posting);
export const itemByCode = (code) => ITEMS.find((i) => i.code === code) || null;

// ─── The data string ──────────────────────────────────────────────────────────
// What is submitted to the National Treasury Local Government Database. Seven
// segments, pipe-separated, in regulation order.
export const dataString = (line) =>
  SEGMENTS.map((s) => line[s.id] || "·········").join(" | ");

// ─── Validation ───────────────────────────────────────────────────────────────
// The rules a transaction must satisfy to be mSCOA compliant. Each returns a
// finding or null. Ordered as Treasury's own validation reports them: structure
// first, then cross-segment business rules.
export const RULES = [
  {
    id: "SEG-MISSING",
    severity: "error",
    title: "All seven segments present",
    detail: "A transaction must carry a code for every segment. A blank segment is not a default — the data string is rejected.",
    check: (l) => {
      const missing = SEGMENTS.filter((s) => !l[s.id]);
      return missing.length ? `No ${missing.map((s) => s.name).join(", ")} code` : null;
    },
  },
  {
    id: "SEG-UNKNOWN",
    severity: "error",
    title: "Codes exist in the adopted chart version",
    detail: `Every code must exist in ${CHART_VERSION.name}. A code retired in a later version, or carried over from a legacy chart, fails here.`,
    check: (l) => {
      const bad = SEGMENTS.filter((s) => l[s.id] && !lookup(s.id, l[s.id]));
      return bad.length ? `${bad.map((s) => `${l[s.id]} is not a ${s.name} code`).join("; ")}` : null;
    },
  },
  {
    id: "SEG-NONPOSTING",
    severity: "error",
    title: "Posting level only",
    detail: "A transaction may not post to a rollup level of a segment. This is the most common mSCOA failure, and the hardest to see in a legacy chart.",
    check: (l) => {
      const bad = SEGMENTS
        .map((s) => ({ s, c: lookup(s.id, l[s.id]) }))
        .filter(({ c }) => c && !c.posting);
      return bad.length
        ? bad.map(({ s, c }) => `${c.code} is a rollup level of ${s.name}, not a posting level`).join("; ")
        : null;
    },
  },
  {
    id: "BR-CAP-FUND",
    severity: "error",
    title: "Capital project funded as approved",
    detail: "Expenditure on a capital project must carry the funding source that project was approved against. Spending MIG money on a project funded from own revenue is a grant condition breach, not a coding slip.",
    check: (l) => {
      const p = lookup("project", l.project);
      if (!p?.fundedBy || !l.funding) return null;
      return p.fundedBy !== l.funding
        ? `${p.code} is funded from ${lookup("funding", p.fundedBy)?.name}, but the line carries ${lookup("funding", l.funding)?.name || l.funding}`
        : null;
    },
  },
  {
    id: "BR-GRT-REGION",
    severity: "error",
    title: "Conditional grant spend attributed to a ward",
    detail: "Infrastructure funded from a conditional grant must carry the ward it was spent in. Whole-of-municipality is not an acceptable answer for a capital project.",
    check: (l) => {
      const f = lookup("funding", l.funding);
      const p = lookup("project", l.project);
      if (!f?.conditional || !p?.code?.startsWith("PRJ-CAP")) return null;
      return l.region === "REG-WHOLE"
        ? "Capital grant spend is coded to the whole municipality rather than a ward"
        : null;
    },
  },
  {
    id: "BR-FUNC-VOTE",
    severity: "warning",
    title: "Function consistent with the vote",
    detail: "The function and the vote should describe the same service. A water transaction on the electricity vote usually means a mis-keyed vote, and it distorts the in-year report the council reads.",
    check: (l) => {
      const PAIRS = {
        "FNC-ENERGY": "MSC-V08",
        "FNC-WATER": "MSC-V07",
        "FNC-WASTEW": "MSC-V07",
        "FNC-WASTE": "MSC-V09",
        "FNC-ROADS": "MSC-V06",
        "FNC-FINADM": "MSC-V02",
        "FNC-EXEC": "MSC-V01",
      };
      const want = PAIRS[l.function];
      if (!want || !l.msc) return null;
      return want !== l.msc
        ? `${lookup("function", l.function)?.name} normally sits on ${lookup("msc", want)?.name}, not ${lookup("msc", l.msc)?.name}`
        : null;
    },
  },
  {
    id: "BR-COST-DEFAULT",
    severity: "warning",
    title: "Costing used for secondary allocations only",
    detail: "A secondary cost code on a primary transaction double-counts the expenditure once the recovery journal is processed.",
    check: (l) => {
      const c = lookup("costing", l.costing);
      const i = itemByCode(l.item);
      if (!c || c.code === "CST-DEF") return null;
      return i && i.type !== "expenditure"
        ? `${c.name} is a secondary cost allocation, but the item is ${i.type}`
        : null;
    },
  },
];

// Validate one line. Returns [] when compliant.
export function validate(line) {
  return RULES.map((r) => {
    const found = r.check(line);
    return found ? { rule: r.id, severity: r.severity, title: r.title, detail: found } : null;
  }).filter(Boolean);
}

export const isCompliant = (line) => !validate(line).some((f) => f.severity === "error");

// Summary across a set of lines, as the validation report presents it.
export function validationSummary(lines) {
  const findings = lines.flatMap((l) => validate(l).map((f) => ({ ...f, line: l })));
  const errors = findings.filter((f) => f.severity === "error");
  const warnings = findings.filter((f) => f.severity === "warning");
  const failedLines = new Set(errors.map((f) => f.line.id));
  return {
    findings,
    errors,
    warnings,
    byRule: RULES.map((r) => ({
      ...r,
      count: findings.filter((f) => f.rule === r.id).length,
    })).filter((r) => r.count > 0),
    lines: lines.length,
    failed: failedLines.size,
    passed: lines.length - failedLines.size,
    compliant: errors.length === 0,
  };
}
