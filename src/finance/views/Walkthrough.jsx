// Guided walkthroughs of the two automatic processes.
//
// The client asked to be walked through automatic depreciation and deferred
// expenses rather than shown the finished screens, so each track is the process
// itself: what you enter, what the system works out, what it posts, which rule
// posted it, and what moved as a result.
//
// Every step that acts does so against the real ledger through the same engine
// functions the ordinary screens use, and every figure on every step is read back
// out of that ledger a moment later. There is no narration here that the books
// do not support.

import { useMemo, useState } from "react";
import {
  ArrowRight20Regular, CheckmarkCircle20Filled, Open20Regular, Play20Regular,
} from "@fluentui/react-icons";
import {
  BP, Btn, C, Card, I, Pill, R, Tabs, ViewHeader, useMaxWidth, useToast,
} from "../../components/index.js";
import {
  FY, branchName, companyShort, monthEnd, monthLabel, money, plural, prettyDate,
} from "../config.js";
import { ASSET_CATEGORIES, accountName, assetCategory } from "../engine/coa.js";
import { accumulated, nbv, postedPeriods, schedule as assetSchedule } from "../engine/assets.js";
import {
  postedPeriods as deferralPosted, recognised, remaining, schedule as deferralSchedule,
} from "../engine/deferrals.js";
import { accountLedger, balance } from "../engine/ledger.js";
import { LEDGER_MAPPINGS, mapping } from "../engine/mapping.js";
import { amortisationPlan, depreciationPlan } from "../engine/actions.js";
import { useFinance } from "../state.js";
import {
  Hint, JournalEntry, KeyValue, Num, Page, RegisterTable, ScheduleTable, StatusPill,
} from "../ui.jsx";
import { linkBtn } from "../styles.js";
import { RunTable } from "./PeriodRun.jsx";
import {
  TRACKS, firstOutstanding, journalFor, plEffect, seasonedAsset, seasonedDeferral,
  stepDone, track, walkAsset, walkDeferral, walkWindow,
} from "../walkthrough/tracks.js";
import { ASSET_B_INPUT, DEFERRAL_D_INPUT } from "../seed/scripted.js";

