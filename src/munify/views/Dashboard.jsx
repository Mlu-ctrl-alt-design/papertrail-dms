// The engagement dashboard — where the AFS file is, what it says, and what is
// still in the way.
//
// Three questions, in the order a Chief Financial Officer asks them in August:
// are we going to make the statutory date, do the numbers hold, and what is
// outstanding. Everything on this screen is derived from the engagement, so it
// cannot be out of date with the file it describes.
import {
  CheckmarkCircle20Filled, Clock20Regular, Warning20Filled, Prohibited20Filled,
  ChevronRight20Regular, ShieldCheckmark20Regular, Calendar20Regular,
  Scales20Regular, Money20Regular, Building20Regular, ArrowTrendingLines20Regular,
} from "@fluentui/react-icons";
import { AvatarChip, I, useMaxWidth, BP } from "../../components/index.js";
import {
  ViewHeader, Btn, Pill, Card, Stat,
} from "../chrome.jsx";
import { C, MU } from "../tokens.js";
import { useMunify } from "../state.js";
import { MUNICIPALITY, ENGAGEMENT, memberFor, daysToDeadline } from "../data.js";
import { CHART_VERSION } from "../mscoa.js";
import { R, Rshort, count } from "../format.js";

const TONE = {
  success: { fg: C.success, bg: C.successBg },
  warning: { fg: C.warning, bg: C.warningBg },
  danger: { fg: C.danger, bg: C.dangerBg },
  muted: { fg: C.muted, bg: C.surfaceMute },
};

