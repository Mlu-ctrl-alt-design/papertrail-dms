// Quality assurance and review.
//
// Two different things, deliberately on one screen. QA is what the system can
// check: casting, cross-casting, roll-forward, the cash flow tying to the bank.
// Review is what only a person can do: tick marks and review points against
// the statements and notes. A review point is *cleared*, not answered — an
// answered point is still an open point, and the distinction is the one that
// keeps an AFS file honest.
import { useState } from "react";
import {
  CheckmarkCircle20Filled, Warning20Filled, Prohibited20Filled, Checkmark20Regular,
  Comment20Regular, Person20Regular,
} from "@fluentui/react-icons";
import { AvatarChip, I } from "../../components/index.js";
import {
  ViewHeader, Btn, Pill, Tabs, Card, Stat,
} from "../chrome.jsx";
import { C, MU } from "../tokens.js";
import { useMunify } from "../state.js";
import { memberFor } from "../data.js";
import { R, count } from "../format.js";

const TONE = {
  cleared: { fg: C.success, bg: C.successBg, icon: CheckmarkCircle20Filled, label: "Cleared" },
  answered: { fg: C.warning, bg: C.warningBg, icon: Comment20Regular, label: "Answered — not cleared" },
  open: { fg: C.danger, bg: C.dangerBg, icon: Prohibited20Filled, label: "Open" },
};

function QaTab() {
  const s = useMunify();
  const failed = s.qa.filter((c) => !c.ok);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Stat label="Checks passing" value={count(s.qa.length - failed.length)} tone={C.success}
              sub={`of ${s.qa.length} run over this engagement`}
              icon={<I as={CheckmarkCircle20Filled} size={13} color={C.success} />} basis={220} />
        <Stat label="Checks outstanding" value={count(failed.length)} tone={failed.length ? C.warning : C.success}
              sub={failed.length ? "Must be resolved before sign-off" : "Nothing outstanding"}
              icon={<I as={Warning20Filled} size={13} color={C.warning} />} basis={220} />
        <Stat label="mSCOA lines failing" value={count(s.validation.failed)} tone={s.validation.failed ? C.danger : C.success}
              sub="Corrected in the financial system, not here" basis={220} />
      </div>

      <Card title="Automated checks" subtitle="Statements about the books that must be true — not reminders to check them" pad={0}>
        {s.qa.map((c) => (
          <div key={c.id} style={{
            display: "flex", gap: 11, padding: "12px 16px", borderTop: `1px solid ${C.hairline}`,
            background: c.ok ? "transparent" : C.warningBg,
          }}>
            <I as={c.ok ? CheckmarkCircle20Filled : Warning20Filled} size={16} color={c.ok ? C.success : C.warning} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: C.ink }}>{c.name}</div>
              <div style={{ fontSize: 11.5, color: C.muted, lineHeight: 1.6, marginTop: 2 }}>{c.detail}</div>
              {c.note && <div style={{ fontSize: 11, color: C.warning, fontWeight: 600, marginTop: 4 }}>{c.note}</div>}
            </div>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: c.ok ? C.success : C.warning, fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>
              {typeof c.value === "number" && Math.abs(c.value) > 1000 ? R(c.value) : c.ok ? "Pass" : c.value}
            </span>
          </div>
        ))}
      </Card>
    </div>
  );
}

function ReviewTab() {
  const s = useMunify();
  const cleared = s.reviewPoints.filter((r) => r.status === "cleared").length;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Stat label="Review points" value={count(s.reviewPoints.length)} sub="Raised across the statements and notes" basis={200} />
        <Stat label="Cleared" value={count(cleared)} tone={C.success} sub="Signed off by the reviewer who raised them" basis={200} />
        <Stat label="Not cleared" value={count(s.openPoints.length)} tone={s.openPoints.length ? C.danger : C.success}
              sub="Sign-off is blocked while any remain" basis={220} />
      </div>

      <div style={{
        background: C.brandTintSoft, borderRadius: 6, padding: "11px 14px",
        fontSize: 11.5, color: C.text, lineHeight: 1.6,
      }}>
        A point that has been answered is still an open point. Only the reviewer who raised it
        can clear it, and the engagement cannot move to sign-off while any remain — which is
        the control that stops a review becoming a conversation.
      </div>

      {s.reviewPoints.map((r) => {
        const t = TONE[r.status];
        const who = memberFor(r.raisedBy);
        return (
          <Card
            key={r.id}
            title={`${r.id} — ${r.ref}`}
            subtitle={`${r.raisedBy} · ${r.role} · ${r.at}`}
            right={
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <Pill outline fg={t.fg} bg={t.bg}>
                  <I as={t.icon} size={11} color={t.fg} /> {t.label}
                </Pill>
                {r.status === "answered" && (
                  <Btn size="sm" onClick={() => s.clearReviewPoint(r.id)}>
                    <I as={Checkmark20Regular} size={13} /> Clear
                  </Btn>
                )}
                {r.status === "open" && (
                  <Btn size="sm" variant="secondary"
                       onClick={() => s.answerReviewPoint(r.id, "Responded to by the preparer; awaiting the reviewer's clearance.")}>
                    Respond
                  </Btn>
                )}
              </div>
            }
          >
            <div style={{ display: "flex", gap: 11 }}>
              <AvatarChip initials={who?.initials || "··"} color={who?.colour || C.faint} size={26} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 11.5, color: C.ink, lineHeight: 1.65 }}>{r.point}</div>
                {r.response && (
                  <div style={{
                    marginTop: 9, background: C.surfaceAlt, borderLeft: `3px solid ${C.brand}`,
                    borderRadius: 4, padding: "9px 11px", fontSize: 11.5, color: C.text, lineHeight: 1.6,
                  }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 3 }}>
                      Response
                    </div>
                    {r.response}
                  </div>
                )}
                {r.status === "cleared" && (
                  <div style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 9, fontSize: 11, color: C.success, fontWeight: 600 }}>
                    <I as={CheckmarkCircle20Filled} size={13} color={C.success} />
                    Cleared by {r.clearedBy} on {r.clearedAt}
                  </div>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

export function ReviewView() {
  const s = useMunify();
  const [tab, setTab] = useState("review");
  const failed = s.qa.filter((c) => !c.ok).length;
  return (
    <>
      <ViewHeader
        commands={[
          { label: "Add Review Point" },
          { label: "Export" },
          { label: "Print" },
        ]}
        title="Quality assurance and review"
        subtitle="What the system can check, and what only a reviewer can"
        action={
          <Pill outline fg={s.openPoints.length ? C.danger : C.success} bg={s.openPoints.length ? C.dangerBg : C.successBg}>
            <I as={Person20Regular} size={12} color={s.openPoints.length ? C.danger : C.success} />
            {s.openPoints.length ? `${s.openPoints.length} points not cleared` : "Review complete"}
          </Pill>
        }
      />
      <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
          <Tabs
            active={tab}
            onChange={setTab}
            items={[
              { id: "review", label: "Review points", count: s.reviewPoints.length },
              { id: "qa", label: "Quality assurance", count: failed || undefined },
            ]}
          />
          {tab === "review" ? <ReviewTab /> : <QaTab />}
        </div>
      </div>
    </>
  );
}