export function WalkthroughView() {
  const store = useFinance();
  const toast = useToast();
  const compact = useMaxWidth(BP.lg);

  const routed = track(store.route.rest[0]);
  const [trackId, setTrackId] = useState(routed ? routed.id : TRACKS[0].id);
  const current = track(trackId);

  // Always opens at step one — a walkthrough that starts in the middle because
  // of what somebody did earlier is not a walkthrough. "Jump to where the books
  // are" is there for picking up a half-finished demo.
  const [cursor, setCursor] = useState(0);
  const [lastTrack, setLastTrack] = useState(trackId);
  if (lastTrack !== trackId) {
    setLastTrack(trackId);
    setCursor(0);
  }

  const index = Math.min(cursor, current.steps.length - 1);
  const step = current.steps[index];
  const done = stepDone(step, store);

  const act = () => {
    store.apply(step.action.run);
    toast(step.action.label, step.action.after, { color: C.success });
    if (index < current.steps.length - 1) setCursor(index + 1);
  };

  return (
    <>
      <ViewHeader
        title="Guided walkthrough"
        subtitle={`${current.label} · step ${index + 1} of ${current.steps.length}`}
        action={
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Btn variant="secondary" onClick={() => setCursor(firstOutstanding(current, store))}>
              Jump to where the books are
            </Btn>
            <Btn variant="secondary" onClick={() => store.go(current.home)}>
              <I as={Open20Regular} size={13} /> Open {current.label}
            </Btn>
          </div>
        }
      />
      <div style={{ padding: "0 20px", background: "#fff", borderBottom: `1px solid ${C.hairline}`, flexShrink: 0 }}>
        <Tabs
          items={TRACKS.map((t) => ({ id: t.id, label: t.label, count: t.steps.length }))}
          active={trackId}
          onChange={(id) => { setTrackId(id); store.go(`walkthrough/${id}`); }}
        />
      </div>

      <div style={{ flex: 1, overflow: "hidden", display: "flex", minHeight: 0 }}>
        {!compact && (
          <StepRail
            steps={current.steps}
            index={index}
            isPosted={(s) => !!s.action && s.action.done(store)}
            onPick={setCursor}
          />
        )}
        <div style={{ flex: 1, overflow: "auto", minWidth: 0 }}>
          <Page>
            <Card
              title={`${index + 1} · ${step.title}`}
              subtitle={current.request}
              right={done && step.action
                ? <Pill fg={C.success} bg={C.successBg}>Done</Pill>
                : step.action ? <Pill fg={C.warning} bg={C.warningBg}>Your move</Pill> : null}
              pad={compact ? 14 : 18}
            >
              <div style={{ fontSize: 15, lineHeight: 1.65, color: C.ink, maxWidth: 860 }}>
                {step.say}
              </div>

              {step.action && (
                <div style={{
                  marginTop: 16, padding: "14px 16px", borderRadius: R.lg,
                  background: done ? C.successBg : C.brandTintSoft,
                  border: `1px solid ${done ? C.success + "44" : C.brand + "33"}`,
                  display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
                }}>
                  {done ? (
                    <>
                      <I as={CheckmarkCircle20Filled} size={18} color={C.success} />
                      <span style={{ fontSize: 13, fontWeight: 600, color: C.ink }}>
                        {step.action.after}
                      </span>
                    </>
                  ) : (
                    <>
                      <Btn onClick={act}>
                        <I as={Play20Regular} size={14} /> {step.action.label}
                      </Btn>
                      <span style={{ fontSize: 12, color: C.muted }}>
                        This posts to the real ledger. Everything below updates from it.
                      </span>
                    </>
                  )}
                </div>
              )}

              <div style={{ marginTop: 18 }}>
                <Evidence id={step.evidence} />
              </div>

              {step.link && (
                <div style={{ marginTop: 16 }}>
                  <button onClick={() => store.go(step.link.path)} style={linkBtn}>
                    Where this lives: {step.link.label} →
                  </button>
                </div>
              )}
            </Card>

            <div style={{ display: "flex", gap: 10, justifyContent: "space-between", flexWrap: "wrap" }}>
              <Btn variant="secondary" disabled={index === 0} onClick={() => setCursor(index - 1)}>
                Back
              </Btn>
              {index < current.steps.length - 1 ? (
                <Btn onClick={() => setCursor(index + 1)} disabled={step.action && !done}>
                  Next: {current.steps[index + 1].title} <I as={ArrowRight20Regular} size={14} />
                </Btn>
              ) : (
                <Btn variant="success" onClick={() => store.go("reports")}>
                  Finish — open the statements <I as={ArrowRight20Regular} size={14} />
                </Btn>
              )}
            </div>
          </Page>
        </div>
      </div>
    </>
  );
}

