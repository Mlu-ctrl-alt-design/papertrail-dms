// The imported trial balance, and the mSCOA validation report over it.
//
// This is the screen that makes the compliance claim concrete. Every line shows
// all seven segments and the data string they form, and every failing line
// shows the rule it broke in the words Treasury's own validation uses.
import { useState } from "react";
import {
  CheckmarkCircle20Filled, Warning20Filled, Prohibited20Filled, ArrowImport20Regular,
  Dismiss20Regular, ShieldCheckmark20Regular,
} from "@fluentui/react-icons";
import { Drawer, I, useMaxWidth, BP } from "../../components/index.js";
import {
  ViewHeader, Btn, Pill, Tabs, FluentSelect, Card, Stat,
} from "../chrome.jsx";
import { C, MU } from "../tokens.js";
import { useMunify } from "../state.js";
import { ENGAGEMENT } from "../data.js";
import { SEGMENTS, CHART_VERSION, lookup, dataString, RULES } from "../mscoa.js";
import { R, count } from "../format.js";

function Mono({ children, size = 10.5, color = C.faint }) {
  return (
    <span style={{ fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace", fontSize: size, color }}>
      {children}
    </span>
  );
}

// A segment chip, coloured by segment so seven codes on one row stay readable.
function SegChip({ segment, code }) {
  const def = lookup(segment.id, code);
  const bad = !code || !def || !def.posting;
  return (
    <span
      title={`${segment.name}: ${def ? def.name : code || "not populated"}`}
      style={{
        display: "inline-flex", alignItems: "center", gap: 4,
        fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace", fontSize: 9.5,
        padding: "2px 7px", borderRadius: 4, whiteSpace: "nowrap",
        border: `1px solid ${bad ? C.danger : segment.colour}55`,
        background: bad ? C.dangerBg : "transparent",
        color: bad ? C.danger : segment.colour,
      }}
    >
      {code || "—"}
    </span>
  );
}

function LineDrawer({ line, onClose }) {
  const errors = line.findings.filter((f) => f.severity === "error");
  const warnings = line.findings.filter((f) => f.severity === "warning");
  return (
    <Drawer onClose={onClose} width={620}>
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.hairline}`, flexShrink: 0, display: "flex", justifyContent: "space-between", gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{line.itemRef?.name}</div>
          <Mono size={11}>{line.id} · {line.item}</Mono>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <Pill outline fg={errors.length ? C.danger : C.success} bg={errors.length ? C.dangerBg : C.successBg}>
            {errors.length ? `${errors.length} error${errors.length === 1 ? "" : "s"}` : "Compliant"}
          </Pill>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, display: "inline-flex" }}>
            <I as={Dismiss20Regular} size={18} />
          </button>
        </div>
      </div>

      <div style={{ overflow: "auto", flex: 1, padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
        <Card title="Seven-segment coding" subtitle="Every segment must resolve to a posting-level code in the adopted chart" pad={0}>
          {SEGMENTS.map((seg) => {
            const def = lookup(seg.id, line[seg.id]);
            const bad = !line[seg.id] || !def || !def.posting;
            return (
              <div key={seg.id} style={{ display: "flex", alignItems: "center", gap: 11, padding: "9px 16px", borderTop: `1px solid ${C.hairline}` }}>
                <span style={{
                  width: 18, height: 18, borderRadius: 4, background: `${seg.colour}22`, color: seg.colour,
                  display: "grid", placeItems: "center", fontSize: 10, fontWeight: 700, flexShrink: 0,
                }}>{seg.n}</span>
                <span style={{ width: 150, flexShrink: 0, fontSize: 11.5, color: C.muted }}>{seg.name}</span>
                <SegChip segment={seg} code={line[seg.id]} />
                <span style={{ fontSize: 11.5, color: bad ? C.danger : C.ink, minWidth: 0, flex: 1 }}>
                  {def ? def.name : line[seg.id] ? "Not a code in this chart version" : "Not populated"}
                </span>
                {def && !def.posting && <Pill outline fg={C.danger} bg={C.dangerBg}>Rollup</Pill>}
              </div>
            );
          })}
        </Card>

        <Card title="Data string" subtitle="What is submitted to the National Treasury Local Government Database">
          <div style={{
            background: "#11395c", color: "#cfe3f5", borderRadius: 6, padding: "11px 13px",
            fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace", fontSize: 10.5,
            lineHeight: 1.7, wordBreak: "break-all",
          }}>{dataString(line)}</div>
          <div style={{ marginTop: 9, display: "flex", justifyContent: "space-between", fontSize: 11.5 }}>
            <span style={{ color: C.muted }}>Amount (debit positive)</span>
            <span style={{ fontWeight: 700, color: C.ink, fontVariantNumeric: "tabular-nums" }}>{R(line.amount)}</span>
          </div>
          <div style={{ marginTop: 4, display: "flex", justifyContent: "space-between", fontSize: 11.5 }}>
            <span style={{ color: C.muted }}>Prior year</span>
            <span style={{ color: C.muted, fontVariantNumeric: "tabular-nums" }}>{R(line.prior)}</span>
          </div>
        </Card>

        {(errors.length > 0 || warnings.length > 0) && (
          <Card title="Validation findings" pad={0}>
            {[...errors, ...warnings].map((f, i) => (
              <div key={i} style={{ display: "flex", gap: 10, padding: "11px 16px", borderTop: `1px solid ${C.hairline}` }}>
                <I as={f.severity === "error" ? Prohibited20Filled : Warning20Filled} size={15}
                   color={f.severity === "error" ? C.danger : C.warning} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: C.ink }}>
                    <Mono size={10.5} color={f.severity === "error" ? C.danger : C.warning}>{f.rule}</Mono> · {f.title}
                  </div>
                  <div style={{ fontSize: 11.5, color: C.muted, lineHeight: 1.55, marginTop: 3 }}>{f.detail}</div>
                </div>
              </div>
            ))}
          </Card>
        )}

        <Card title="Maps to" subtitle="The AFS line this item feeds, by configuration">
          <div style={{ fontSize: 12.5, color: C.ink, fontWeight: 600 }}>
            {line.itemRef?.afsLine || "Not mapped"}
          </div>
          <div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}>
            Item segment {line.item} · {line.itemRef?.type}
          </div>
        </Card>
      </div>
    </Drawer>
  );
}

export function TrialBalanceView() {
  const s = useMunify();
  const narrow = useMaxWidth(BP.lg);
  const [tab, setTab] = useState("lines");
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(null);

  const rows = s.tb.filter((l) => {
    if (filter === "fail") return l.findings.some((f) => f.severity === "error");
    if (filter === "warn") return l.findings.some((f) => f.severity === "warning");
    if (filter === "pass") return l.findings.length === 0;
    return true;
  });

  const dr = s.tb.filter((l) => l.amount > 0).reduce((n, l) => n + l.amount, 0);
  const cr = s.tb.filter((l) => l.amount < 0).reduce((n, l) => n + l.amount, 0);

  return (
    <>
      <ViewHeader
        commands={[
          { label: "Re-import" },
          { label: "Validate" },
          { label: "Export" },
          { label: "Print" },
        ]}
        title="Trial balance"
        subtitle={`Imported from the financial system at ${ENGAGEMENT.yearEnd} · ${count(s.tb.length)} lines · all seven mSCOA segments`}
        action={
          <Pill outline fg={s.validation.compliant ? C.success : C.danger} bg={s.validation.compliant ? C.successBg : C.dangerBg}>
            <I as={ShieldCheckmark20Regular} size={12} color={s.validation.compliant ? C.success : C.danger} />
            {s.validation.compliant ? "mSCOA compliant" : `${s.validation.failed} lines fail validation`}
          </Pill>
        }
      />
      <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
        <div style={{ maxWidth: 1360, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Stat label="Debits" value={R(dr)} sub="Assets and expenditure" basis={200} />
            <Stat label="Credits" value={R(-cr)} sub="Revenue, liabilities and net assets" basis={200} />
            <Stat
              label="Difference"
              value={R(dr + cr, { dash: false })}
              tone={Math.abs(dr + cr) < 1 ? C.success : C.danger}
              sub={Math.abs(dr + cr) < 1 ? "The trial balance balances" : "Out of balance — cannot proceed"}
              icon={<I as={CheckmarkCircle20Filled} size={13} color={Math.abs(dr + cr) < 1 ? C.success : C.danger} />}
              basis={200}
            />
            <Stat label="Lines passing" value={count(s.validation.passed)} tone={C.success} sub={`of ${count(s.validation.lines)} imported`} basis={180} />
            <Stat label="Lines failing" value={count(s.validation.failed)} tone={s.validation.failed ? C.danger : C.success} sub={`${s.validation.errors.length} errors · ${s.validation.warnings.length} warnings`} basis={180} />
          </div>

          <Tabs
            active={tab}
            onChange={setTab}
            items={[
              { id: "lines", label: "Trial balance", count: s.tb.length },
              { id: "report", label: "Validation report", count: s.validation.byRule.length },
              { id: "import", label: "Import" },
            ]}
          />

          {tab === "lines" && (
            <Card
              title="Lines"
              subtitle="Click any line to see its seven segments, its data string and its findings"
              pad={0}
              right={
                <div style={{ width: 190 }}>
                  <FluentSelect
                    size="sm"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    options={[
                      { value: "all", label: `All lines (${s.tb.length})` },
                      { value: "fail", label: `Failing (${s.validation.failed})` },
                      { value: "warn", label: `Warnings (${s.validation.warnings.length})` },
                      { value: "pass", label: "Clean only" },
                    ]}
                  />
                </div>
              }
            >
              {/* Header row */}
              <div style={{
                display: "flex", alignItems: "center", gap: 10, padding: "7px 16px",
                borderTop: `1px solid ${C.hairline}`, background: C.surfaceAlt,
                fontSize: 9.5, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px",
              }}>
                <span style={{ width: 70, flexShrink: 0 }}>Line</span>
                <span style={{ flex: "1 1 170px", minWidth: 0 }}>Item</span>
                {!narrow && <span style={{ flex: "2 1 430px", minWidth: 0 }}>Seven segments</span>}
                <span style={{ width: 120, flexShrink: 0, textAlign: "right" }}>{ENGAGEMENT.yearEnd}</span>
                <span style={{ width: 110, flexShrink: 0, textAlign: "right" }}>{ENGAGEMENT.priorYearEnd}</span>
                <span style={{ width: 54, flexShrink: 0, textAlign: "center" }}>mSCOA</span>
              </div>

              <div style={{ maxHeight: 560, overflowY: "auto" }}>
                {rows.map((l) => {
                  const err = l.findings.some((f) => f.severity === "error");
                  const warn = !err && l.findings.length > 0;
                  return (
                    <div
                      key={l.id}
                      onClick={() => setOpen(l)}
                      style={{
                        display: "flex", alignItems: "center", gap: 10, padding: "8px 16px",
                        borderTop: `1px solid ${C.hairline}`, cursor: "pointer",
                        background: err ? "#fff8f8" : "transparent",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = err ? "#fff0f0" : C.surfaceAlt)}
                      onMouseLeave={(e) => (e.currentTarget.style.background = err ? "#fff8f8" : "transparent")}
                    >
                      <span style={{ width: 70, flexShrink: 0 }}><Mono>{l.id}</Mono></span>
                      <div style={{ flex: "1 1 170px", minWidth: 0 }}>
                        <div style={{ fontSize: 11.5, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {l.itemRef?.name}
                        </div>
                        <Mono size={9.5}>{l.item}</Mono>
                      </div>
                      {!narrow && (
                        <div style={{ flex: "2 1 430px", minWidth: 0, display: "flex", gap: 3, flexWrap: "wrap" }}>
                          {SEGMENTS.map((seg) => <SegChip key={seg.id} segment={seg} code={l[seg.id]} />)}
                        </div>
                      )}
                      <span style={{ width: 120, flexShrink: 0, textAlign: "right", fontSize: 11.5, color: C.ink, fontVariantNumeric: "tabular-nums" }}>
                        {R(l.amount)}
                      </span>
                      <span style={{ width: 110, flexShrink: 0, textAlign: "right", fontSize: 11, color: C.faint, fontVariantNumeric: "tabular-nums" }}>
                        {R(l.prior)}
                      </span>
                      <span style={{ width: 54, flexShrink: 0, textAlign: "center" }}>
                        <I as={err ? Prohibited20Filled : warn ? Warning20Filled : CheckmarkCircle20Filled}
                           size={15} color={err ? C.danger : warn ? C.warning : C.success} />
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {tab === "report" && (
            <>
              <Card title="Validation rules" subtitle={`${RULES.length} rules run over every line — structure first, then the Treasury business rules`} pad={0}>
                {RULES.map((r) => {
                  const hit = s.validation.byRule.find((b) => b.id === r.id);
                  const n = hit?.count || 0;
                  const tone = n === 0 ? C.success : r.severity === "error" ? C.danger : C.warning;
                  return (
                    <div key={r.id} style={{ display: "flex", gap: 11, padding: "11px 16px", borderTop: `1px solid ${C.hairline}` }}>
                      <I as={n === 0 ? CheckmarkCircle20Filled : r.severity === "error" ? Prohibited20Filled : Warning20Filled} size={16} color={tone} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <Mono size={10} color={tone}>{r.id}</Mono>
                          <span style={{ fontSize: 12.5, fontWeight: 700, color: C.ink }}>{r.title}</span>
                          <Pill outline fg={tone} bg={n === 0 ? C.successBg : r.severity === "error" ? C.dangerBg : C.warningBg}>
                            {n === 0 ? "Pass" : `${n} line${n === 1 ? "" : "s"}`}
                          </Pill>
                        </div>
                        <div style={{ fontSize: 11.5, color: C.muted, lineHeight: 1.55, marginTop: 3 }}>{r.detail}</div>
                      </div>
                    </div>
                  );
                })}
              </Card>

              <Card title="Findings" subtitle="Each one names the line, the rule and what is wrong with it" pad={0}>
                {s.validation.findings.map((f, i) => (
                  <div key={i} onClick={() => setOpen(f.line)} style={{
                    display: "flex", alignItems: "center", gap: 11, padding: "9px 16px",
                    borderTop: `1px solid ${C.hairline}`, cursor: "pointer",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = C.surfaceAlt)}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                    <I as={f.severity === "error" ? Prohibited20Filled : Warning20Filled} size={15}
                       color={f.severity === "error" ? C.danger : C.warning} />
                    <Mono>{f.line.id}</Mono>
                    <Mono size={10} color={f.severity === "error" ? C.danger : C.warning}>{f.rule}</Mono>
                    <span style={{ fontSize: 11.5, color: C.ink, flex: 1, minWidth: 0 }}>{f.detail}</span>
                    <span style={{ fontSize: 11, color: C.faint, fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>{R(f.line.amount)}</span>
                  </div>
                ))}
              </Card>
            </>
          )}

          {tab === "import" && (
            <Card title="Import" subtitle="How the figures got here, and what happens if they change">
              <div style={{ display: "flex", gap: 11, marginBottom: 14 }}>
                <I as={ArrowImport20Regular} size={18} color={C.brand} />
                <div style={{ fontSize: 11.5, color: C.text, lineHeight: 1.7 }}>
                  The trial balance was drawn from the municipality's financial system at
                  {" "}{ENGAGEMENT.yearEnd}, with all seven mSCOA segments per line, and locked to this
                  engagement. Munify does not write back. A correction to a failing line is made in
                  the financial system and the trial balance is re-imported under a new version —
                  which is the only way the ledger and the statements can be said to agree.
                </div>
              </div>
              {[
                ["Source", "Financial system export · mSCOA data string format"],
                ["Imported", "14 July 2026 · T. Mokgatlhe"],
                ["Version", "v1 — no re-import since"],
                ["Chart version", `${CHART_VERSION.name}, locked at import`],
                ["Lines", `${count(s.tb.length)} posting-level lines`],
                ["Comparative", `Prior-year trial balance at ${ENGAGEMENT.priorYearEnd}, imported in the same format`],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", gap: 14, padding: "8px 0", borderTop: `1px solid ${C.hairline}` }}>
                  <span style={{ width: 130, flexShrink: 0, fontSize: 11.5, color: C.muted }}>{k}</span>
                  <span style={{ fontSize: 11.5, color: C.ink }}>{v}</span>
                </div>
              ))}
              <div style={{ marginTop: 12 }}>
                <Btn variant="secondary" size="sm" disabled>Re-import trial balance</Btn>
                <span style={{ fontSize: 10.5, color: C.faint, marginLeft: 10 }}>
                  Disabled once adjustments have been posted against the current version.
                </span>
              </div>
            </Card>
          )}
        </div>
      </div>

      {open && <LineDrawer line={open} onClose={() => setOpen(null)} />}
    </>
  );
}
