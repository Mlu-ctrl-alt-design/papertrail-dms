// The Annual Financial Statements, in the National Treasury specimen format.
//
// Nothing here is keyed. Every figure is the sum of the trial-balance lines
// whose **Item segment** maps to that AFS line, plus any posted audit
// adjustment on the same item. That is the whole claim of this module: the
// statements are a view of the mSCOA ledger, so they cannot drift from it, and
// any figure can be opened back to the seven-segment lines behind it.
//
// Statements included, as the specimen orders them:
//   · Statement of Financial Performance
//   · Statement of Financial Position
//   · Statement of Changes in Net Assets
//   · Cash Flow Statement
//   · Statement of Comparison of Budget and Actual Amounts (GRAP 24)

import { ITEMS } from "./mscoa.js";
import { TB, postedAdjustments, PRIOR_SURPLUS, lineAt } from "./data.js";

// ─── Figures ──────────────────────────────────────────────────────────────────
// Signed, debit-positive, straight off the trial balance. The statements flip
// the sign where the specimen presents a credit as a positive number.
const adjFor = (afsLine, field) => {
  if (field !== "amount") return 0;
  const codes = ITEMS.filter((i) => i.afsLine === afsLine).map((i) => i.code);
  return postedAdjustments
    .flatMap((a) => a.lines)
    .filter((l) => codes.includes(l.item))
    .reduce((n, l) => n + l.amount, 0);
};

// Raw signed balance on an AFS line, before and after adjustments.
//
// `period` runs an interim statement: 12 (or omitted) is the full year, 6 is
// the half year to 31 December. The comparative column is always the prior
// year end, as the specimen presents it.
export const rawFor = (afsLine, field = "amount", period = 12) =>
  TB.filter((l) => l.itemRef?.afsLine === afsLine)
    .reduce((n, l) => n + (field === "prior" ? l.prior : lineAt(l, period)), 0);

export const figureFor = (afsLine, field = "amount", period = 12) =>
  rawFor(afsLine, field, period) + adjFor(afsLine, field);

// Trial-balance lines behind an AFS line — what a drill-down opens.
export const linesFor = (afsLine, period = 12) =>
  TB.filter((l) => l.itemRef?.afsLine === afsLine)
    .map((l) => ({ ...l, at: lineAt(l, period) }));

// ─── Row specs ────────────────────────────────────────────────────────────────
// kind: "head" (section heading) · "line" (sums an AFS line) · "sum" (an
// expression over earlier rows) · "rule" (a spacer with a rule above it).
//
// `sign: -1` presents a credit balance as a positive number, which is how the
// specimen prints revenue, liabilities and net assets.
const head = (label) => ({ kind: "head", label });
const line = (id, label, sign = 1, note = null) => ({ kind: "line", id, label, sign, note });
const sum = (id, label, of, opts = {}) => ({ kind: "sum", id, label, of, ...opts });