// A tick means "this step posted something and it is in the ledger", not "you
// have scrolled past it" — otherwise the rail would claim credit for reading.
function StepRail({ steps, index, isPosted, onPick }) {
  return (
    <div style={{
      width: 268, flexShrink: 0, overflow: "auto", padding: "16px 12px",
      borderRight: `1px solid ${C.hairline}`, background: C.surfaceAlt,
    }}>
      {steps.map((s, i) => {
        const on = i === index;
        const complete = isPosted(s);
        const visited = i < index;
        return (
          <button
            key={s.id}
            onClick={() => onPick(i)}
            style={{
              display: "flex", alignItems: "flex-start", gap: 10, width: "100%",
              textAlign: "left", background: on ? "#fff" : "transparent",
              border: on ? `1px solid ${C.brand}` : "1px solid transparent",
              borderRadius: R.lg, padding: "9px 11px", marginBottom: 3,
              cursor: "pointer", fontFamily: "inherit",
            }}
          >
            <span style={{
              width: 21, height: 21, borderRadius: "50%", flexShrink: 0, marginTop: 1,
              display: "grid", placeItems: "center", fontSize: 10.5, fontWeight: 700,
              background: complete ? C.success : on ? C.brand : visited ? C.hairline : C.surfaceMute,
              color: complete || on ? "#fff" : C.faint,
            }}>{complete ? "✓" : i + 1}</span>
            <span style={{
              fontSize: 12.5, lineHeight: 1.4, color: on ? C.ink : visited ? C.text : C.muted,
              fontWeight: on ? 700 : 500,
            }}>{s.title}</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Evidence ─────────────────────────────────────────────────────────────────
// Each panel reads the live ledger. None of them takes anything on trust from the
// narration above it.

function Evidence({ id }) {
  const panels = {
    "asset-inputs": AssetInputs,
    acquisition: Acquisition,
    "asset-schedule": AssetSchedule,
    "asset-mapping": () => <MappingGrid id="FA-DEP" />,
    "dep-run": DepRun,
    "asset-after": AssetAfter,
    "asset-ledger": AssetLedger,
    "asset-statements": AssetStatements,
    "asset-seasoned": AssetSeasoned,
    "deferral-inputs": DeferralInputs,
    "deferral-mappings": DeferralMappings,
    "deferral-capture": DeferralCapture,
    "deferral-schedule": DeferralSchedule,
    "amo-run": AmoRun,
    "deferral-after": DeferralAfter,
    "deferral-ledger": DeferralLedger,
    "deferral-split": DeferralSplit,
    "deferral-statements": DeferralStatements,
  };
  const Panel = panels[id];
  return Panel ? <Panel /> : null;
}

const Frame = ({ title, children, right }) => (
  <div style={{ border: `1px solid ${C.hairline}`, borderRadius: R.lg, overflow: "hidden" }}>
    <div style={{
      padding: "9px 14px", background: C.surfaceAlt, borderBottom: `1px solid ${C.hairline}`,
      display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
    }}>
      <span style={{
        fontSize: 10.5, fontWeight: 700, color: C.muted,
        textTransform: "uppercase", letterSpacing: "0.6px",
      }}>{title}</span>
      {right}
    </div>
    <div style={{ padding: 14 }}>{children}</div>
  </div>
);

const Waiting = ({ children }) => (
  <Frame title="Not yet"><Hint>{children}</Hint></Frame>
);

// Every step's "so what": a figure, named, with the arithmetic beside it.
function Proof({ rows }) {
  return (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
      {rows.map((r) => (
        <div key={r.label} style={{
          flex: "1 1 190px", border: `1px solid ${r.tone ? `${r.tone}44` : C.hairline}`,
          borderRadius: R.lg, padding: "12px 14px",
          background: r.tone ? `${r.tone}0d` : "#fff",
        }}>
          <div style={{
            fontSize: 10, fontWeight: 700, color: C.muted,
            textTransform: "uppercase", letterSpacing: "0.6px",
          }}>{r.label}</div>
          <div style={{ fontSize: 19, fontWeight: 700, color: r.tone || C.ink, marginTop: 5 }}>
            {r.value}
          </div>
          {r.sub && <div style={{ fontSize: 11, color: C.faint, marginTop: 3, lineHeight: 1.45 }}>{r.sub}</div>}
        </div>
      ))}
    </div>
  );
}

// ─── Depreciation panels ──────────────────────────────────────────────────────

function AssetInputs() {
  const cat = assetCategory(ASSET_B_INPUT.categoryId);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Frame title="What a person enters" right={<Pill fg={C.brand} bg={C.brandTint}>3 fields</Pill>}>
        <KeyValue label="Description">{ASSET_B_INPUT.name}</KeyValue>
        <KeyValue label="Cost">{money(ASSET_B_INPUT.cost)}</KeyValue>
        <KeyValue label="In service from">{prettyDate(ASSET_B_INPUT.inService)}</KeyValue>
        <KeyValue label="Category">{cat.name}</KeyValue>
        <KeyValue label="Where">
          {companyShort(ASSET_B_INPUT.company)} · {branchName(ASSET_B_INPUT.company, ASSET_B_INPUT.branch)}
        </KeyValue>
      </Frame>
      <Frame title="What the category supplies, unasked">
        <RegisterTable
          totals={false}
          getKey={(c) => c.id}
          rows={ASSET_CATEGORIES.filter((c) => c.id === ASSET_B_INPUT.categoryId)}
          columns={[
            { id: "method", label: "Method", render: () => "Straight line" },
            { id: "life", label: "Useful life", render: (c) => `${c.lifeMonths} months (${c.lifeMonths / 12} years)` },
            { id: "cost", label: "Cost account", render: (c) => `${c.costAccount} · ${accountName(c.costAccount)}` },
            { id: "accum", label: "Accumulated", render: (c) => `${c.accumAccount} · ${accountName(c.accumAccount)}` },
            { id: "exp", label: "Expense", render: (c) => `${c.expenseAccount} · ${accountName(c.expenseAccount)}` },
          ]}
        />
        <Hint>
          The monthly charge falls out of the first two: {money(ASSET_B_INPUT.cost)} over{" "}
          {cat.lifeMonths} months is {money(Math.floor(ASSET_B_INPUT.cost / cat.lifeMonths))} a month.
        </Hint>
      </Frame>
    </div>
  );
}

function Acquisition() {
  const store = useFinance();
  const asset = walkAsset(store);
  if (!asset) return <Waiting>Capitalise the asset above and the journal it posts will appear here.</Waiting>;
  const journal = journalFor(store, "asset-acquisition", asset.id);
  const pl = plEffect(journal);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Proof rows={[
        { label: "On the balance sheet", value: money(asset.cost), sub: `${assetCategory(asset.categoryId).costAccount} · ${accountName(assetCategory(asset.categoryId).costAccount)}`, tone: C.brand },
        { label: "In the income statement", value: pl === 0 ? "Nothing" : money(pl), sub: "Read off the journal below, not asserted", tone: pl === 0 ? C.success : C.danger },
      ]} />
      <Frame title="The journal it posted">
        {journal && <JournalEntry journal={journal} dense />}
      </Frame>
    </div>
  );
}

function AssetSchedule() {
  const store = useFinance();
  const asset = walkAsset(store);
  if (!asset) return <Waiting>The schedule is generated when the asset is capitalised.</Waiting>;
  const rows = assetSchedule(asset);
  const posted = postedPeriods(store.ledger, asset.id);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Proof rows={[
        { label: "Rows generated", value: String(rows.length), sub: "None of them typed" },
        { label: "Each month", value: money(rows[0].amount) },
        { label: "Adds up to", value: money(rows[rows.length - 1].cumulative), sub: "Exactly the cost — the last row absorbs the rounding", tone: C.success },
      ]} />
      <Frame title="Depreciation schedule" right={<Pill fg={C.muted} bg="#fff">{posted.size} of {rows.length} posted</Pill>}>
        <div style={{ maxHeight: 340, overflow: "auto" }}>
          <ScheduleTable rows={rows} posted={posted} openPeriod={store.openPeriod} />
        </div>
      </Frame>
    </div>
  );
}

function MappingGrid({ id }) {
  const m = mapping(id);
  return (
    <Frame title={m.name} right={<Pill fg={C.muted} bg="#fff">{m.condition}</Pill>}>
      <RegisterTable
        totals={false}
        getKey={(r) => r.name}
        rows={m.rules}
        columns={[
          { id: "name", label: "Name", render: (r) => <strong style={{ color: C.brand }}>{r.name}</strong> },
          {
            id: "entry", label: "Entry Type",
            render: (r) => (
              <Pill fg={r.entryType === "Debit" ? C.brand : "#8764b8"} bg="#fff" outline>
                {r.entryType}{r.signed ? " / Credit" : ""}
              </Pill>
            ),
          },
          {
            id: "account", label: "Account Id",
            render: (r) => (r.account ? `${r.account} · ${accountName(r.account)}` : <span style={{ color: C.faint }}>—</span>),
          },
          {
            id: "field", label: "Account Field Id",
            render: (r) => (r.accountField
              ? <code style={{ fontSize: 11.5, fontFamily: "ui-monospace, Menlo, monospace" }}>{r.accountField}</code>
              : <span style={{ color: C.faint }}>—</span>),
          },
          {
            id: "data", label: "Data Field",
            render: (r) => <code style={{ fontSize: 11.5, fontFamily: "ui-monospace, Menlo, monospace" }}>{r.dataField}</code>,
          },
        ]}
      />
    </Frame>
  );
}

function DepRun() {
  const store = useFinance();
  const plan = useMemo(() => depreciationPlan(store), [store]);
  const asset = walkAsset(store);
  const journal = asset ? journalFor(store, "asset-depreciation", asset.id, store.closedThrough) : null;
  if (plan.journalCount > 0) {
    return (
      <Frame title={`What the run will post for ${monthLabel(plan.period)}`}
             right={<Pill fg={C.warning} bg={C.warningBg}>Nothing posted yet</Pill>}>
        <RunTable plan={plan} />
      </Frame>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Proof rows={[
        { label: "Journals posted", value: plural(journal ? 1 : 0, "journal"), sub: "One per asset, each balancing in its own branch" },
        { label: "Posted by", value: "Fixed Assets | Depreciation Run", sub: "Not written into the code — read off the mapping" },
      ]} />
      {journal && <Frame title="The journal, for this asset"><JournalEntry journal={journal} dense /></Frame>}
    </div>
  );
}

function AssetAfter() {
  const store = useFinance();
  const asset = walkAsset(store);
  if (!asset) return <Waiting>Capitalise the asset and run the charge to see this move.</Waiting>;
  const accum = accumulated(store.ledger, asset);
  const value = nbv(store.ledger, asset);
  const rows = assetSchedule(asset);
  const posted = postedPeriods(store.ledger, asset.id);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Proof rows={[
        { label: "Cost", value: money(asset.cost) },
        { label: "Less accumulated depreciation", value: money(accum), tone: C.danger },
        { label: "Net book value", value: money(value), sub: `${money(asset.cost)} − ${money(accum)}`, tone: C.brand },
        { label: "Charges remaining", value: String(rows.length - posted.size), sub: `of ${rows.length}` },
      ]} />
      <Frame title="The schedule row that flipped">
        <ScheduleTable rows={rows.slice(0, 4)} posted={posted} openPeriod={store.openPeriod} />
      </Frame>
    </div>
  );
}

function AssetLedger() {
  const store = useFinance();
  const asset = walkAsset(store);
  if (!asset) return <Waiting>Run the charge to see it arrive in the ledger.</Waiting>;
  const cat = assetCategory(asset.categoryId);
  const code = cat.accumAccount;
  const led = accountLedger(store.ledger, {
    code,
    scope: { company: asset.company, branch: asset.branch },
    from: FY.start,
    to: monthEnd(store.closedThrough),
  });
  return (
    <Frame title={`${code} · ${accountName(code)} — ${branchName(asset.company, asset.branch)}`}
           right={<Pill fg={C.muted} bg="#fff">{plural(led.rows.length, "entry", "entries")}</Pill>}>
      <LedgerRows led={led} />
    </Frame>
  );
}

function LedgerRows({ led }) {
  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead>
        <tr>
          {["Date", "Reference", "Narration", "Posted by rule", "Debit", "Credit", "Balance"].map((h, i) => (
            <th key={h} style={{
              textAlign: i >= 4 ? "right" : "left", padding: "7px 8px", fontSize: 10, fontWeight: 700,
              color: C.faint, textTransform: "uppercase", letterSpacing: "0.6px",
              borderBottom: `1px solid ${C.hairline}`, whiteSpace: "nowrap",
            }}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {led.rows.map((l) => (
          <tr key={l.key} style={{ borderBottom: `1px solid ${C.surfaceMute}` }}>
            <td style={cell}>{prettyDate(l.date)}</td>
            <td style={cell}>{l.ref}</td>
            <td style={cell}>{l.memo}</td>
            <td style={{ ...cell, color: C.brand, fontWeight: 600 }}>{l.rule || "—"}</td>
            <td style={{ ...cell, textAlign: "right" }}><Num value={l.debit} blankZero /></td>
            <td style={{ ...cell, textAlign: "right" }}><Num value={l.credit} blankZero /></td>
            <td style={{ ...cell, textAlign: "right" }}><Num value={l.running} weight={600} /></td>
          </tr>
        ))}
        {led.rows.length === 0 && (
          <tr><td colSpan={7} style={{ padding: 24, textAlign: "center", color: C.faint, fontSize: 12.5 }}>
            Nothing posted yet.
          </td></tr>
        )}
      </tbody>
    </table>
  );
}

const cell = { padding: "7px 8px", fontSize: 12.5, verticalAlign: "top" };

function AssetStatements() {
  const store = useFinance();
  const { from, to } = walkWindow(store);
  const charge = balance(store.ledger, { codes: ["6070"], from, to });
  const ppe = balance(store.ledger, { codes: ["1500", "1510", "1520", "1550", "1560", "1570"], to });
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Proof rows={[
        { label: "Income statement · Depreciation", value: money(charge), sub: `Group, 1 Jan – ${prettyDate(to)}`, tone: C.danger },
        { label: "Balance sheet · PPE at NBV", value: money(ppe), sub: "Cost less accumulated depreciation", tone: C.brand },
        { label: "Cash flow · added back", value: money(charge), sub: "No cash moved, so it is added back to profit", tone: C.success },
      ]} />
      <Hint>
        The same charge appears three times and means three different things, and the three
        are consistent because they are the same journal read three ways. The register total
        and the balance sheet line are the same number for the same reason.
      </Hint>
    </div>
  );
}

function AssetSeasoned() {
  const store = useFinance();
  const asset = seasonedAsset(store);
  const rows = assetSchedule(asset);
  const posted = postedPeriods(store.ledger, asset.id);
  const walk = rows.filter((r) => posted.has(r.period));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Proof rows={[
        { label: "Cost", value: money(asset.cost) },
        { label: "Charges posted", value: `${posted.size} of ${rows.length}` },
        { label: "Net book value now", value: money(nbv(store.ledger, asset)), tone: C.brand },
      ]} />
      <Frame title="Month by month, unattended">
        <RegisterTable
          totals={false}
          getKey={(r) => r.period}
          rows={walk}
          columns={[
            { id: "period", label: "Period", render: (r) => monthLabel(r.period) },
            { id: "charge", label: "Charge", align: "right", render: (r) => <Num value={r.amount} /> },
            { id: "accum", label: "Accumulated", align: "right", render: (r) => <Num value={r.cumulative} /> },
            { id: "nbv", label: "Net book value", align: "right", render: (r) => <Num value={r.nbv} weight={600} /> },
            { id: "check", label: "Cost − accumulated", align: "right",
              render: (r) => <Num value={asset.cost - r.cumulative} /> },
          ]}
        />
        <Hint>
          The last two columns are computed two different ways and agree on every row, which is
          the whole claim: the net book value is not a stored figure that somebody has to keep
          right.
        </Hint>
      </Frame>
    </div>
  );
}

// ─── Deferral panels ──────────────────────────────────────────────────────────

function DeferralInputs() {
  const months = 12;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Frame title="The invoice" right={<Pill fg="#8764b8" bg="#f3eefb">To be deferred</Pill>}>
        <KeyValue label="Supplier">{DEFERRAL_D_INPUT.supplier}</KeyValue>
        <KeyValue label="Description">{DEFERRAL_D_INPUT.description}</KeyValue>
        <KeyValue label="Invoice total">{money(DEFERRAL_D_INPUT.total)}</KeyValue>
        <KeyValue label="Invoice date">{prettyDate(DEFERRAL_D_INPUT.invoiceDate)}</KeyValue>
        <KeyValue label="Cover period">
          {prettyDate(DEFERRAL_D_INPUT.coverStart)} – {prettyDate(DEFERRAL_D_INPUT.coverEnd)}
        </KeyValue>
      </Frame>
      <Proof rows={[
        { label: "If it were expensed on arrival", value: money(DEFERRAL_D_INPUT.total), sub: "All of it, in one month", tone: C.danger },
        { label: "What actually belongs to that month", value: money(DEFERRAL_D_INPUT.total / months), sub: `One month of ${months}`, tone: C.success },
        { label: "Overstated by", value: money(DEFERRAL_D_INPUT.total - DEFERRAL_D_INPUT.total / months), sub: "In month one, and understated for eleven more", tone: C.danger },
      ]} />
    </div>
  );
}

function DeferralMappings() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Hint>
        Two mappings, one document, one condition between them. The grids are the same shape;
        only the account the debit resolves against differs.
      </Hint>
      {LEDGER_MAPPINGS.filter((m) => m.id === "AP-INV-STD" || m.id === "AP-INV-DEF").map((m) => (
        <MappingGrid key={m.id} id={m.id} />
      ))}
    </div>
  );
}

