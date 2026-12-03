// Opt-in — how consent to message an employee on WhatsApp is collected, what
// the record of it looks like, and what happens when someone opts out.
//
// This is the screen that answers the question every WhatsApp pitch gets asked
// and almost none of them can answer: *how did you get permission?* It walks
// the conversation beat by beat on a handset, then shows the register the
// conversation writes to — and an opt-in captured here changes who the next
// broadcast can actually reach, because it is the same consent record the
// composer reads.
import { useState } from "react";
import {
  CheckmarkCircle20Filled, Warning20Filled, Prohibited20Filled, QrCode20Regular,
  Chat20Filled, DocumentBulletList20Regular, Globe20Regular, Person20Regular,
  Phone20Regular, ArrowCounterclockwise20Regular, ShieldCheckmark20Regular,
  Clock20Regular, Play20Filled,
} from "@fluentui/react-icons";
import {
  ViewHeader, Btn, Pill, Tabs, AvatarChip, I, C,
  PhoneFrame, WaBody, useMaxWidth, BP,
} from "../../components/index.js";
import { useComms } from "../state.js";
import {
  OPTIN_METHODS, OPTIN_SCRIPT, CONSENT_POLICY, CONSENT_PURPOSES,
  OPTOUT, SOURCE_LABEL, totalCollected,
} from "../optin.js";
import { CONSENT_LABEL, deptName, ORG } from "../data.js";
import { fmt, pct, nowTime, renderBody } from "../helpers.js";
import { Card, Stat } from "../ui.jsx";
import { Mono } from "./Templates.jsx";

const METHOD_ICON = {
  keyword: Chat20Filled,
  qr: QrCode20Regular,
  hr: DocumentBulletList20Regular,
  ess: Globe20Regular,
  assisted: Person20Regular,
  ussd: Phone20Regular,
};

const CONSENT_TONE = {
  opted_in: { fg: C.success, bg: C.successBg, icon: CheckmarkCircle20Filled },
  pending: { fg: C.warning, bg: C.warningBg, icon: Clock20Regular },
  opted_out: { fg: C.danger, bg: C.dangerBg, icon: Prohibited20Filled },
};