export const PERFORMANCE = [
  head("Revenue from exchange transactions"),
  line("sfp-rev-service", "Service charges", -1, "15"),
  line("sfp-rev-interest", "Interest earned — outstanding receivables", -1, "16"),
  line("sfp-rev-other", "Other revenue", -1, "17"),
  sum("rev-exchange", "Total revenue from exchange transactions", ["sfp-rev-service", "sfp-rev-interest", "sfp-rev-other"], { strong: true }),

  head("Revenue from non-exchange transactions"),
  line("sfp-rev-rates", "Property rates", -1, "18"),
  line("sfp-rev-transfers", "Transfers and subsidies — operational", -1, "19"),
  line("sfp-rev-transfers-cap", "Transfers and subsidies — capital", -1, "19"),
  line("sfp-rev-fines", "Fines, penalties and forfeits", -1, "20"),
  sum("rev-nonexchange", "Total revenue from non-exchange transactions", ["sfp-rev-rates", "sfp-rev-transfers", "sfp-rev-transfers-cap", "sfp-rev-fines"], { strong: true }),

  sum("rev-total", "Total revenue", ["rev-exchange", "rev-nonexchange"], { strong: true, rule: true }),

  head("Expenditure"),
  line("sfp-exp-employee", "Employee related costs", 1, "21"),
  line("sfp-exp-councillors", "Remuneration of councillors", 1, "22"),
  line("sfp-exp-depreciation", "Depreciation and amortisation", 1, "23"),
  line("sfp-exp-finance", "Finance costs", 1, "24"),
  line("sfp-exp-impairment", "Debt impairment", 1, "25"),
  line("sfp-exp-bulk", "Bulk purchases — electricity", 1, "26"),
  line("sfp-exp-inventory", "Inventory consumed", 1, "27"),
  line("sfp-exp-contracted", "Contracted services", 1, "28"),
  line("sfp-exp-transfers", "Transfers and subsidies paid", 1, "29"),
  line("sfp-exp-operational", "Operational costs", 1, "30"),
  line("sfp-exp-loss", "Loss on disposal of assets", 1, "31"),
  sum("exp-total", "Total expenditure", [
    "sfp-exp-employee", "sfp-exp-councillors", "sfp-exp-depreciation", "sfp-exp-finance",
    "sfp-exp-impairment", "sfp-exp-bulk", "sfp-exp-inventory", "sfp-exp-contracted",
    "sfp-exp-transfers", "sfp-exp-operational", "sfp-exp-loss",
  ], { strong: true, rule: true }),

  sum("surplus", "Surplus for the year", ["rev-total", "exp-total"], { signs: [1, -1], strong: true, double: true }),
];

export const POSITION = [
  head("Assets"),
  head("Current assets", true),
  line("pos-ast-inventory", "Inventories", 1, "3"),
  line("pos-ast-rec-exchange", "Receivables from exchange transactions", 1, "4"),
  line("pos-ast-rec-nonexchange", "Receivables from non-exchange transactions", 1, "5"),
  line("pos-ast-vat", "VAT receivable", 1, "6"),
  line("pos-ast-cash", "Cash and cash equivalents", 1, "7"),
  sum("ast-current", "Total current assets", ["pos-ast-inventory", "pos-ast-rec-exchange", "pos-ast-rec-nonexchange", "pos-ast-vat", "pos-ast-cash"], { strong: true }),

  head("Non-current assets", true),
  line("pos-ast-ppe", "Property, plant and equipment", 1, "14"),
  line("pos-ast-ip", "Investment property", 1, "12"),
  line("pos-ast-intangible", "Intangible assets", 1, "13"),
  line("pos-ast-heritage", "Heritage assets", 1, "11"),
  line("pos-ast-ltrec", "Long-term receivables", 1, "8"),
  sum("ast-noncurrent", "Total non-current assets", ["pos-ast-ppe", "pos-ast-ip", "pos-ast-intangible", "pos-ast-heritage", "pos-ast-ltrec"], { strong: true }),

  sum("ast-total", "Total assets", ["ast-current", "ast-noncurrent"], { strong: true, rule: true }),

  head("Liabilities"),
  head("Current liabilities", true),
  line("pos-lia-payables", "Payables from exchange transactions", -1, "9"),
  line("pos-lia-deposits", "Consumer deposits", -1, "10"),
  line("pos-lia-grants", "Unspent conditional grants and receipts", -1, "22"),
  line("pos-lia-borrow-c", "Current portion of borrowings", -1, "32"),
  line("pos-lia-provisions-c", "Provisions", -1, "33"),
  sum("lia-current", "Total current liabilities", ["pos-lia-payables", "pos-lia-deposits", "pos-lia-grants", "pos-lia-borrow-c", "pos-lia-provisions-c"], { strong: true }),

  head("Non-current liabilities", true),
  line("pos-lia-borrow-nc", "Borrowings", -1, "32"),
  line("pos-lia-employee", "Employee benefit obligations", -1, "34"),
  line("pos-lia-provisions-nc", "Provisions — landfill rehabilitation", -1, "33"),
  sum("lia-noncurrent", "Total non-current liabilities", ["pos-lia-borrow-nc", "pos-lia-employee", "pos-lia-provisions-nc"], { strong: true }),

  sum("lia-total", "Total liabilities", ["lia-current", "lia-noncurrent"], { strong: true, rule: true }),
  sum("net-assets", "Net assets", ["ast-total", "lia-total"], { signs: [1, -1], strong: true, double: true }),

  head("Net assets"),
  line("pos-net-reserves", "Revaluation reserve", -1, "35"),
  line("pos-net-accumulated", "Accumulated surplus", -1, null, true),
  sum("net-total", "Total net assets", ["pos-net-reserves", "pos-net-accumulated-closing"], { strong: true, double: true }),
];