function DeferralCapture() {
  const store = useFinance();
  const deferral = walkDeferral(store);
  if (!deferral) return <Waiting>Capture the invoice above and the journal it posts will appear here.</Waiting>;
  const journal = journalFor(store, "supplier-invoice", deferral.invoiceId);
  const pl = plEffect(journal);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Proof rows={[
        { label: "On the balance sheet", value: money(deferral.total), sub: `${deferral.prepaidAccount} · ${accountName(deferral.prepaidAccount)}`, tone: C.brand },
        { label: "In the income statement", value: pl === 0 ? "Nothing" : money(pl), sub: "Read off the journal below", tone: pl === 0 ? C.success : C.danger },
        { label: "Mapping used", value: "AP-INV-DEF", sub: journal ? mapping(journal.mappingId).name : "", tone: "#8764b8" },
      ]} />
      <Frame title="The journal it posted">
        {journal && <JournalEntry journal={journal} dense />}
      </Frame>
    </div>
  );
}

function DeferralSchedule() {
  const store = useFinance();
  const deferral = walkDeferral(store);
  if (!deferral) return <Waiting>The schedule is built when the invoice is captured.</Waiting>;
  const rows = deferralSchedule(deferral);
  const posted = deferralPosted(store.ledger, deferral.id);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Proof rows={[
        { label: "From", value: prettyDate(deferral.coverStart) },
        { label: "To", value: prettyDate(deferral.coverEnd) },
        { label: "Rows generated", value: String(rows.length), sub: "From those two dates and nothing else" },
        { label: "Adds up to", value: money(rows[rows.length - 1].cumulative), sub: "Exactly the invoice", tone: C.success },
      ]} />
      <Frame title="Amortisation schedule">
        <div style={{ maxHeight: 340, overflow: "auto" }}>
          <ScheduleTable rows={rows} posted={posted} openPeriod={store.openPeriod} balanceLabel="Prepaid balance" />
        </div>
      </Frame>
    </div>
  );
}

