// The two guided walkthroughs, as data.
//
// The client asked specifically about automatic depreciation and about deferred
// expenses, and asked to be walked through them rather than shown the finished
// screens. So each track is the real process, step by step: what you enter, what
// the system works out, what it posts, which rule posted it, and what moved as a
// result.
//
// Every step that *does* something does it to the real ledger through the same
// engine functions the ordinary screens use — `run(state) → state`, pure, so
// check.mjs can replay a whole track headlessly and assert that walking it lands
// on the scripted figures. A walkthrough that demonstrated a parallel mock would
// be worth nothing.

import { FY, monthEnd, monthKey } from "../config.js";
import {
  amortisationPlan, createAsset, createSupplierInvoice, depreciationPlan,
  openPeriod, runAmortisation, runDepreciation,
} from "../engine/actions.js";
import { accountType } from "../engine/coa.js";
import { ASSET_B_INPUT, DEFERRAL_C, DEFERRAL_D_INPUT } from "../seed/scripted.js";

// ─── Subjects ─────────────────────────────────────────────────────────────────
// The thing each track is walking. Null until the step that creates it has run,
// which is what lets a step know whether it is still ahead or already behind.

export const walkAsset = (state) =>
  state.assets.find((a) => a.name === ASSET_B_INPUT.name) || null;

export const walkDeferral = (state) =>
  state.deferrals.find((d) => d.ref === DEFERRAL_D_INPUT.ref) || null;

// The two long-running examples, used by the "after ten months" steps: a new
// asset and a new deferral have one period of history, which is not enough to
// show a schedule doing its work.
export const seasonedAsset = (state) => state.assets.find((a) => a.id === "FA-0001");
export const seasonedDeferral = (state) => state.deferrals.find((d) => d.id === DEFERRAL_C.id);

// ─── Proofs ───────────────────────────────────────────────────────────────────

// How much of a journal reached the income statement. For a capitalisation or a
// deferred invoice the answer is nil, and saying so with a figure read off the
// journal beats asserting it in a sentence.
export function plEffect(journal) {
  if (!journal) return null;
  return journal.lines.reduce((total, l) => {
    const t = accountType(l.account);
    if (t !== "income" && t !== "cos" && t !== "expense") return total;
    return total + l.debit - l.credit;
  }, 0);
}

export const journalFor = (state, type, id, period) =>
  state.ledger.journals.find(
    (j) => j.source?.type === type && j.source.id === id && (!period || j.source.period === period),
  ) || null;

// ─── Depreciation ─────────────────────────────────────────────────────────────

const depreciationSteps = [
  {
    id: "what-you-enter",
    title: "What somebody actually types",
    say: "Three things, and only three: what it cost, when it went into service, and what kind of thing it is. Everything after this is the system's problem, not a person's.",
    evidence: "asset-inputs",
    link: { label: "Fixed Assets", path: "assets" },
  },
  {
    id: "capitalise",
    title: "Capitalise it",
    say: "The cost goes onto the balance sheet. Watch the income statement: it does not move. An asset is not an expense — it becomes one, slowly, and that is the whole of this process.",
    evidence: "acquisition",
    action: {
      label: "Capitalise the kitchen equipment",
      verb: "Capitalising",
      done: (state) => !!walkAsset(state),
      run: (state) => createAsset(state, ASSET_B_INPUT).state,
      after: "Acquisition journal posted. Nothing reached the income statement.",
    },
    link: { label: "the asset record", path: "assets" },
  },
  {
    id: "schedule",
    title: "The schedule builds itself",
    say: "Forty-eight monthly charges, generated from the cost and the category's useful life. Nobody typed a row of this, and nobody will have to maintain it.",
    evidence: "asset-schedule",
  },
  {
    id: "mapping",
    title: "Which accounts it will use, and why",
    say: "The run does not have the accounts written into it. It reads them off the asset's category through this ledger entry mapping — that is what the Account Field column means. Change the category, and the postings follow.",
    evidence: "asset-mapping",
    link: { label: "Ledger Mapping", path: "mapping/FA-DEP" },
  },
  {
    id: "run",
    title: "Run the depreciation",
    say: "It tells me what it is about to post before it posts anything — every asset, which charge of how many, and the total. Then it posts one journal per asset, so each one balances inside its own company and branch.",
    evidence: "dep-run",
    action: {
      label: "Run depreciation for the open period",
      verb: "Running depreciation",
      done: (state) => depreciationPlan(state).journalCount === 0,
      run: (state) => runDepreciation(state).state,
      after: "Depreciation posted. The period is still open — running the charge and closing the month are two different things.",
    },
    link: { label: "Period Close", path: "period-close" },
  },
  {
    id: "asset-moved",
    title: "What moved on the asset",
    say: "Cost less accumulated depreciation is the net book value — the figure in your email. It is not stored anywhere. It is the cost, less every charge the system has posted against this asset, worked out when you look at it.",
    evidence: "asset-after",
  },
  {
    id: "ledger",
    title: "What moved in the ledger",
    say: "And here is the same charge in the general ledger, against the rule that posted it. From a net book value to the journal to the configuration, without leaving the audit trail.",
    evidence: "asset-ledger",
    link: { label: "General Ledger", path: "ledger" },
  },
  {
    id: "statements",
    title: "What moved on the statements",
    say: "Depreciation in the income statement, the asset at net book value on the balance sheet, and added back on the cash flow — because no cash moved. One run, three statements, consistent.",
    evidence: "asset-statements",
    link: { label: "Reports", path: "reports" },
  },
  {
    id: "ten-months",
    title: "And what it looks like after ten months",
    say: "This is the delivery vehicle, which has been doing this since January. Ten charges posted, fifty to go, and the net book value falls by three million a month whether or not anybody opens the system.",
    evidence: "asset-seasoned",
    link: { label: "the Hiace", path: "assets/FA-0001" },
  },
];