// ─── The handset, played one beat at a time ───────────────────────────────────
function OptInConversation({ step, person }) {
  const clock = nowTime();
  const shown = OPTIN_SCRIPT.slice(0, step);

  return (
    <PhoneFrame width="100%" headerBg="#F6F6F6" statusTime={clock} statusTone="dark">
      <div style={{
        background: "#F6F6F6", borderBottom: "0.5px solid #D4D4D8",
        padding: "4px 12px 8px", display: "flex", alignItems: "center", gap: 8,
      }}>
        <div style={{ width: 30, height: 30, borderRadius: "50%", background: "#101114", display: "grid", placeItems: "center", flexShrink: 0 }}>
          <img src="/xiquel-mark.png" alt="" style={{ width: 19 }} />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#000", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              NW Provincial Government
            </span>
            <I as={CheckmarkCircle20Filled} size={11} color="#00A884" />
          </div>
          <div style={{ fontSize: 10.5, color: "#8E8E93" }}>Business account</div>
        </div>
      </div>

      <div style={{
        background: "#EFEAE2", padding: "12px 9px 16px",
        minHeight: 400, maxHeight: 440, overflowY: "auto",
        display: "flex", flexDirection: "column", gap: 8,
      }}>
        {shown.length === 0 && (
          <div style={{ textAlign: "center", color: "#54656F", fontSize: 12, marginTop: 120, padding: "0 28px", lineHeight: 1.6 }}>
            No conversation yet. Nothing may be sent to this number.
          </div>
        )}
        {shown.map((m) => {
          const mine = m.from === "employee";
          return (
            <div key={m.id} className="fade-up" style={{ display: "flex", justifyContent: mine ? "flex-end" : "flex-start" }}>
              <div style={{
                background: mine ? "#E7FFDB" : "#fff", borderRadius: 7.5,
                padding: "6px 8px 5px", maxWidth: "82%",
                boxShadow: "0 1px 0.5px rgba(11,20,26,0.13)",
              }}>
                <WaBody text={renderBody(m.body, person)} size={12.5} />
                {m.buttons && (
                  <div style={{ marginTop: 6, borderTop: "1px solid #e9edef", paddingTop: 4 }}>
                    {m.buttons.map((b) => (
                      <div key={b} style={{
                        textAlign: "center", color: "#00A5F4", fontSize: 12,
                        fontWeight: 500, padding: "5px 0", borderTop: "1px solid #e9edef",
                      }}>{b}</div>
                    ))}
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 1 }}>
                  <span style={{ fontSize: 10, color: "#667781" }}>{clock}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{
        background: "#F6F6F6", borderTop: "0.5px solid #D4D4D8",
        padding: "8px 12px", fontSize: 11.5, color: "#A3A3A8",
      }}>Message</div>
    </PhoneFrame>
  );
}

// ─── Tab 1: how it is collected ───────────────────────────────────────────────
function MethodCard({ m }) {
  return (
    <div style={{
      border: `1px solid ${C.hairline}`, borderRadius: 8, background: "#fff",
      padding: "14px 16px", flex: "1 1 330px", minWidth: 0,
      opacity: m.live ? 1 : 0.72,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 6 }}>
        <div style={{
          width: 28, height: 28, borderRadius: 7, background: m.live ? C.brandTint : C.surfaceMute,
          display: "grid", placeItems: "center", flexShrink: 0,
        }}>
          <I as={METHOD_ICON[m.id]} size={15} color={m.live ? C.brand : C.faint} />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: C.ink }}>{m.name}</div>
          <div style={{ fontSize: 10.5, color: C.muted }}>{m.tagline}</div>
        </div>
        {m.live
          ? <Pill outline fg={C.success} bg={C.successBg}>{fmt(m.collected)}</Pill>
          : <Pill outline fg={C.faint} bg={C.surfaceMute}>Planned</Pill>}
      </div>
      <div style={{ fontSize: 11.5, color: C.text, lineHeight: 1.55 }}>
        <WaBody text={m.how} size={11.5} color={C.text} />
      </div>
      <div style={{
        fontSize: 11, color: C.muted, lineHeight: 1.55, marginTop: 8,
        borderTop: `1px solid ${C.hairline}`, paddingTop: 8,
      }}>{m.why}</div>
      <div style={{ display: "flex", gap: 14, marginTop: 8, fontSize: 10, color: C.faint }}>
        <span>Channel · {m.channel}</span>
        <span>Admin · {m.effort}</span>
      </div>
    </div>
  );
}

function CollectTab() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Card
        title="What Meta requires"
        subtitle="The rule is absolute: no opt-in, no message. What it does not do is say where the opt-in must be collected."
      >
        <div style={{ fontSize: 11.5, color: C.text, lineHeight: 1.7 }}>
          An opt-in may be taken on any channel — a form, a till slip, a phone call — but
          the business must be able to show six things about it. This console records all
          six against every employee, which is also what POPIA s.69 asks for.
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
          {[
            "The employee's own action",
            "Named WhatsApp specifically",
            "Named the province by the name on the message",
            "Said what they would receive",
            "When, and on which channel",
            "Opting out as easy as opting in",
          ].map((t) => (
            <span key={t} style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              border: `1px solid ${C.hairline}`, borderRadius: 100,
              padding: "5px 12px", fontSize: 11, color: C.text, background: C.surfaceAlt,
            }}>
              <I as={CheckmarkCircle20Filled} size={12} color={C.success} /> {t}
            </span>
          ))}
        </div>
        <div style={{
          marginTop: 12, background: C.surfaceAlt, border: `1px solid ${C.hairline}`,
          borderRadius: 6, padding: "11px 13px",
        }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 5 }}>
            Consent wording · {CONSENT_POLICY.version} · effective {CONSENT_POLICY.effective}
          </div>
          <div style={{ fontSize: 11.5, color: C.ink, lineHeight: 1.6, fontStyle: "italic" }}>
            “{CONSENT_POLICY.wording}”
          </div>
          <div style={{ fontSize: 10.5, color: C.faint, marginTop: 7 }}>
            {CONSENT_POLICY.lawfulBasis} · {CONSENT_POLICY.retention}
          </div>
        </div>
      </Card>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        {OPTIN_METHODS.map((m) => <MethodCard key={m.id} m={m} />)}
      </div>

      <Card title="Opting out" subtitle={`Honoured ${OPTOUT.honoured.toLowerCase()}`}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          {OPTOUT.keywords.map((k) => (
            <span key={k} style={{
              fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace",
              fontSize: 11, fontWeight: 700, color: C.danger,
              border: `1px solid ${C.danger}44`, borderRadius: 5, padding: "3px 10px",
            }}>{k}</span>
          ))}
        </div>
        <div style={{ fontSize: 11.5, color: C.text, lineHeight: 1.6 }}>{OPTOUT.how}</div>
        <div style={{ fontSize: 11.5, color: C.muted, lineHeight: 1.6, marginTop: 8 }}>{OPTOUT.resubscribe}</div>
      </Card>

      <Card title="Consent is per purpose" subtitle="Opting out of the newsletter does not stop a payslip arriving — which is what employees actually want." pad={0}>
        {CONSENT_PURPOSES.map((p) => (
          <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 16px", borderTop: `1px solid ${C.hairline}`, flexWrap: "wrap" }}>
            <div style={{ minWidth: 0, flex: "1 1 220px" }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: C.ink }}>{p.name}</div>
              <div style={{ fontSize: 10.5, color: C.muted, marginTop: 2 }}>{p.note}</div>
            </div>
            <Pill outline fg={C.muted} bg={C.surfaceMute}>{p.category}</Pill>
            <Pill outline fg={p.separable ? C.brand : C.faint} bg={p.separable ? C.brandTint : C.surfaceMute}>
              {p.separable ? "Can opt out" : "Always sent"}
            </Pill>
          </div>
        ))}
      </Card>
    </div>
  );
}