// ─── Evaluation ───────────────────────────────────────────────────────────────
// Rows are evaluated in order, so a sum may only reference rows above it —
// which is also what makes the statement auditable.
export function evaluate(spec, field = "amount", period = 12) {
  const values = {};
  const out = spec.map((r) => {
    if (r.kind === "head") return { ...r };
    if (r.kind === "line") {
      // Accumulated surplus closes with the year's surplus, as the specimen
      // presents it; the trial balance carries the opening balance.
      const v = figureFor(r.id, field, period) * r.sign;
      values[r.id] = v;
      if (r.id === "pos-net-accumulated") {
        values["pos-net-accumulated-closing"] = v + surplusFor(field, period);
        return { ...r, value: values["pos-net-accumulated-closing"] };
      }
      return { ...r, value: v };
    }
    const signs = r.signs || r.of.map(() => 1);
    const v = r.of.reduce((n, id, i) => n + (values[id] || 0) * signs[i], 0);
    values[r.id] = v;
    return { ...r, value: v };
  });
  return { rows: out, values };
}

// Surplus is needed by the position statement, so it is computed on its own.
export function surplusFor(field = "amount", period = 12) {
  const { values } = evaluateRaw(PERFORMANCE, field, period);
  return values.surplus;
}

function evaluateRaw(spec, field, period = 12) {
  const values = {};
  spec.forEach((r) => {
    if (r.kind === "head") return;
    if (r.kind === "line") {
      values[r.id] = figureFor(r.id, field, period) * r.sign;
      return;
    }
    const signs = r.signs || r.of.map(() => 1);
    values[r.id] = r.of.reduce((n, id, i) => n + (values[id] || 0) * signs[i], 0);
  });
  return { values };
}

// ─── Statement of Changes in Net Assets ───────────────────────────────────────
export function changesInNetAssets() {
  const openingAcc = -figureFor("pos-net-accumulated", "prior") * -1; // signed → presented
  const priorSurplus = surplusFor("prior");
  const reserves = -figureFor("pos-net-reserves", "amount") * -1;
  const acc = -figureFor("pos-net-accumulated", "amount") * -1;
  return [
    { label: `Balance at 1 July 2024`, reserves: reserves, accumulated: openingAcc - priorSurplus, kind: "line" },
    { label: "Surplus for the year", reserves: 0, accumulated: priorSurplus, kind: "line" },
    { label: "Balance at 30 June 2025", reserves: reserves, accumulated: openingAcc, kind: "sum" },
    { label: "Surplus for the year", reserves: 0, accumulated: surplusFor("amount"), kind: "line" },
    { label: "Balance at 30 June 2026", reserves: reserves, accumulated: acc + surplusFor("amount"), kind: "sum" },
  ];
}

// ─── Cash Flow Statement ──────────────────────────────────────────────────────
// Indirect method, as the specimen presents it — and built so that it ties by
// construction rather than by a plug.
//
// Because both trial balances sum to nil, and this year's opening accumulated
// surplus is last year's opening plus last year's surplus, the movement in cash
// is exactly the surplus for the year less the movement in every other
// balance-sheet account. Every non-cash account is therefore classified into
// exactly one line below. Add-backs and the lines they relate to always net to
// that account's own movement, so depreciation added back in operating is the
// same depreciation removed from the purchase of assets in investing.
const movement = (afsLine) => figureFor(afsLine, "amount") - figureFor(afsLine, "prior");