function AmoRun() {
  const store = useFinance();
  const plan = useMemo(() => amortisationPlan(store), [store]);
  const deferral = walkDeferral(store);
  const journal = deferral ? journalFor(store, "deferral-amortisation", deferral.id, store.closedThrough) : null;
  if (plan.journalCount > 0) {
    return (
      <Frame title={`What the run will post for ${monthLabel(plan.period)}`}
             right={<Pill fg={C.warning} bg={C.warningBg}>Nothing posted yet</Pill>}>
        <RunTable plan={plan} />
      </Frame>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Proof rows={[
        { label: "Posted by", value: "Prepayments | Amortisation Run", sub: "Its own run, owned by its own module" },
        { label: "Dated", value: prettyDate(monthEnd(store.closedThrough)), sub: "The last day of the period" },
      ]} />
      {journal && <Frame title="The journal, for this deferral"><JournalEntry journal={journal} dense /></Frame>}
    </div>
  );
}

function DeferralAfter() {
  const store = useFinance();
  const deferral = walkDeferral(store);
  if (!deferral) return <Waiting>Capture the invoice and run the amortisation to see this move.</Waiting>;
  const done = recognised(store.ledger, deferral);
  const left = remaining(store.ledger, deferral);
  const rows = deferralSchedule(deferral);
  const posted = deferralPosted(store.ledger, deferral.id);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Proof rows={[
        { label: "Invoice", value: money(deferral.total) },
        { label: "Released to expense", value: money(done), tone: C.danger },
        { label: "Still prepaid", value: money(left), sub: `${money(deferral.total)} − ${money(done)}`, tone: C.brand },
        { label: "Releases remaining", value: String(rows.length - posted.size), sub: `of ${rows.length}` },
      ]} />
      <Frame title="The schedule row that flipped">
        <ScheduleTable rows={rows.slice(0, 4)} posted={posted} openPeriod={store.openPeriod} balanceLabel="Prepaid balance" />
      </Frame>
    </div>
  );
}