// ─── Tab 2: the walkthrough ───────────────────────────────────────────────────
function WalkthroughTab() {
  const s = useComms();
  const narrow = useMaxWidth(BP.lg);
  // Thembeka is the employee on the register whose opt-in was invited but never
  // confirmed — so the walkthrough starts from a real gap rather than a blank.
  const subject = s.roster.find((e) => e.id === "e04") || s.roster[0];
  const [step, setStep] = useState(0);
  const done = step >= OPTIN_SCRIPT.length;

  const advance = () => {
    const next = Math.min(step + 1, OPTIN_SCRIPT.length);
    setStep(next);
    // The last beat is the one that writes the record.
    if (next === OPTIN_SCRIPT.length) s.recordConsent(subject.id, "opted_in", "keyword");
  };

  const reset = () => { setStep(0); s.resetConsent(); };

  return (
    <div style={{ display: "flex", gap: 20, alignItems: "flex-start", flexDirection: narrow ? "column" : "row" }}>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 16 }}>
        <Card
          title={`Collecting an opt-in from ${subject.name}`}
          subtitle={`${subject.role} · ${deptName(subject.dept)} · invited 02 Sept 2026, never confirmed`}
          right={
            <div style={{ display: "flex", gap: 8 }}>
              {step > 0 && (
                <Btn variant="secondary" size="sm" onClick={reset}>
                  <I as={ArrowCounterclockwise20Regular} size={13} /> Reset
                </Btn>
              )}
              {!done && (
                <Btn size="sm" onClick={advance}>
                  <I as={Play20Filled} size={13} /> {step === 0 ? "Start" : "Next step"}
                </Btn>
              )}
            </div>
          }
        >
          <div style={{ fontSize: 11.5, color: C.text, lineHeight: 1.65 }}>
            She has a number on the register and no recorded opt-in, so every broadcast
            so far has skipped her on WhatsApp and reached her on SMS instead. Four
            messages fix that — and the fourth one changes what the composer can do.
          </div>
        </Card>

        {OPTIN_SCRIPT.map((m, i) => {
          const reached = i < step;
          return (
            <div key={m.id} style={{
              display: "flex", gap: 12,
              opacity: reached ? 1 : 0.42, transition: "opacity 0.25s",
            }}>
              <div style={{
                width: 24, height: 24, borderRadius: "50%", flexShrink: 0,
                background: reached ? C.brand : C.surfaceMute,
                color: reached ? "#fff" : C.faint,
                display: "grid", placeItems: "center", fontSize: 11, fontWeight: 700,
              }}>{i + 1}</div>
              <div style={{ minWidth: 0, flex: 1, paddingBottom: 4 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: C.ink }}>{m.caption}</span>
                  <Pill outline fg={m.from === "employee" ? C.success : C.brand} bg={m.from === "employee" ? C.successBg : C.brandTint}>
                    {m.from === "employee" ? "Employee" : "Province"}
                  </Pill>
                  {m.template && <Mono>{m.template}</Mono>}
                </div>
                <div style={{ fontSize: 11.5, color: C.muted, lineHeight: 1.6, marginTop: 3 }}>{m.rule}</div>
              </div>
            </div>
          );
        })}

        {done && (
          <Card title="Consent record written" subtitle="The same record the broadcast composer reads when it builds an audience">
            <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
              <I as={CheckmarkCircle20Filled} size={17} color={C.success} />
              <div style={{ fontSize: 11.5, color: C.success, lineHeight: 1.6, fontWeight: 600 }}>
                {subject.name} is now opted in. Start a new broadcast on WhatsApp and she is
                in the audience rather than in the skipped list — and because she messaged us,
                she also has an open 24-hour window, so even a blank message would reach her.
              </div>
            </div>
            {[
              ["Status", "Opted in"],
              ["Source", SOURCE_LABEL.keyword],
              ["Captured", s.consent[subject.id]?.consentAt || "—"],
              ["Wording version", CONSENT_POLICY.version],
              ["Captured by", "Employee, on their own handset"],
              ["Service window", "24 hours from their message"],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", gap: 14, padding: "7px 0", borderTop: `1px solid ${C.hairline}` }}>
                <span style={{ width: 132, flexShrink: 0, fontSize: 11.5, color: C.muted }}>{k}</span>
                <span style={{ fontSize: 11.5, color: C.ink }}>{v}</span>
              </div>
            ))}
          </Card>
        )}
      </div>

      <div style={{ width: narrow ? "100%" : 300, flexShrink: 0, position: narrow ? "static" : "sticky", top: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8, color: C.muted }}>
          <I as={Chat20Filled} size={15} />
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.6px" }}>
            On her handset
          </span>
        </div>
        <OptInConversation step={step} person={subject} />
      </div>
    </div>
  );
}