// ─── Stage rail ───────────────────────────────────────────────────────────────
// Nine gates, left to right. A stage cannot start until the one before it is
// signed, so showing them as a rail rather than a checklist is the honest
// shape: it is a sequence, not a to-do list.
function StageRail({ stages, current, narrow }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 0 }}>
      {stages.map((s, i) => {
        const isCurrent = s.id === current.id;
        const fg = s.done ? C.success : isCurrent ? C.brand : C.faint;
        const bg = s.done ? C.successBg : isCurrent ? C.brandTint : C.surfaceMute;
        return (
          <div key={s.id} style={{
            flex: narrow ? "1 1 160px" : "1 1 0",
            minWidth: 0, padding: "0 10px 0 0", position: "relative",
          }}>
            {/* Connector */}
            {i < stages.length - 1 && !narrow && (
              <div style={{
                position: "absolute", top: 13, left: 26, right: 4, height: 2,
                background: s.done ? C.success : C.hairline,
              }} />
            )}
            <div style={{
              width: 26, height: 26, borderRadius: "50%", background: bg, color: fg,
              display: "grid", placeItems: "center", fontSize: 11, fontWeight: 700,
              border: `1.5px solid ${fg}`, position: "relative", zIndex: 1,
            }}>
              {s.done ? <I as={CheckmarkCircle20Filled} size={15} color={C.success} /> : s.n}
            </div>
            <div style={{ marginTop: 7, paddingRight: 6 }}>
              <div style={{
                fontSize: 11, fontWeight: isCurrent ? 700 : 600,
                color: s.done ? C.ink : isCurrent ? C.brand : C.faint, lineHeight: 1.3,
              }}>{s.name}</div>
              <div style={{ fontSize: 9.5, color: C.faint, marginTop: 2 }}>
                {s.done ? `${s.at} · ${s.by}` : isCurrent ? "In progress" : "Not started"}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DashboardView({ setActive }) {
  const s = useMunify();
  const narrow = useMaxWidth(BP.lg);
  const v = s.position.values;
  const p = s.performance.values;
  const priorP = s.priorPerformance.values;
  const qaFailed = s.qa.filter((c) => !c.ok);
  const surplusUp = p.surplus >= priorP.surplus;

  return (
    <>
      <ViewHeader
        commands={[
          { label: "Refresh" },
          { label: "Open Statements", onClick: () => setActive("statements") },
          { label: "Print" },
          { label: "Export" },
        ]}
        title="Annual Financial Statements 2025/26"
        subtitle={`${MUNICIPALITY.name} · ${MUNICIPALITY.demarcation} · ${MUNICIPALITY.category} · ${MUNICIPALITY.province}`}
        action={
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.6px" }}>
                MFMA s126 — due to the Auditor-General
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: daysToDeadline <= 14 ? C.warning : C.ink }}>
                {ENGAGEMENT.statutoryDue} · {daysToDeadline} days
              </div>
            </div>
            <Btn size="lg" onClick={() => setActive("statements")}>
              Open the statements <I as={ChevronRight20Regular} size={15} />
            </Btn>
          </div>
        }
      />

      <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
        <div style={{ maxWidth: 1360, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

          {/* ── Key figures ───────────────────────────────────────────────── */}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Stat
              label="Total revenue"
              value={Rshort(p["rev-total"])}
              sub={`${R(p["rev-total"])} · prior year ${R(priorP["rev-total"])}`}
              icon={<I as={Money20Regular} size={13} color={C.muted} />}
              basis={220}
            />
            <Stat
              label="Total expenditure"
              value={Rshort(p["exp-total"])}
              sub={`${R(p["exp-total"])} · prior year ${R(priorP["exp-total"])}`}
              icon={<I as={Money20Regular} size={13} color={C.muted} />}
              basis={220}
            />
            <Stat
              label="Surplus for the year"
              value={Rshort(p.surplus)}
              tone={p.surplus >= 0 ? C.success : C.danger}
              sub={`${surplusUp ? "Up" : "Down"} on ${R(priorP.surplus)} last year`}
              icon={<I as={ArrowTrendingLines20Regular} size={13} color={p.surplus >= 0 ? C.success : C.danger} />}
              basis={220}
            />
            <Stat
              label="Total assets"
              value={Rshort(v["ast-total"])}
              sub={`Net assets ${R(v["net-total"])}`}
              icon={<I as={Building20Regular} size={13} color={C.muted} />}
              basis={220}
            />
            <Stat
              label="Cash at year end"
              value={Rshort(v["pos-ast-cash"])}
              sub={s.flow.ties ? "Cash flow statement ties to this balance" : "Cash flow does not tie"}
              tone={C.ink}
              icon={<I as={Scales20Regular} size={13} color={C.muted} />}
              basis={220}
            />
          </div>

          {/* ── Progress ──────────────────────────────────────────────────── */}
          <Card
            title="Engagement progress"
            subtitle={`Stage ${s.current.n} of ${s.stages.length} — ${s.current.name} · ${s.current.owner}`}
            right={
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 11, color: C.muted }}>{s.stagesDone} complete</span>
                <Pill outline fg={C.brand} bg={C.brandTint}>{s.progress}%</Pill>
              </div>
            }
          >
            <StageRail stages={s.stages} current={s.current} narrow={narrow} />
            <div style={{
              marginTop: 14, background: C.brandTintSoft, borderRadius: 6, padding: "10px 13px",
              fontSize: 11.5, color: C.text, lineHeight: 1.6,
            }}>
              <strong>{s.current.name}.</strong> {s.current.blurb}
            </div>
          </Card>

          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
            {/* ── Open items ──────────────────────────────────────────────── */}
            <Card
              title="Open items"
              subtitle="What is between this engagement and the Auditor-General"
              pad={0}
              style={{ flex: "1 1 520px" }}
            >
              {s.openItems.map((it) => {
                const t = TONE[it.tone];
                const Icon = it.tone === "danger" ? Prohibited20Filled
                  : it.tone === "warning" ? Warning20Filled
                  : it.tone === "success" ? CheckmarkCircle20Filled : Clock20Regular;
                return (
                  <div
                    key={it.id}
                    onClick={() => setActive(
                      it.goto === "validate" ? "tb"
                      : it.goto === "journals" ? "journals"
                      : it.goto === "review" ? "review" : "signoff",
                    )}
                    style={{
                      display: "flex", alignItems: "center", gap: 12, padding: "12px 16px",
                      borderTop: `1px solid ${C.hairline}`, cursor: "pointer",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = C.surfaceAlt)}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <div style={{
                      width: 30, height: 30, borderRadius: 7, background: t.bg,
                      display: "grid", placeItems: "center", flexShrink: 0,
                    }}>
                      <I as={Icon} size={16} color={t.fg} />
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: C.ink }}>{it.label}</div>
                      <div style={{ fontSize: 11, color: C.muted, lineHeight: 1.5, marginTop: 2 }}>{it.detail}</div>
                    </div>
                    <Pill outline fg={t.fg} bg={t.bg} style={{ flexShrink: 0 }}>{it.kind}</Pill>
                    <I as={ChevronRight20Regular} size={15} color={C.faint} />
                  </div>
                );
              })}
            </Card>

            {/* ── Compliance ──────────────────────────────────────────────── */}
            <div style={{ flex: "1 1 360px", display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
              <Card
                title="mSCOA compliance"
                subtitle={`${CHART_VERSION.name} · ${CHART_VERSION.financialYear}`}
                right={
                  <Pill outline
                        fg={s.validation.compliant ? C.success : C.danger}
                        bg={s.validation.compliant ? C.successBg : C.dangerBg}>
                    <I as={ShieldCheckmark20Regular} size={11} color={s.validation.compliant ? C.success : C.danger} />
                    {s.validation.compliant ? "Compliant" : `${s.validation.failed} failing`}
                  </Pill>
                }
              >
                <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
                  <div style={{ flex: 1, textAlign: "center", background: C.successBg, borderRadius: 6, padding: "10px 6px" }}>
                    <div style={{ fontSize: 20, fontWeight: 700, color: C.success, lineHeight: 1.1 }}>{count(s.validation.passed)}</div>
                    <div style={{ fontSize: 10, color: C.success, fontWeight: 600 }}>lines pass</div>
                  </div>
                  <div style={{ flex: 1, textAlign: "center", background: C.dangerBg, borderRadius: 6, padding: "10px 6px" }}>
                    <div style={{ fontSize: 20, fontWeight: 700, color: C.danger, lineHeight: 1.1 }}>{count(s.validation.failed)}</div>
                    <div style={{ fontSize: 10, color: C.danger, fontWeight: 600 }}>lines fail</div>
                  </div>
                  <div style={{ flex: 1, textAlign: "center", background: C.warningBg, borderRadius: 6, padding: "10px 6px" }}>
                    <div style={{ fontSize: 20, fontWeight: 700, color: C.warning, lineHeight: 1.1 }}>{count(s.validation.warnings.length)}</div>
                    <div style={{ fontSize: 10, color: C.warning, fontWeight: 600 }}>warnings</div>
                  </div>
                </div>
                <div style={{ fontSize: 11, color: C.muted, lineHeight: 1.6 }}>
                  Every transaction is checked against all seven segments at posting level,
                  plus the Treasury business rules. A failing line is corrected in the
                  financial system and re-imported — never patched in the engagement.
                </div>
                <div style={{ marginTop: 10 }}>
                  <Btn variant="secondary" size="sm" onClick={() => setActive("tb")}>
                    Open the validation report <I as={ChevronRight20Regular} size={13} />
                  </Btn>
                </div>
              </Card>

              <Card
                title="Quality assurance"
                subtitle="Checks that must hold before the file goes to review"
                right={
                  <Pill outline fg={qaFailed.length ? C.warning : C.success} bg={qaFailed.length ? C.warningBg : C.successBg}>
                    {s.qa.length - qaFailed.length} / {s.qa.length}
                  </Pill>
                }
                pad={0}
              >
                {s.qa.slice(0, 5).map((c) => (
                  <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px 16px", borderTop: `1px solid ${C.hairline}` }}>
                    <I as={c.ok ? CheckmarkCircle20Filled : Warning20Filled} size={14} color={c.ok ? C.success : C.warning} />
                    <span style={{ fontSize: 11.5, color: C.ink, flex: 1, minWidth: 0 }}>{c.name}</span>
                  </div>
                ))}
                <div style={{ padding: "9px 16px", borderTop: `1px solid ${C.hairline}` }}>
                  <Btn variant="secondary" size="sm" onClick={() => setActive("review")}>
                    All {s.qa.length} checks <I as={ChevronRight20Regular} size={13} />
                  </Btn>
                </div>
              </Card>
            </div>
          </div>

          {/* ── The file, and who holds it ─────────────────────────────────── */}
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
            <Card title="Engagement" subtitle="Locked when the trial balance was imported" style={{ flex: "1 1 420px" }} pad={0}>
              {[
                ["Reporting framework", ENGAGEMENT.framework],
                ["Specimen", ENGAGEMENT.specimen],
                ["Financial year", `${ENGAGEMENT.yearStart} to ${ENGAGEMENT.yearEnd}`],
                ["Comparative", `Year ended ${ENGAGEMENT.priorYearEnd}`],
                ["mSCOA chart version", `${CHART_VERSION.name} · effective ${CHART_VERSION.effective}`],
                ["Regulation", CHART_VERSION.gazette],
                ["Statutory date", `${ENGAGEMENT.statutoryDue} · MFMA s126(1)(a)`],
              ].map(([k, val]) => (
                <div key={k} style={{ display: "flex", gap: 14, padding: "9px 16px", borderTop: `1px solid ${C.hairline}` }}>
                  <span style={{ width: 150, flexShrink: 0, fontSize: 11.5, color: C.muted }}>{k}</span>
                  <span style={{ fontSize: 11.5, color: C.ink, minWidth: 0, flex: 1 }}>{val}</span>
                </div>
              ))}
            </Card>

            <Card title="Sign-off chain" subtitle="Each signature locks everything before it" style={{ flex: "1 1 420px" }} pad={0}>
              {s.signoff.map((sg) => {
                const tone = sg.status === "signed" ? TONE.success
                  : sg.status === "waiting" ? TONE.warning : TONE.muted;
                const member = memberFor(sg.name);
                return (
                  <div key={sg.id} style={{ display: "flex", alignItems: "center", gap: 11, padding: "10px 16px", borderTop: `1px solid ${C.hairline}` }}>
                    <AvatarChip initials={member?.initials || "··"} color={member?.colour || C.faint} size={28} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: C.ink }}>{sg.name}</div>
                      <div style={{ fontSize: 10.5, color: C.muted }}>{sg.role} · {sg.title}</div>
                    </div>
                    <span style={{ fontSize: 10.5, color: C.faint }}>{sg.at || "—"}</span>
                    <Pill outline fg={tone.fg} bg={tone.bg} style={{ flexShrink: 0 }}>
                      {sg.status === "signed" ? "Signed" : sg.status === "waiting" ? "Next" : "Blocked"}
                    </Pill>
                  </div>
                );
              })}
              <div style={{ padding: "9px 16px", borderTop: `1px solid ${C.hairline}`, display: "flex", alignItems: "center", gap: 9 }}>
                <I as={Calendar20Regular} size={14} color={C.muted} />
                <span style={{ fontSize: 11, color: C.muted, flex: 1 }}>
                  Interim statements are produced from this same engagement, at any month end.
                </span>
                <Btn variant="secondary" size="sm" onClick={() => setActive("signoff")}>Sign-off</Btn>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