// ─── Deferrals ────────────────────────────────────────────────────────────────

const deferralSteps = [
  {
    id: "the-invoice",
    title: "The problem",
    say: "A supplier invoice paid in one go that buys twelve months of something. Put it in the income statement on the day it arrives and you have understated eleven months and overstated one.",
    evidence: "deferral-inputs",
    link: { label: "Deferred Expenses", path: "deferrals" },
  },
  {
    id: "the-flag",
    title: "One flag and two dates",
    say: "This is the entire difference between an ordinary invoice and a deferred one. The flag picks a different ledger entry mapping — same document, same two-line grid, one condition — and the dates build the schedule.",
    evidence: "deferral-mappings",
    link: { label: "Ledger Mapping", path: "mapping/AP-INV-DEF" },
  },
  {
    id: "capture",
    title: "Capture it",
    say: "The cost lands on the balance sheet as a prepayment. Again, watch the income statement: nothing. The money is spent and the expense has not happened yet, which is exactly the truth.",
    evidence: "deferral-capture",
    action: {
      label: "Capture the deferred invoice",
      verb: "Capturing",
      done: (state) => !!walkDeferral(state),
      run: (state) => createSupplierInvoice(state, DEFERRAL_D_INPUT).state,
      after: "Invoice posted to the prepayment account. The income statement has not moved.",
    },
  },
  {
    id: "schedule",
    title: "The schedule, from two dates",
    say: "Twelve equal slices across the cover period. The last one absorbs any rounding, so the schedule adds up to the invoice exactly — an accountant will add this column up.",
    evidence: "deferral-schedule",
  },
  {
    id: "run",
    title: "Run the amortisation",
    say: "Its own run, owned by prepayments, with the same review first. One journal per deferral, dated the last day of the period.",
    evidence: "amo-run",
    action: {
      label: "Run amortisation for the open period",
      verb: "Running amortisation",
      done: (state) => amortisationPlan(state).journalCount === 0,
      run: (state) => runAmortisation(state).state,
      after: "Amortisation posted. One slice has moved from the balance sheet to the income statement.",
    },
    link: { label: "Period Close", path: "period-close" },
  },
  {
    id: "moved",
    title: "One slice moved",
    say: "Debit the expense, credit the prepayment. That single journal is the whole mechanism, and it will post itself eleven more times without anybody asking it to.",
    evidence: "deferral-after",
  },
  {
    id: "ledger",
    title: "The prepayment account, walking down",
    say: "This is the account an auditor asks for. The invoice goes on at the top, and every month takes a slice off, with the rule that posted it against each line.",
    evidence: "deferral-ledger",
    link: { label: "General Ledger", path: "ledger/1200" },
  },
  {
    id: "split",
    title: "Nothing is ever lost",
    say: "At every month end, what is still prepaid plus what has been expensed is exactly the invoice. The system cannot lose a shilling between the two, because one of them is the other subtracted from the total.",
    evidence: "deferral-split",
  },
  {
    id: "statements",
    title: "Where it shows up",
    say: "A prepayment under current assets that shrinks every month, and an expense in the income statement that grows by the same amount. Your medical insurance example, running.",
    evidence: "deferral-statements",
    link: { label: "Reports", path: "reports" },
  },
];

export const TRACKS = [
  {
    id: "depreciation",
    label: "Automated depreciation",
    request: "Purchase of fixed assets depreciated over their useful life with auto depreciation applied to get the NBV of the items",
    summary: "Buy an asset, watch the schedule build itself, run the charge, and follow it to the net book value and into the three statements.",
    steps: depreciationSteps,
    home: "assets",
  },
  {
    id: "deferral",
    label: "Deferred expenses",
    request: "An invoice of expense deferral with auto amortization over a period of time",
    summary: "Capture a prepaid invoice, see the schedule built from two dates, release one slice, and follow the prepayment down the account.",
    steps: deferralSteps,
    home: "deferrals",
  },
];

export const track = (id) => TRACKS.find((t) => t.id === id);

// A step is "done" when its action has run, and has nothing to do when it has no
// action at all.
export const stepDone = (step, state) => (step.action ? step.action.done(state) : true);

// Where the walkthrough has got to: the first step whose action is still
// outstanding, or the end.
export function firstOutstanding(trackDef, state) {
  const i = trackDef.steps.findIndex((s) => s.action && !s.action.done(state));
  return i === -1 ? trackDef.steps.length - 1 : i;
}

// The period the walkthrough is talking about, and the year-to-date window the
// evidence panels read through.
export const walkPeriod = (state) => openPeriod(state);
export const walkWindow = (state) => ({ from: FY.start, to: monthEnd(lastTouched(state)) });

// Statements are shown to the end of whichever month the walkthrough has reached,
// so that a charge posted a moment ago is actually inside the window.
const lastTouched = (state) => {
  const open = openPeriod(state);
  return monthKey(state.closedThrough) >= open ? state.closedThrough : open;
};