// ─── Tab 3: the register ──────────────────────────────────────────────────────
function RegisterTab() {
  const s = useComms();
  const narrow = useMaxWidth(BP.md);
  const [filter, setFilter] = useState("all");

  const rows = s.roster.filter((e) => filter === "all" || e.waConsent === filter);
  const counts = s.roster.reduce((m, e) => ({ ...m, [e.waConsent]: (m[e.waConsent] || 0) + 1 }), {});

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Stat label="Opted in" value={fmt(ORG.onWhatsApp)} tone={C.success}
              share={`${pct(ORG.onWhatsApp, ORG.headcount)}%`}
              sub={`of ${fmt(ORG.headcount)} employees on the register`}
              icon={<I as={CheckmarkCircle20Filled} size={13} color={C.success} />} />
        <Stat label="Opt-in pending" value="104" tone={C.warning}
              sub="Invited, never confirmed — reached on SMS instead"
              icon={<I as={Clock20Regular} size={13} color={C.warning} />} />
        <Stat label="Opted out" value="44" tone={C.danger}
              sub="STOP received — excluded from every send automatically"
              icon={<I as={Prohibited20Filled} size={13} color={C.danger} />} />
        <Stat label="Collected this year" value={fmt(totalCollected)}
              sub="Across all six collection routes" />
      </div>

      <Card
        title="Consent register"
        subtitle={`The visible slice of the register · ${rows.length} of ${s.roster.length} shown`}
        pad={0}
        right={
          <div style={{ display: "flex", gap: 4 }}>
            {[["all", "All"], ["opted_in", `In (${counts.opted_in || 0})`], ["pending", `Pending (${counts.pending || 0})`], ["opted_out", `Out (${counts.opted_out || 0})`]].map(([id, label]) => (
              <button key={id} onClick={() => setFilter(id)} style={{
                border: `1px solid ${filter === id ? C.brand : C.hairline}`,
                background: filter === id ? C.brandTint : "#fff",
                color: filter === id ? C.brand : C.muted,
                borderRadius: 5, padding: "4px 10px", fontSize: 10.5, fontWeight: 700,
                cursor: "pointer", fontFamily: "inherit",
              }}>{label}</button>
            ))}
          </div>
        }
      >
        {rows.map((e) => {
          const tone = CONSENT_TONE[e.waConsent];
          return (
            <div key={e.id} style={{
              display: "flex", alignItems: "center", gap: 12, padding: "9px 16px",
              borderTop: `1px solid ${C.hairline}`, flexWrap: narrow ? "wrap" : "nowrap",
            }}>
              <AvatarChip initials={e.initials} color={e.color} size={26} />
              <div style={{ minWidth: 0, flex: "1 1 180px" }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</div>
                <div style={{ fontSize: 10.5, color: C.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {e.role} · {deptName(e.dept)}
                </div>
              </div>
              <div style={{ width: narrow ? "auto" : 118, flexShrink: 0, fontSize: 11, color: C.faint }}>
                {e.mobile || "no number"}
              </div>
              <div style={{ minWidth: 0, flex: "1 1 200px", fontSize: 10.5, color: C.muted }}>
                {e.consentAt}
              </div>
              <Pill outline fg={tone.fg} bg={tone.bg} style={{ flexShrink: 0 }}>
                <I as={tone.icon} size={11} color={tone.fg} /> {CONSENT_LABEL[e.waConsent]}
              </Pill>
              {e.sessionHours > 0 && (
                <Pill outline fg={C.brand} bg={C.brandTint} style={{ flexShrink: 0 }}>
                  <I as={Clock20Regular} size={10} color={C.brand} /> {e.sessionHours}h window
                </Pill>
              )}
            </div>
          );
        })}
      </Card>

      <div style={{
        background: C.warningBg, borderRadius: 6, padding: "11px 14px",
        fontSize: 11.5, color: C.warning, lineHeight: 1.6, display: "flex", gap: 10,
      }}>
        <I as={Warning20Filled} size={16} color={C.warning} />
        <span>
          An employee with a pending or withdrawn opt-in is never messaged on WhatsApp — the
          composer skips them by name and says why, and the SMS fallback picks them up. Consent
          is not inferred from the employment contract: a contract covers SMS and email, and
          Meta does not accept it for WhatsApp.
        </span>
      </div>
    </div>
  );
}

// ─── View ─────────────────────────────────────────────────────────────────────
export function OptInView() {
  const [tab, setTab] = useState("collect");
  return (
    <>
      <ViewHeader
        title="Opt-in and consent"
        subtitle={`${CONSENT_POLICY.version} · effective ${CONSENT_POLICY.effective}`}
        action={
          <Pill outline fg={C.success} bg={C.successBg}>
            <I as={ShieldCheckmark20Regular} size={12} color={C.success} /> {fmt(totalCollected)} opt-ins on record
          </Pill>
        }
      />
      <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
          <Tabs
            active={tab}
            onChange={setTab}
            items={[
              { id: "collect", label: "How it is collected" },
              { id: "walk", label: "Walk an opt-in" },
              { id: "register", label: "Consent register" },
            ]}
          />
          {tab === "collect" && <CollectTab />}
          {tab === "walk" && <WalkthroughTab />}
          {tab === "register" && <RegisterTab />}
        </div>
      </div>
    </>
  );
}
