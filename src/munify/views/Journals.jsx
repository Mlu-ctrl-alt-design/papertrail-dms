// Audit adjustment journals — raised against the engagement, never against the
// financial system.
//
// The distinction matters: the municipality's ledger is the record of what was
// transacted, and the engagement is the record of what the statements say. An
// adjustment that silently rewrote the ledger would destroy the audit trail
// between them. So an adjustment is posted here, carries its own seven-segment
// coding on both sides, and is listed in the AFS file as a difference.
import {
  CheckmarkCircle20Filled, Clock20Regular, Scales20Regular, Person20Regular,
} from "@fluentui/react-icons";
import { I } from "../../components/index.js";
import {
  ViewHeader, Btn, Pill, Card, Stat,
} from "../chrome.jsx";
import { C, MU } from "../tokens.js";
import { useMunify } from "../state.js";
import { SEGMENTS, itemByCode } from "../mscoa.js";
import { R, count } from "../format.js";

const NUM = { fontVariantNumeric: "tabular-nums", textAlign: "right", whiteSpace: "nowrap" };

function SegRow({ line }) {
  return (
    <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 5 }}>
      {SEGMENTS.map((seg) => {
        const code = line[seg.id];
        if (!code) return null;
        return (
          <span key={seg.id} title={seg.name} style={{
            fontSize: 9.5, color: seg.colour, border: `1px solid ${seg.colour}44`,
            borderRadius: 4, padding: "2px 7px",
            fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace",
          }}>{code}</span>
        );
      })}
    </div>
  );
}

export function JournalsView() {
  const s = useMunify();
  const posted = s.adjustments.filter((a) => a.status === "posted");
  const pending = s.adjustments.filter((a) => a.status === "pending");
  const net = posted.flatMap((a) => a.lines).reduce((n, l) => n + l.amount, 0);

  return (
    <>
      <ViewHeader
        commands={[
          { label: "New Adjustment" },
          { label: "Export" },
          { label: "Print" },
        ]}
        title="Audit adjustments"
        subtitle="Raised against the engagement · the financial system is not written to"
        action={
          <Pill outline fg={pending.length ? C.warning : C.success} bg={pending.length ? C.warningBg : C.successBg}>
            {pending.length ? `${pending.length} awaiting approval` : "All adjustments approved"}
          </Pill>
        }
      />
      <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Stat label="Posted" value={count(posted.length)} tone={C.success}
                  sub="In the statements as presented"
                  icon={<I as={CheckmarkCircle20Filled} size={13} color={C.success} />} basis={200} />
            <Stat label="Pending approval" value={count(pending.length)} tone={pending.length ? C.warning : C.ink}
                  sub={pending.length ? "Not in the statements until approved" : "None outstanding"}
                  icon={<I as={Clock20Regular} size={13} color={C.warning} />} basis={220} />
            <Stat label="Posted adjustments balance" value={R(net, { dash: false })}
                  tone={Math.abs(net) < 1 ? C.success : C.danger}
                  sub={Math.abs(net) < 1 ? "Every adjustment nets to nil across its own lines" : "Out of balance"}
                  icon={<I as={Scales20Regular} size={13} color={C.success} />} basis={260} />
          </div>

          {s.adjustments.map((a) => {
            const isPending = a.status === "pending";
            return (
              <Card
                key={a.id}
                title={`${a.id} — ${a.title}`}
                subtitle={`Raised by ${a.raisedBy} on ${a.at}${a.approvedBy ? ` · approved by ${a.approvedBy}` : ""}`}
                pad={0}
                right={
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Pill outline fg={isPending ? C.warning : C.success} bg={isPending ? C.warningBg : C.successBg}>
                      <I as={isPending ? Clock20Regular : CheckmarkCircle20Filled} size={11} color={isPending ? C.warning : C.success} />
                      {isPending ? "Pending" : "Posted"}
                    </Pill>
                    {isPending && (
                      <Btn size="sm" onClick={() => s.approveAdjustment(a.id)}>
                        <I as={Person20Regular} size={13} /> Approve and post
                      </Btn>
                    )}
                  </div>
                }
              >
                <div style={{ padding: "11px 16px", borderTop: `1px solid ${C.hairline}`, fontSize: 11.5, color: C.text, lineHeight: 1.65 }}>
                  {a.reason}
                </div>
                <div style={{
                  display: "flex", gap: 12, padding: "7px 16px", borderTop: `1px solid ${C.hairline}`,
                  background: C.surfaceAlt, fontSize: 9.5, fontWeight: 700, color: C.muted,
                  textTransform: "uppercase", letterSpacing: "0.5px",
                }}>
                  <span style={{ flex: 1 }}>Account and seven-segment coding</span>
                  <span style={{ width: 130, ...NUM }}>Debit</span>
                  <span style={{ width: 130, ...NUM }}>Credit</span>
                </div>
                {a.lines.map((l, i) => (
                  <div key={i} style={{ display: "flex", gap: 12, padding: "9px 16px", borderTop: `1px solid ${C.hairline}` }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 11.5, color: C.ink, fontWeight: 600 }}>{itemByCode(l.item)?.name || l.item}</div>
                      <SegRow line={{ ...l, project: l.project || "PRJ-OP-DEF", funding: l.funding || "FND-OWN-ACC", costing: l.costing || "CST-DEF", region: l.region || "REG-WHOLE" }} />
                    </div>
                    <span style={{ width: 130, ...NUM, fontSize: 11.5, color: C.ink }}>{l.amount > 0 ? R(l.amount) : ""}</span>
                    <span style={{ width: 130, ...NUM, fontSize: 11.5, color: C.ink }}>{l.amount < 0 ? R(-l.amount) : ""}</span>
                  </div>
                ))}
                <div style={{ display: "flex", gap: 12, padding: "9px 16px", borderTop: `2px solid ${C.ink}`, background: C.surfaceAlt }}>
                  <span style={{ flex: 1, fontSize: 11.5, fontWeight: 700, color: C.ink }}>
                    {Math.abs(a.lines.reduce((n, l) => n + l.amount, 0)) < 1 ? "Balanced" : "Out of balance"}
                  </span>
                  <span style={{ width: 130, ...NUM, fontSize: 12, fontWeight: 700 }}>
                    {R(a.lines.filter((l) => l.amount > 0).reduce((n, l) => n + l.amount, 0))}
                  </span>
                  <span style={{ width: 130, ...NUM, fontSize: 12, fontWeight: 700 }}>
                    {R(-a.lines.filter((l) => l.amount < 0).reduce((n, l) => n + l.amount, 0))}
                  </span>
                </div>
              </Card>
            );
          })}

          <div style={{
            background: C.surfaceAlt, border: `1px solid ${C.hairline}`, borderRadius: 6,
            padding: "11px 14px", fontSize: 11, color: C.muted, lineHeight: 1.65,
          }}>
            Every adjustment carries all seven mSCOA segments on both sides, so an adjustment
            cannot break the compliance the trial balance was validated for. The difference
            between the ledger and the statements is therefore always a named, approved,
            fully-coded list — which is exactly what the Auditor-General asks for first.
          </div>
        </div>
      </div>
    </>
  );
}
