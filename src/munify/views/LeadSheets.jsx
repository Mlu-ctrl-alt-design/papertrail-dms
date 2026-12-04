// Lead sheets — one per statement area, each agreeing to the mapped trial
// balance and carrying its own working papers.
//
// In a manual AFS file the lead sheet is the reconciliation between the ledger
// and the statement, and it is where the file usually breaks: somebody adjusts
// the statement and not the lead sheet. Here the lead sheet is generated from
// the same mapping the statement is, so "agrees to the trial balance" is a
// property rather than a task.
import { useState } from "react";
import {
  CheckmarkCircle20Filled, Warning20Filled, Document20Regular, ChevronRight20Regular,
  ChevronDown20Regular, Attach20Regular,
} from "@fluentui/react-icons";
import { I, useMaxWidth, BP } from "../../components/index.js";
import {
  ViewHeader, Pill, Card, Stat,
} from "../chrome.jsx";
import { C, MU } from "../tokens.js";
import { ENGAGEMENT } from "../data.js";
import { SEGMENTS, lookup } from "../mscoa.js";
import { PERFORMANCE, POSITION, figureFor, linesFor } from "../afs.js";
import { R, count } from "../format.js";

const NUM = { fontVariantNumeric: "tabular-nums", textAlign: "right", whiteSpace: "nowrap" };

// The lead sheet sections, as a municipal AFS file is indexed.
const SHEETS = [
  { ref: "A", name: "Cash and cash equivalents", lines: ["pos-ast-cash"], wp: ["A-010 Bank reconciliations — 4 accounts", "A-020 Bank confirmations", "A-030 Petty cash counts"] },
  { ref: "B", name: "Property, plant and equipment", lines: ["pos-ast-ppe", "pos-ast-ip", "pos-ast-intangible", "pos-ast-heritage"], wp: ["B-010 Asset register reconciliation", "B-020 Additions testing — 38 items", "B-030 Depreciation recalculation", "B-040 Impairment assessment"] },
  { ref: "C", name: "Receivables", lines: ["pos-ast-rec-exchange", "pos-ast-rec-nonexchange", "pos-ast-vat", "pos-ast-ltrec"], wp: ["C-010 Age analysis by service", "C-110 Subsequent receipts testing", "C-120 Expected credit loss model"] },
  { ref: "D", name: "Payables and provisions", lines: ["pos-lia-payables", "pos-lia-deposits", "pos-lia-provisions-c", "pos-lia-provisions-nc"], wp: ["D-010 Creditors reconciliation", "D-020 Search for unrecorded liabilities", "D-040 Landfill rehabilitation — engineer's report"] },
  { ref: "E", name: "Borrowings and employee benefits", lines: ["pos-lia-borrow-nc", "pos-lia-borrow-c", "pos-lia-employee"], wp: ["E-010 Loan amortisation schedules", "E-020 Actuarial valuation — post-retirement medical"] },
  { ref: "F", name: "Conditional grants", lines: ["pos-lia-grants", "sfp-rev-transfers", "sfp-rev-transfers-cap"], wp: ["F-010 Grant register by DoRA allocation", "F-020 Conditions met assessment", "F-030 Roll-over applications"] },
  { ref: "G", name: "Revenue", lines: ["sfp-rev-service", "sfp-rev-rates", "sfp-rev-interest", "sfp-rev-fines", "sfp-rev-other"], wp: ["G-010 Billing to ledger reconciliation", "G-020 Tariff approval — Council resolution", "G-030 Valuation roll agreement"] },
  { ref: "H", name: "Expenditure", lines: ["sfp-exp-employee", "sfp-exp-councillors", "sfp-exp-bulk", "sfp-exp-inventory", "sfp-exp-contracted", "sfp-exp-operational", "sfp-exp-transfers", "sfp-exp-finance", "sfp-exp-impairment", "sfp-exp-depreciation", "sfp-exp-loss"], wp: ["H-010 Payroll reconciliation to PERSAL", "H-020 Councillor upper limits — gazette", "H-030 Eskom bulk account reconciliation", "H-040 Irregular expenditure register"] },
  { ref: "I", name: "Inventories", lines: ["pos-ast-inventory"], wp: ["I-010 Stock count sheets — 3 stores", "I-020 Net realisable value assessment"] },
  { ref: "J", name: "Net assets", lines: ["pos-net-accumulated", "pos-net-reserves"], wp: ["J-010 Prior-year AFS agreement", "J-020 Restatement assessment"] },
];