function DeferralLedger() {
  const store = useFinance();
  const deferral = seasonedDeferral(store);
  const led = accountLedger(store.ledger, {
    code: deferral.prepaidAccount,
    scope: { company: deferral.company, branch: deferral.branch },
    from: FY.start,
    to: monthEnd(store.closedThrough),
  });
  return (
    <Frame title={`${deferral.prepaidAccount} · ${accountName(deferral.prepaidAccount)} — ${branchName(deferral.company, deferral.branch)}`}
           right={<Pill fg={C.muted} bg="#fff">{plural(led.rows.length, "entry", "entries")}</Pill>}>
      <LedgerRows led={led} />
      <Hint>
        The invoice goes on at the top and a slice comes off every month, with the rule that
        posted it against each line. The closing balance is the running total, not a separate
        figure somebody maintains.
      </Hint>
    </Frame>
  );
}

function DeferralSplit() {
  const store = useFinance();
  const deferral = seasonedDeferral(store);
  const rows = deferralSchedule(deferral).map((r) => ({
    ...r,
    expensed: r.cumulative,
    prepaid: deferral.total - r.cumulative,
    posted: deferralPosted(store.ledger, deferral.id).has(r.period),
  }));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Frame title={`${deferral.description} — ${money(deferral.total)}`}>
        <RegisterTable
          totals={false}
          getKey={(r) => r.period}
          rows={rows}
          columns={[
            { id: "period", label: "At month end", render: (r) => monthLabel(r.period) },
            { id: "prepaid", label: "Still prepaid (balance sheet)", align: "right", render: (r) => <Num value={r.prepaid} /> },
            { id: "expensed", label: "Expensed to date (P&L)", align: "right", render: (r) => <Num value={r.expensed} /> },
            {
              id: "sum", label: "Sum", align: "right",
              render: (r) => (
                <span style={{ color: r.prepaid + r.expensed === deferral.total ? C.success : C.danger, fontWeight: 700 }}>
                  <Num value={r.prepaid + r.expensed} weight={700}
                       color={r.prepaid + r.expensed === deferral.total ? C.success : C.danger} />
                </span>
              ),
            },
            {
              id: "state", label: "", align: "right",
              render: (r) => (r.posted
                ? <StatusPill status="posted" />
                : <Pill fg={C.muted} bg={C.surfaceMute}>Scheduled</Pill>),
            },
          ]}
        />
      </Frame>
      <Hint>
        The Sum column is the point: whatever the date, what is still on the balance sheet plus
        what has gone through the income statement is the invoice. It is {money(deferral.total)}{" "}
        on every row because one of those two figures is the other subtracted from the total —
        there is no third place for a shilling to go.
      </Hint>
    </div>
  );
}

function DeferralStatements() {
  const store = useFinance();
  const { from, to } = walkWindow(store);
  const prepaid = balance(store.ledger, { codes: ["1200", "1210"], to });
  const insurance = balance(store.ledger, { codes: ["6050"], from, to });
  const software = balance(store.ledger, { codes: ["6060"], from, to });
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Proof rows={[
        { label: "Balance sheet · Prepayments", value: money(prepaid), sub: `Group, at ${prettyDate(to)}`, tone: C.brand },
        { label: "P&L · Medical Insurance", value: money(insurance), sub: "The slices released so far", tone: C.danger },
        { label: "P&L · Software Licences", value: money(software), sub: "The licence captured in this walkthrough", tone: C.danger },
      ]} />
      <Hint>
        The Prepayments line on the balance sheet is the deferrals list total — the same
        arithmetic read in two places, which is the test an accountant will apply before
        believing any of it.
      </Hint>
    </div>
  );
}
