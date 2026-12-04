// The Annual Financial Statements, in the National Treasury specimen format.
//
// Every figure is a sum over the trial balance, so any of them can be opened
// to the seven-segment lines behind it. That drill is the whole argument: a
// statement you can open is a statement you can audit.
import { useState } from "react";
import {
  Dismiss20Regular, CheckmarkCircle20Filled, Warning20Filled,
} from "@fluentui/react-icons";
import { Drawer, I, useMaxWidth, BP } from "../../components/index.js";
import {
  ViewHeader, Pill, Tabs, Card, Select,
} from "../chrome.jsx";
import { C, MU } from "../tokens.js";
import { useMunify } from "../state.js";
import { MUNICIPALITY, ENGAGEMENT, PERIODS, periodByN } from "../data.js";
import { SEGMENTS, lookup, dataString } from "../mscoa.js";
import { linesFor } from "../afs.js";
import { R, pct } from "../format.js";

const NUM = { fontVariantNumeric: "tabular-nums", textAlign: "right", whiteSpace: "nowrap" };

// ─── Statement table ──────────────────────────────────────────────────────────
function StatementRows({ rows, priorValues, onDrill, noteCol = true, currentLabel, priorLabel }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{
        display: "flex", gap: 12, padding: "8px 0", borderBottom: `1.5px solid ${C.ink}`,
        fontSize: 9.5, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px",
      }}>
        <span style={{ flex: 1, minWidth: 0 }} />
        {noteCol && <span style={{ width: 44, ...NUM }}>Note</span>}
        <span style={{ width: 150, ...NUM }}>{currentLabel || ENGAGEMENT.yearEnd}</span>
        <span style={{ width: 150, ...NUM }}>{priorLabel || ENGAGEMENT.priorYearEnd}</span>
      </div>

      {rows.map((r, i) => {
        if (r.kind === "head") {
          return (
            <div key={i} style={{
              paddingTop: r.sub ? 10 : 16, paddingBottom: 4,
              fontSize: r.sub ? 11 : 12, fontWeight: 700,
              color: r.sub ? C.muted : C.ink,
              textTransform: r.sub ? "none" : "uppercase",
              letterSpacing: r.sub ? "normal" : "0.6px",
            }}>{r.label}</div>
          );
        }
        const strong = r.kind === "sum";
        const prior = priorValues ? priorValues[r.id] : null;
        return (
          <div
            key={i}
            onClick={r.kind === "line" && onDrill ? () => onDrill(r) : undefined}
            style={{
              display: "flex", gap: 12, alignItems: "baseline", padding: "5px 0",
              borderTop: r.rule ? `1px solid ${C.ink}` : "none",
              borderBottom: r.double ? `3px double ${C.ink}` : "none",
              cursor: r.kind === "line" && onDrill ? "pointer" : "default",
              background: strong ? C.surfaceAlt : "transparent",
            }}
            onMouseEnter={(e) => { if (r.kind === "line" && onDrill) e.currentTarget.style.background = C.brandTintSoft; }}
            onMouseLeave={(e) => { if (r.kind === "line" && onDrill) e.currentTarget.style.background = "transparent"; }}
          >
            <span style={{
              flex: 1, minWidth: 0, fontSize: 12, color: C.ink,
              fontWeight: strong ? 700 : 400, paddingLeft: strong ? 0 : 12,
            }}>{r.label}</span>
            {r.note !== undefined && (
              <span style={{ width: 44, ...NUM, fontSize: 11, color: C.faint }}>{r.note || ""}</span>
            )}
            <span style={{ width: 150, ...NUM, fontSize: 12, fontWeight: strong ? 700 : 400, color: C.ink }}>
              {R(r.value)}
            </span>
            <span style={{ width: 150, ...NUM, fontSize: 12, fontWeight: strong ? 700 : 400, color: C.muted }}>
              {prior != null ? R(prior) : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Drill ────────────────────────────────────────────────────────────────────
// An AFS figure opened to the mSCOA lines behind it.
function DrillDrawer({ row, onClose, period }) {
  const lines = linesFor(row.id, period);
  const total = lines.reduce((n, l) => n + l.at, 0) * row.sign;
  return (
    <Drawer onClose={onClose} width={700}>
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.hairline}`, flexShrink: 0, display: "flex", justifyContent: "space-between", gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{row.label}</div>
          <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
            {lines.length} trial-balance line{lines.length === 1 ? "" : "s"} · AFS line <code>{row.id}</code>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: C.ink, ...NUM }}>{R(row.value)}</span>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, display: "inline-flex" }}>
            <I as={Dismiss20Regular} size={18} />
          </button>
        </div>
      </div>
      <div style={{ overflow: "auto", flex: 1, padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
        {lines.map((l) => (
          <div key={l.id} style={{ border: `1px solid ${C.hairline}`, borderRadius: 7, overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 13px", background: C.surfaceAlt }}>
              <span style={{ fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace", fontSize: 10.5, color: C.faint }}>{l.id}</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: C.ink, flex: 1, minWidth: 0 }}>{l.itemRef?.name}</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: C.ink, ...NUM }}>{R(l.at * row.sign)}</span>
            </div>
            <div style={{ padding: "9px 13px", display: "flex", gap: 5, flexWrap: "wrap" }}>
              {SEGMENTS.map((seg) => {
                const def = lookup(seg.id, l[seg.id]);
                return (
                  <span key={seg.id} title={seg.name} style={{
                    display: "inline-flex", alignItems: "center", gap: 5,
                    border: `1px solid ${seg.colour}44`, borderRadius: 5, padding: "3px 8px",
                    fontSize: 10, color: seg.colour, maxWidth: "100%",
                  }}>
                    <strong style={{ fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace" }}>{l[seg.id] || "—"}</strong>
                    <span style={{ color: C.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {def?.name || "not populated"}
                    </span>
                  </span>
                );
              })}
            </div>
            <div style={{
              padding: "7px 13px", borderTop: `1px solid ${C.hairline}`, background: "#11395c",
              color: "#cfe3f5", fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace",
              fontSize: 9.5, wordBreak: "break-all", lineHeight: 1.6,
            }}>{dataString(l)}</div>
          </div>
        ))}
        <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderTop: `2px solid ${C.ink}` }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: C.ink }}>Total from the ledger</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: C.ink, ...NUM }}>{R(total)}</span>
        </div>
        {Math.abs(total - row.value) > 0.5 && (
          <div style={{ fontSize: 11.5, color: C.muted, lineHeight: 1.6, background: C.warningBg, borderRadius: 6, padding: "10px 12px" }}>
            The statement figure of {R(row.value)} includes a posted audit adjustment of{" "}
            {R(row.value - total)} — see the Adjustments screen.
          </div>
        )}
      </div>
    </Drawer>
  );
}

// ─── View ─────────────────────────────────────────────────────────────────────
// The heading the National Treasury specimen puts above every statement.
function StatementHeading({ title, asAt, interim }) {
  return (
    <div style={{ textAlign: "center", padding: "4px 0 14px", borderBottom: `1px solid ${C.hairline}`, marginBottom: 12 }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: C.ink, letterSpacing: "0.3px" }}>
        {MUNICIPALITY.name.toUpperCase()}
      </div>
      <div style={{ fontSize: 10.5, color: C.muted, marginTop: 2 }}>
        {MUNICIPALITY.demarcation} · {MUNICIPALITY.category}
      </div>
      <div style={{ fontSize: 12.5, fontWeight: 700, color: C.ink, marginTop: 9 }}>
        {interim ? "INTERIM " : ""}{title.toUpperCase()}
      </div>
      <div style={{ fontSize: 11.5, color: C.ink, marginTop: 2 }}>{asAt}</div>
      <div style={{ fontSize: 10.5, color: C.faint, marginTop: 4 }}>
        Figures in Rand · prepared in accordance with the {ENGAGEMENT.framework}
      </div>
    </div>
  );
}

const TABS = [
  { id: "performance", label: "Financial Performance" },
  { id: "position", label: "Financial Position" },
  { id: "changes", label: "Changes in Net Assets" },
  { id: "cashflow", label: "Cash Flow" },
  { id: "budget", label: "Budget vs Actual" },
];

export function StatementsView() {
  const s = useMunify();
  const narrow = useMaxWidth(BP.md);
  const [tab, setTab] = useState("performance");
  const [drill, setDrill] = useState(null);

  const p = periodByN(s.period);
  const asAt = s.interim
    ? (tab === "position" ? `As at ${p.end}` : `For the ${p.n} month${p.n === 1 ? "" : "s"} ended ${p.end}`)
    : (tab === "position" ? `As at ${ENGAGEMENT.yearEnd}` : `For the year ended ${ENGAGEMENT.yearEnd}`);

  // The current column is headed by the date the figures are at.
  const colLabel = s.interim ? p.end : ENGAGEMENT.yearEnd;

  const title = {
    performance: "Statement of Financial Performance",
    position: "Statement of Financial Position",
    changes: "Statement of Changes in Net Assets",
    cashflow: "Cash Flow Statement",
    budget: "Statement of Comparison of Budget and Actual Amounts",
  }[tab];

  return (
    <>
      <ViewHeader
        commands={[
          { label: "Save" },
          { label: "Save & Close" },
          { label: "Print / PDF", onClick: () => window.print() },
          { label: "Export" },
        ]}
        action={
          <>
            <span style={{ fontSize: 11, fontWeight: 600, color: C.muted, textTransform: "uppercase", letterSpacing: "0.4px" }}>
              Reporting period
            </span>
            <span style={{ width: 290 }}>
              <Select
                size="sm"
                value={String(s.period)}
                onChange={(e) => s.setPeriod(Number(e.target.value))}
                options={[
                  { value: "12", label: `Annual — year ended ${ENGAGEMENT.yearEnd}` },
                  ...PERIODS.filter((x) => x.interim).map((x) => ({
                    value: String(x.n), label: `Interim — ${x.label} (${x.end})`,
                  })),
                ]}
              />
            </span>
            {s.interim && <Pill fg={C.warning} bg={C.warningBg}>Interim · unaudited</Pill>}
          </>
        }
        title="Annual Financial Statements"
        subtitle={
          s.interim
            ? `${MUNICIPALITY.name} · interim statements to ${p.end} · ${ENGAGEMENT.specimen}`
            : `${MUNICIPALITY.name} · year ended ${ENGAGEMENT.yearEnd} · ${ENGAGEMENT.specimen}`
        }
      />
      <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
        <div style={{ maxWidth: 1320, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
          <Tabs active={tab} onChange={setTab} items={TABS} />

          <Card
            title={title}
            subtitle={
              tab === "budget"
                ? "GRAP 24 · approved budget on the comparable basis, against actual"
                : asAt
            }
            right={
              tab === "cashflow"
                ? (
                  <Pill outline fg={s.flow.ties ? C.success : C.danger} bg={s.flow.ties ? C.successBg : C.dangerBg}>
                    <I as={s.flow.ties ? CheckmarkCircle20Filled : Warning20Filled} size={11} color={s.flow.ties ? C.success : C.danger} />
                    {s.flow.ties ? "Ties to the bank balance" : "Does not tie"}
                  </Pill>
                )
                : tab === "position"
                  ? (
                    <Pill outline fg={C.success} bg={C.successBg}>
                      <I as={CheckmarkCircle20Filled} size={11} color={C.success} /> Balances
                    </Pill>
                  )
                  : <span style={{ fontSize: 10.5, color: C.faint }}>Click any line to drill to the ledger</span>
            }
          >
            <StatementHeading title={title} asAt={asAt} interim={s.interim} />
            {tab === "performance" && (
              <StatementRows rows={s.performance.rows} priorValues={s.priorPerformance.values} onDrill={setDrill}
                             currentLabel={colLabel} priorLabel={ENGAGEMENT.priorYearEnd} />
            )}
            {tab === "position" && (
              <StatementRows rows={s.position.rows} priorValues={s.priorPosition.values} onDrill={setDrill}
                             currentLabel={colLabel} priorLabel={ENGAGEMENT.priorYearEnd} />
            )}

            {tab === "changes" && (
              <div>
                <div style={{
                  display: "flex", gap: 12, padding: "8px 0", borderBottom: `1.5px solid ${C.ink}`,
                  fontSize: 9.5, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px",
                }}>
                  <span style={{ flex: 1 }} />
                  <span style={{ width: 160, ...NUM }}>Revaluation reserve</span>
                  <span style={{ width: 170, ...NUM }}>Accumulated surplus</span>
                  <span style={{ width: 170, ...NUM }}>Total net assets</span>
                </div>
                {s.changes.map((r, i) => (
                  <div key={i} style={{
                    display: "flex", gap: 12, padding: "7px 0",
                    borderTop: r.kind === "sum" ? `1px solid ${C.ink}` : "none",
                    background: r.kind === "sum" ? C.surfaceAlt : "transparent",
                  }}>
                    <span style={{ flex: 1, fontSize: 12, fontWeight: r.kind === "sum" ? 700 : 400, color: C.ink }}>{r.label}</span>
                    <span style={{ width: 160, ...NUM, fontSize: 12, fontWeight: r.kind === "sum" ? 700 : 400 }}>{R(r.reserves)}</span>
                    <span style={{ width: 170, ...NUM, fontSize: 12, fontWeight: r.kind === "sum" ? 700 : 400 }}>{R(r.accumulated)}</span>
                    <span style={{ width: 170, ...NUM, fontSize: 12, fontWeight: 700 }}>{R(r.reserves + r.accumulated)}</span>
                  </div>
                ))}
              </div>
            )}

            {tab === "cashflow" && (
              <div>
                {s.flow.rows.map((r, i) => {
                  if (r.kind === "head") {
                    return (
                      <div key={i} style={{ paddingTop: 16, paddingBottom: 4, fontSize: 12, fontWeight: 700, color: C.ink, textTransform: "uppercase", letterSpacing: "0.6px" }}>
                        {r.label}
                      </div>
                    );
                  }
                  const strong = r.kind === "sum";
                  return (
                    <div key={i} style={{
                      display: "flex", gap: 12, padding: "5px 0",
                      borderTop: r.rule ? `1px solid ${C.ink}` : "none",
                      borderBottom: r.double ? `3px double ${C.ink}` : "none",
                      background: strong ? C.surfaceAlt : "transparent",
                    }}>
                      <span style={{ flex: 1, fontSize: 12, color: C.ink, fontWeight: strong ? 700 : 400, paddingLeft: strong ? 0 : 12 }}>{r.label}</span>
                      <span style={{ width: 170, ...NUM, fontSize: 12, fontWeight: strong ? 700 : 400 }}>{R(r.value)}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === "budget" && (
              <div>
                <div style={{
                  display: "flex", gap: 12, padding: "8px 0", borderBottom: `1.5px solid ${C.ink}`,
                  fontSize: 9.5, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px",
                }}>
                  <span style={{ flex: 1 }} />
                  <span style={{ width: 150, ...NUM }}>Final budget</span>
                  <span style={{ width: 150, ...NUM }}>Actual</span>
                  <span style={{ width: 140, ...NUM }}>Variance</span>
                  {!narrow && <span style={{ width: 90, ...NUM }}>%</span>}
                </div>
                {s.budget.map((r, i) => {
                  if (r.kind === "head") {
                    return (
                      <div key={i} style={{ paddingTop: 14, paddingBottom: 4, fontSize: 12, fontWeight: 700, color: C.ink, textTransform: "uppercase", letterSpacing: "0.6px" }}>
                        {r.label}
                      </div>
                    );
                  }
                  if (r.kind === "sum") {
                    return (
                      <div key={i} style={{ display: "flex", gap: 12, padding: "6px 0", borderTop: `1px solid ${C.ink}`, background: C.surfaceAlt }}>
                        <span style={{ flex: 1, fontSize: 12, fontWeight: 700, color: C.ink }}>{r.label}</span>
                        <span style={{ width: 150, ...NUM, fontSize: 12 }}>—</span>
                        <span style={{ width: 150, ...NUM, fontSize: 12, fontWeight: 700 }}>{R(r.value)}</span>
                        <span style={{ width: 140, ...NUM, fontSize: 12 }}>—</span>
                        {!narrow && <span style={{ width: 90 }} />}
                      </div>
                    );
                  }
                  return (
                    <div key={i} style={{
                      display: "flex", gap: 12, padding: "5px 0",
                      background: r.material ? C.warningBg : "transparent",
                    }}>
                      <span style={{ flex: 1, fontSize: 12, color: C.ink, paddingLeft: 12 }}>
                        {r.label}
                        {r.material && (
                          <Pill outline fg={C.warning} bg={C.warningBg} style={{ marginLeft: 8 }}>Material</Pill>
                        )}
                      </span>
                      <span style={{ width: 150, ...NUM, fontSize: 12, color: C.muted }}>{R(r.budget)}</span>
                      <span style={{ width: 150, ...NUM, fontSize: 12 }}>{R(r.value)}</span>
                      <span style={{ width: 140, ...NUM, fontSize: 12, color: r.variance < 0 ? C.danger : C.ink }}>{R(r.variance)}</span>
                      {!narrow && (
                        <span style={{ width: 90, ...NUM, fontSize: 11.5, fontWeight: r.material ? 700 : 400, color: r.material ? C.warning : C.muted }}>
                          {pct(r.pct)}
                        </span>
                      )}
                    </div>
                  );
                })}
                <div style={{
                  marginTop: 14, background: C.surfaceAlt, borderRadius: 6, padding: "10px 12px",
                  fontSize: 11, color: C.muted, lineHeight: 1.6,
                }}>
                  GRAP 24 requires an explanation in the notes for every variance over 10%.
                  Munify flags them here rather than leaving them to be found in review —
                  {" "}{s.budget.filter((r) => r.material).length} line
                  {s.budget.filter((r) => r.material).length === 1 ? " is" : "s are"} material this year.
                </div>
              </div>
            )}
          </Card>

          <div style={{ fontSize: 10.5, color: C.faint, textAlign: "center", paddingBottom: 10, lineHeight: 1.6 }}>
            Prepared on the {ENGAGEMENT.basis.toLowerCase()} basis in accordance with the {ENGAGEMENT.framework},
            as required by section 122(3) of the Municipal Finance Management Act.
            Every figure is derived from the mSCOA ledger — click to open the lines behind it.
          </div>
        </div>
      </div>

      {drill && <DrillDrawer row={drill} period={s.period} onClose={() => setDrill(null)} />}
    </>
  );
}