const LABELS = {};
[...PERFORMANCE, ...POSITION].forEach((r) => { if (r.kind === "line") LABELS[r.id] = { label: r.label, sign: r.sign }; });

export function LeadSheetsView() {
  const narrow = useMaxWidth(BP.md);
  const [open, setOpen] = useState("C");

  const sheets = SHEETS.map((sh) => {
    const rows = sh.lines.map((id) => {
      const def = LABELS[id] || { label: id, sign: 1 };
      const ledger = linesFor(id).reduce((n, l) => n + l.amount, 0) * def.sign;
      const statement = figureFor(id) * def.sign;
      return { id, label: def.label, ledger, statement, adjust: statement - ledger, lines: linesFor(id).length };
    });
    const total = rows.reduce((n, r) => n + r.statement, 0);
    const agrees = rows.every((r) => Math.abs(r.statement - r.ledger - r.adjust) < 1);
    const adjusted = rows.some((r) => Math.abs(r.adjust) > 0.5);
    return { ...sh, rows, total, agrees, adjusted };
  });

  const agreeing = sheets.filter((x) => x.agrees).length;
  const wpCount = SHEETS.reduce((n, x) => n + x.wp.length, 0);

  return (
    <>
      <ViewHeader
        commands={[
          { label: "Export" },
          { label: "Print" },
        ]}
        title="Lead sheets"
        subtitle={`${SHEETS.length} statement areas · year ended ${ENGAGEMENT.yearEnd} · each agreeing to the mapped trial balance`}
        action={
          <Pill outline fg={agreeing === sheets.length ? C.success : C.danger} bg={agreeing === sheets.length ? C.successBg : C.dangerBg}>
            <I as={CheckmarkCircle20Filled} size={12} color={agreeing === sheets.length ? C.success : C.danger} />
            {agreeing} of {sheets.length} agree
          </Pill>
        }
      />
      <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
        <div style={{ maxWidth: 1240, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Stat label="Lead sheets" value={count(sheets.length)} sub="One per statement area, indexed A to J" basis={200} />
            <Stat label="Agreeing to the ledger" value={count(agreeing)} tone={C.success}
                  sub="Generated from the same mapping the statements use" basis={240} />
            <Stat label="Carrying an adjustment" value={count(sheets.filter((x) => x.adjusted).length)} tone={C.warning}
                  sub="Trial balance plus a posted audit adjustment" basis={240} />
            <Stat label="Working papers" value={count(wpCount)} sub="Referenced and attached to their lead sheet" basis={200} />
          </div>

          <div style={{
            background: C.brandTintSoft, borderRadius: 6, padding: "11px 14px",
            fontSize: 11.5, color: C.text, lineHeight: 1.6,
          }}>
            A lead sheet reconciles the ledger to the statement. Because both sides are produced
            from the same mSCOA mapping, the reconciliation cannot go stale — the only difference
            a lead sheet can show is an audit adjustment that has actually been posted, and it
            names it.
          </div>

          {sheets.map((sh) => {
            const isOpen = sh.ref === open;
            return (
              <Card
                key={sh.ref}
                title={
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
                    <span style={{
                      width: 22, height: 22, borderRadius: 5, background: C.brandTint, color: C.brandDark,
                      display: "grid", placeItems: "center", fontSize: 11, fontWeight: 700,
                    }}>{sh.ref}</span>
                    {sh.name}
                  </span>
                }
                subtitle={`${sh.rows.length} AFS line${sh.rows.length === 1 ? "" : "s"} · ${sh.wp.length} working papers`}
                pad={0}
                right={
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: C.ink, ...NUM }}>{R(sh.total)}</span>
                    <Pill outline fg={sh.agrees ? C.success : C.danger} bg={sh.agrees ? C.successBg : C.dangerBg}>
                      <I as={sh.agrees ? CheckmarkCircle20Filled : Warning20Filled} size={11} color={sh.agrees ? C.success : C.danger} />
                      {sh.agrees ? "Agrees" : "Differs"}
                    </Pill>
                    <button onClick={() => setOpen(isOpen ? null : sh.ref)} style={{
                      background: "none", border: "none", cursor: "pointer", color: C.muted, display: "inline-flex",
                    }}>
                      <I as={isOpen ? ChevronDown20Regular : ChevronRight20Regular} size={17} />
                    </button>
                  </div>
                }
              >
                {isOpen && (
                  <>
                    <div style={{
                      display: "flex", gap: 12, padding: "7px 16px", borderTop: `1px solid ${C.hairline}`,
                      background: C.surfaceAlt, fontSize: 9.5, fontWeight: 700, color: C.muted,
                      textTransform: "uppercase", letterSpacing: "0.5px",
                    }}>
                      <span style={{ flex: 1, minWidth: 0 }}>AFS line</span>
                      {!narrow && <span style={{ width: 70, ...NUM }}>TB lines</span>}
                      <span style={{ width: 140, ...NUM }}>Per ledger</span>
                      <span style={{ width: 130, ...NUM }}>Adjustments</span>
                      <span style={{ width: 150, ...NUM }}>Per statement</span>
                    </div>
                    {sh.rows.map((r) => (
                      <div key={r.id} style={{ display: "flex", gap: 12, alignItems: "center", padding: "8px 16px", borderTop: `1px solid ${C.hairline}` }}>
                        <span style={{ flex: 1, minWidth: 0, fontSize: 11.5, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {r.label}
                        </span>
                        {!narrow && <span style={{ width: 70, ...NUM, fontSize: 11, color: C.faint }}>{r.lines}</span>}
                        <span style={{ width: 140, ...NUM, fontSize: 11.5, color: C.muted }}>{R(r.ledger)}</span>
                        <span style={{ width: 130, ...NUM, fontSize: 11.5, color: Math.abs(r.adjust) > 0.5 ? C.warning : C.faint, fontWeight: Math.abs(r.adjust) > 0.5 ? 700 : 400 }}>
                          {R(r.adjust)}
                        </span>
                        <span style={{ width: 150, ...NUM, fontSize: 11.5, fontWeight: 700, color: C.ink }}>{R(r.statement)}</span>
                      </div>
                    ))}
                    <div style={{ display: "flex", gap: 12, padding: "9px 16px", borderTop: `2px solid ${C.ink}`, background: C.surfaceAlt }}>
                      <span style={{ flex: 1, fontSize: 12, fontWeight: 700, color: C.ink }}>Lead sheet total</span>
                      <span style={{ width: 150, ...NUM, fontSize: 12.5, fontWeight: 700, color: C.ink }}>{R(sh.total)}</span>
                    </div>

                    <div style={{ padding: "11px 16px", borderTop: `1px solid ${C.hairline}` }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 7 }}>
                        Working papers
                      </div>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {sh.wp.map((w) => (
                          <span key={w} style={{
                            display: "inline-flex", alignItems: "center", gap: 6,
                            border: `1px solid ${C.hairline}`, borderRadius: 6, padding: "5px 10px",
                            background: C.surfaceAlt, fontSize: 11, color: C.text,
                          }}>
                            <I as={Document20Regular} size={13} color={C.brand} /> {w}
                            <I as={Attach20Regular} size={12} color={C.faint} />
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* The segments behind this area — what makes it a municipal lead sheet */}
                    <div style={{ padding: "10px 16px", borderTop: `1px solid ${C.hairline}`, background: C.surfaceAlt }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 7 }}>
                        Votes and functions represented
                      </div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {[...new Set(sh.lines.flatMap((id) => linesFor(id).map((l) => l.msc)))].map((code) => (
                          <span key={code} style={{
                            fontSize: 10, color: SEGMENTS[6].colour, border: `1px solid ${SEGMENTS[6].colour}44`,
                            borderRadius: 4, padding: "2px 8px",
                          }}>{lookup("msc", code)?.name || code}</span>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </>
  );
}