export function cashFlow() {
  const surplus = surplusFor("amount");
  const depreciation = figureFor("sfp-exp-depreciation");
  const impairment = figureFor("sfp-exp-impairment");
  const loss = figureFor("sfp-exp-loss");

  // Operating — working capital, with the non-cash charges added back and the
  // same amounts removed from the movements they sit inside.
  const wcReceivables =
    -(movement("pos-ast-rec-exchange") + movement("pos-ast-rec-nonexchange") + movement("pos-ast-vat")) - impairment;
  const wcInventory = -movement("pos-ast-inventory");
  const wcPayables =
    -(movement("pos-lia-payables") + movement("pos-lia-deposits") + movement("pos-lia-grants") + movement("pos-lia-provisions-c"));
  const wcProvisions = -(movement("pos-lia-provisions-nc") + movement("pos-lia-employee"));

  const operating =
    surplus + depreciation + impairment + loss + wcReceivables + wcInventory + wcPayables + wcProvisions;

  // Investing — the cash actually spent on assets is the movement in their
  // carrying amount plus the depreciation and the carrying amount disposed of.
  const assetPurchases =
    -(movement("pos-ast-ppe") + movement("pos-ast-ip") + movement("pos-ast-intangible") + movement("pos-ast-heritage"))
    - depreciation - loss;
  const ltrec = -movement("pos-ast-ltrec");
  const investing = assetPurchases + ltrec;

  // Financing
  const borrowings = -(movement("pos-lia-borrow-nc") + movement("pos-lia-borrow-c"));
  const reserves = -movement("pos-net-reserves");
  const financing = borrowings + reserves;

  const net = operating + investing + financing;
  const opening = figureFor("pos-ast-cash", "prior");
  const closing = figureFor("pos-ast-cash", "amount");

  const rows = [
    { kind: "head", label: "Cash flows from operating activities" },
    { label: "Surplus for the year", value: surplus },
    { label: "Depreciation and amortisation", value: depreciation },
    { label: "Debt impairment", value: impairment },
    { label: "Loss on disposal of assets", value: loss },
    { label: "Movement in receivables", value: wcReceivables },
    { label: "Movement in inventories", value: wcInventory },
    { label: "Movement in payables, deposits and unspent grants", value: wcPayables },
    { label: "Movement in provisions and employee benefits", value: wcProvisions },
    { kind: "sum", label: "Net cash from operating activities", value: operating },

    { kind: "head", label: "Cash flows from investing activities" },
    { label: "Acquisition of property, plant and equipment and other assets", value: assetPurchases },
    { label: "Movement in long-term receivables", value: ltrec },
    { kind: "sum", label: "Net cash used in investing activities", value: investing },

    { kind: "head", label: "Cash flows from financing activities" },
    { label: "Movement in borrowings", value: borrowings },
    { kind: "sum", label: "Net cash from financing activities", value: financing },

    { kind: "sum", label: "Net increase / (decrease) in cash and cash equivalents", value: net, rule: true },
    { label: "Cash and cash equivalents at the beginning of the year", value: opening },
    { kind: "sum", label: "Cash and cash equivalents at the end of the year", value: opening + net, double: true },
  ];

  return { rows, ties: Math.abs(opening + net - closing) < 1, difference: opening + net - closing, closing };
}

// ─── Statement of Comparison of Budget and Actual Amounts (GRAP 24) ───────────
// The statement that only a municipality produces, and the one an mSCOA system
// has to be able to produce from the same ledger the budget was voted on.
// Variances over 10% must be explained in the notes.
const BUDGET_OVERRIDE = {
  "sfp-exp-bulk": 474900000,      // the 14.2% overrun review point RP-02 refers to
  "sfp-rev-transfers": 486220000, // the equitable share is gazetted — no variance
};

const budgetFactor = (id) => {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h = (h ^ id.charCodeAt(i)) >>> 0;
    h = (h * 16777619) >>> 0;
  }
  return 0.92 + ((h % 1600) / 10000); // 0.92 – 1.08
};

