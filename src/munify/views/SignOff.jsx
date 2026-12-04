// Staged sign-off.
//
// Four signatures, in order, each locking everything before it. This is not
// workflow decoration: MFMA s126(1)(a) requires the Accounting Officer to
// submit the statements within two months of year end, and section 122(3)
// requires them to be prepared in accordance with GRAP. The signature is the
// act that makes the file the municipality's statements rather than a draft.
import {
  CheckmarkCircle20Filled, LockClosed20Regular, Signature20Regular,
  Warning20Filled, Send20Filled, Prohibited20Filled,
} from "@fluentui/react-icons";
import { AvatarChip, I } from "../../components/index.js";
import {
  ViewHeader, Btn, Pill, Card, Stat,
} from "../chrome.jsx";
import { C, MU } from "../tokens.js";
import { useMunify } from "../state.js";
import { MUNICIPALITY, ENGAGEMENT, memberFor, daysToDeadline } from "../data.js";
import { count } from "../format.js";

const WHAT_LOCKS = {
  preparer: "Locks the trial balance version and the AFS mapping. Nothing below the statements can move after this.",
  reviewer: "Locks the lead sheets and working papers. A further change requires the review to be reopened.",
  cfo: "Locks the audit adjustments and the notes. The statements become the ones that will be submitted.",
  ao: "Locks the engagement. The statements may then be submitted to the Auditor-General under MFMA s126.",
};