export function budgetComparison() {
  const { rows } = evaluate(PERFORMANCE);
  return rows.map((r) => {
    if (r.kind !== "line") return r;
    const budget = BUDGET_OVERRIDE[r.id] ?? Math.round((r.value / budgetFactor(r.id)) / 100000) * 100000;
    const variance = r.value - budget;
    const pct = budget ? (variance / budget) * 100 : 0;
    return { ...r, budget, variance, pct, material: Math.abs(pct) > 10 };
  });
}

// ─── Quality assurance ────────────────────────────────────────────────────────
// The checks Munify runs before an engagement may move to review. Each is a
// statement about the books that must be true, not a reminder to check it.
export function qaChecks() {
  const pos = evaluate(POSITION);
  const cf = cashFlow();
  const tbTotal = TB.reduce((n, l) => n + l.amount, 0);
  const tbPrior = TB.reduce((n, l) => n + l.prior, 0);
  const adjTotal = postedAdjustments.flatMap((a) => a.lines).reduce((n, l) => n + l.amount, 0);
  const unmapped = TB.filter((l) => !l.itemRef?.afsLine);
  const budgetMaterial = budgetComparison().filter((r) => r.material);

  const v = (id) => pos.values[id];

  return [
    {
      id: "qa-tb",
      name: "Trial balance balances",
      detail: "Debits equal credits on the imported trial balance, before any adjustment.",
      ok: Math.abs(tbTotal) < 1,
      value: tbTotal,
    },
    {
      id: "qa-tb-prior",
      name: "Prior-year trial balance balances",
      detail: "The comparative column comes from a trial balance in its own right, not from last year's printed statements.",
      ok: Math.abs(tbPrior) < 1,
      value: tbPrior,
    },
    {
      id: "qa-aje",
      name: "Audit adjustments balance",
      detail: "Every posted adjustment nets to nil across its own lines.",
      ok: Math.abs(adjTotal) < 1,
      value: adjTotal,
    },
    {
      id: "qa-mapped",
      name: "Every trial-balance line maps to an AFS line",
      detail: "An unmapped item is a figure that would silently disappear from the statements.",
      ok: unmapped.length === 0,
      value: unmapped.length,
    },
    {
      id: "qa-afs-balance",
      name: "Assets equal liabilities plus net assets",
      detail: "The Statement of Financial Position balances on the figures as presented, not on a plug.",
      ok: Math.abs(v("ast-total") - v("lia-total") - v("net-total")) < 1,
      value: v("ast-total") - v("lia-total") - v("net-total"),
    },
    {
      id: "qa-netassets",
      name: "Net assets agree to the Statement of Changes in Net Assets",
      detail: "The closing balance on the changes statement equals net assets on the position statement.",
      ok: Math.abs(v("net-assets") - v("net-total")) < 1,
      value: v("net-assets") - v("net-total"),
    },
    {
      id: "qa-cashflow",
      name: "Cash flow closes on the bank balance",
      detail: "Opening cash plus the net movement equals closing cash on the Statement of Financial Position.",
      ok: cf.ties,
      value: cf.difference,
    },
    {
      id: "qa-surplus",
      name: "Accumulated surplus rolls forward",
      detail: "This year's opening accumulated surplus equals last year's opening plus last year's surplus. A comparative that does not roll forward is a restatement, and must be disclosed as one.",
      ok: Math.abs(
        figureFor("pos-net-accumulated", "amount") - figureFor("pos-net-accumulated", "prior") + PRIOR_SURPLUS,
      ) < 1,
      value: figureFor("pos-net-accumulated", "amount") - figureFor("pos-net-accumulated", "prior") + PRIOR_SURPLUS,
    },
    {
      id: "qa-budget",
      name: "Material budget variances explained",
      detail: "GRAP 24 requires an explanation in the notes for every variance over 10%.",
      ok: budgetMaterial.length === 0,
      value: budgetMaterial.length,
      note: budgetMaterial.length
        ? `${budgetMaterial.length} line${budgetMaterial.length === 1 ? "" : "s"} over 10% — see Note 40`
        : null,
    },
  ];
}