export function SignOffView({ setActive }) {
  const s = useMunify();
  const complete = s.signoff.every((x) => x.status === "signed");
  const blockers = [
    s.openPoints.length > 0 && {
      label: `${s.openPoints.length} review point${s.openPoints.length === 1 ? "" : "s"} not cleared`,
      goto: "review",
    },
    s.pendingAdjustments.length > 0 && {
      label: `${s.pendingAdjustments.length} audit adjustment${s.pendingAdjustments.length === 1 ? "" : "s"} awaiting approval`,
      goto: "journals",
    },
    s.validation.failed > 0 && {
      label: `${s.validation.failed} trial-balance lines fail mSCOA validation`,
      goto: "tb",
    },
  ].filter(Boolean);

  return (
    <>
      <ViewHeader
        commands={[
          { label: "Submit" },
          { label: "Export" },
          { label: "Print" },
        ]}
        title="Sign-off"
        subtitle={`${MUNICIPALITY.name} · Annual Financial Statements for the year ended ${ENGAGEMENT.yearEnd}`}
        action={
          <Pill outline fg={complete ? C.success : C.warning} bg={complete ? C.successBg : C.warningBg}>
            <I as={Signature20Regular} size={12} color={complete ? C.success : C.warning} />
            {count(s.signoff.filter((x) => x.status === "signed").length)} of {s.signoff.length} signed
          </Pill>
        }
      />
      <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
        <div style={{ maxWidth: 1000, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Stat label="Statutory date" value={ENGAGEMENT.statutoryDue}
                  tone={daysToDeadline <= 14 ? C.warning : C.ink}
                  sub={`${daysToDeadline} days · MFMA s126(1)(a)`} basis={240} />
            <Stat label="Signatures given" value={count(s.signoff.filter((x) => x.status === "signed").length)}
                  tone={C.success} sub={`of ${s.signoff.length} in the chain`} basis={200} />
            <Stat label="Blocking items" value={count(blockers.length)}
                  tone={blockers.length ? C.danger : C.success}
                  sub={blockers.length ? "Must be resolved before the chain completes" : "Nothing in the way"} basis={240} />
          </div>

          {blockers.length > 0 && (
            <Card title="Outstanding before sign-off can complete" pad={0}>
              {blockers.map((b) => (
                <div key={b.label} onClick={() => setActive(b.goto)} style={{
                  display: "flex", alignItems: "center", gap: 11, padding: "11px 16px",
                  borderTop: `1px solid ${C.hairline}`, cursor: "pointer",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = C.surfaceAlt)}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                  <I as={Warning20Filled} size={16} color={C.warning} />
                  <span style={{ fontSize: 12, color: C.ink, flex: 1 }}>{b.label}</span>
                  <Pill outline fg={C.warning} bg={C.warningBg}>Open</Pill>
                </div>
              ))}
            </Card>
          )}

          <Card title="Sign-off chain" subtitle="Each signature locks what came before it" pad={0}>
            {s.signoff.map((sg, i) => {
              const member = memberFor(sg.name);
              const signed = sg.status === "signed";
              const waiting = sg.status === "waiting";
              const canSign = waiting && !(sg.id === "cfo" && blockers.length > 0);
              return (
                <div key={sg.id} style={{
                  display: "flex", gap: 13, padding: "14px 16px", borderTop: `1px solid ${C.hairline}`,
                  background: waiting ? C.brandTintSoft : "transparent",
                }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flexShrink: 0 }}>
                    <AvatarChip initials={member?.initials || "··"} color={member?.colour || C.faint} size={34} />
                    {i < s.signoff.length - 1 && (
                      <div style={{ width: 2, flex: 1, background: signed ? C.success : C.hairline, minHeight: 18 }} />
                    )}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: C.ink }}>{sg.name}</span>
                      <span style={{ fontSize: 11, color: C.muted }}>{sg.title}</span>
                      <Pill outline
                            fg={signed ? C.success : waiting ? C.brand : C.faint}
                            bg={signed ? C.successBg : waiting ? C.brandTint : C.surfaceMute}>
                        <I as={signed ? CheckmarkCircle20Filled : waiting ? Signature20Regular : Prohibited20Filled}
                           size={11} color={signed ? C.success : waiting ? C.brand : C.faint} />
                        {signed ? `Signed ${sg.at}` : waiting ? "Signs next" : "Blocked"}
                      </Pill>
                    </div>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 7, marginTop: 5 }}>
                      <I as={LockClosed20Regular} size={13} color={C.faint} />
                      <span style={{ fontSize: 11, color: C.muted, lineHeight: 1.6 }}>{WHAT_LOCKS[sg.id]}</span>
                    </div>
                    {waiting && (
                      <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <Btn size="sm" disabled={!canSign} onClick={() => s.sign(sg.id)}>
                          <I as={Signature20Regular} size={13} /> Sign as {sg.role}
                        </Btn>
                        {!canSign && (
                          <span style={{ fontSize: 10.5, color: C.warning }}>
                            Blocked while {blockers.length} item{blockers.length === 1 ? "" : "s"} remain outstanding.
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </Card>

          <Card
            title="Submission to the Auditor-General"
            subtitle="MFMA s126(1)(a) — within two months of the end of the financial year"
          >
            <div style={{ display: "flex", gap: 11, alignItems: "flex-start" }}>
              <I as={complete ? CheckmarkCircle20Filled : Warning20Filled} size={18} color={complete ? C.success : C.warning} />
              <div style={{ fontSize: 11.5, color: C.text, lineHeight: 1.7 }}>
                {complete
                  ? `The engagement is signed and locked. The statements for the year ended ${ENGAGEMENT.yearEnd} may be submitted to the Auditor-General in the National Treasury specimen format, with the mSCOA data string behind every figure.`
                  : `The Accounting Officer's signature is what permits submission. Until the chain is complete the engagement stays open and the statements remain a draft — which is the only honest state for a file with ${blockers.length} outstanding item${blockers.length === 1 ? "" : "s"}.`}
              </div>
            </div>
            <div style={{ marginTop: 12, display: "flex", gap: 9, flexWrap: "wrap" }}>
              <Btn disabled={!complete} onClick={() => setActive("statements")}>
                <I as={Send20Filled} size={14} /> Submit to the Auditor-General
              </Btn>
              <Btn variant="secondary" onClick={() => setActive("statements")}>Open the statements</Btn>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
