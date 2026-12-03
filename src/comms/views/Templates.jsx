// Message templates — the Twilio Content Template Builder, and the WhatsApp
// sender the templates are sent through.
//
// The point this screen has to make in the room: on WhatsApp you cannot simply
// type a message and send it to 4,800 people. The content is a registered
// resource with its own identifier, it is approved by Meta in a category before
// it may be used, and it is sent through a number that was itself registered.
// Everything the broadcast composer offers comes from here.
import { useMemo, useState } from "react";
import {
  Add20Regular, CheckmarkCircle20Filled, Warning20Filled, Prohibited20Filled,
  Clock20Regular, Document20Regular, ChevronRight20Regular, Send20Filled,
  ShieldCheckmark20Regular, Phone20Filled, PauseCircle20Filled, Dismiss20Regular,
} from "@fluentui/react-icons";
import {
  ViewHeader, Btn, Pill, Tabs, FluentSelect, FormDrawer, Drawer,
  I, C, useMaxWidth, BP,
} from "../../components/index.js";
import { useComms } from "../state.js";
import {
  CONTENT_TYPES, CATEGORIES, TEMPLATE_STATUS, QUALITY,
  SENDER, SENDER_STEPS, contentTypeById, categoryById, reviewSubmission,
} from "../registry.js";
import { fmt } from "../helpers.js";
import { Card, Stat, Field, FormGrid, TextField } from "../ui.jsx";

const TONE = {
  success: { fg: C.success, bg: C.successBg },
  warning: { fg: C.warning, bg: C.warningBg },
  danger: { fg: C.danger, bg: C.dangerBg },
  muted: { fg: C.muted, bg: C.surfaceMute },
};

const STATUS_ICON = {
  approved: CheckmarkCircle20Filled,
  pending: Clock20Regular,
  rejected: Prohibited20Filled,
  paused: PauseCircle20Filled,
  disabled: Prohibited20Filled,
  draft: Document20Regular,
};

function StatusPill({ status }) {
  const st = TEMPLATE_STATUS[status] || TEMPLATE_STATUS.draft;
  const t = TONE[st.tone];
  return (
    <Pill outline fg={t.fg} bg={t.bg}>
      <I as={STATUS_ICON[status] || Document20Regular} size={11} color={t.fg} /> {st.label}
    </Pill>
  );
}

export function Mono({ children, size = 10.5, color = C.faint }) {
  return (
    <span style={{ fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace", fontSize: size, color }}>
      {children}
    </span>
  );
}

// Body text with {{1}} variables called out, which is how the Builder shows it.
export function TemplateBody({ body, small }) {
  const parts = String(body || "").split(/(\{\{\d+\}\})/g);
  return (
    <div style={{
      fontSize: small ? 11.5 : 12.5, lineHeight: 1.55, color: C.text,
      whiteSpace: "pre-wrap", wordBreak: "break-word",
    }}>
      {parts.map((p, i) => (/^\{\{\d+\}\}$/.test(p) ? (
        <span key={i} style={{
          background: C.brandTint, color: C.brandDark, borderRadius: 4,
          padding: "1px 5px", fontWeight: 700, fontSize: small ? 10.5 : 11.5,
          fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace",
        }}>{p}</span>
      ) : <span key={i}>{p}</span>))}
    </div>
  );
}

// ─── One row in the registry ──────────────────────────────────────────────────
function ContentRow({ c, onOpen, narrow }) {
  const type = contentTypeById(c.type);
  const q = QUALITY[c.quality] || QUALITY.none;
  return (
    <div onClick={() => onOpen(c.id)} style={{
      display: "flex", alignItems: "center", gap: 14, padding: "11px 16px",
      borderTop: `1px solid ${C.hairline}`, cursor: "pointer",
      flexWrap: narrow ? "wrap" : "nowrap",
    }}
    onMouseEnter={(e) => (e.currentTarget.style.background = C.surfaceAlt)}
    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
      <div style={{ minWidth: 0, flex: "1 1 240px" }}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {c.title}
        </div>
        <Mono>{c.friendlyName} · {c.language}</Mono>
      </div>
      <div style={{ width: narrow ? "auto" : 150, flexShrink: 0 }}>
        <div style={{ fontSize: 11.5, color: C.text }}>{type.name}</div>
        <div style={{ fontSize: 10, color: C.faint }}>{c.variables?.length || 0} variable{c.variables?.length === 1 ? "" : "s"}</div>
      </div>
      <div style={{ width: narrow ? "auto" : 110, flexShrink: 0 }}>
        <Pill outline fg={C.muted} bg={C.surfaceMute}>{categoryById(c.category).name}</Pill>
      </div>
      <div style={{ width: narrow ? "auto" : 118, flexShrink: 0 }}>
        <StatusPill status={c.status} />
      </div>
      <div style={{ width: narrow ? "auto" : 90, flexShrink: 0, textAlign: narrow ? "left" : "right" }}>
        <div style={{ fontSize: 11.5, fontWeight: 700, color: TONE[q.tone].fg }}>{q.label}</div>
        <div style={{ fontSize: 10, color: C.faint }}>{fmt(c.sent30d)} sent · 30d</div>
      </div>
      <I as={ChevronRight20Regular} size={15} color={C.faint} />
    </div>
  );
}

// ─── Detail drawer ────────────────────────────────────────────────────────────
function Row({ label, children }) {
  return (
    <div style={{ display: "flex", gap: 14, padding: "8px 0", borderTop: `1px solid ${C.hairline}` }}>
      <span style={{ width: 132, flexShrink: 0, fontSize: 11.5, color: C.muted }}>{label}</span>
      <span style={{ fontSize: 11.5, color: C.ink, minWidth: 0, flex: 1 }}>{children}</span>
    </div>
  );
}

function ContentDetail({ c, onClose }) {
  const s = useComms();
  const st = TEMPLATE_STATUS[c.status];
  const type = contentTypeById(c.type);
  const cat = categoryById(c.category);

  const timeline = [
    { label: "Created in the Builder", at: c.createdOn, done: true },
    { label: "Submitted to Meta for approval", at: c.submittedOn, done: Boolean(c.submittedOn) },
    {
      label: c.status === "rejected" ? "Rejected by Meta"
        : c.status === "pending" ? "Awaiting Meta's decision"
        : c.status === "paused" ? "Paused by Meta"
        : "Approved by Meta",
      at: c.status === "pending" ? "In review" : c.pausedOn || c.decidedOn,
      done: ["approved", "rejected", "paused", "disabled"].includes(c.status),
      tone: c.status === "rejected" || c.status === "disabled" ? "danger"
        : c.status === "paused" ? "warning" : "success",
    },
  ];

  return (
    <Drawer onClose={onClose} width={620}>
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.hairline}`, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.ink }}>{c.title}</div>
            <Mono size={11}>{c.sid}</Mono>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            <StatusPill status={c.status} />
            <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, display: "inline-flex" }}>
              <I as={Dismiss20Regular} size={18} />
            </button>
          </div>
        </div>
        <div style={{ fontSize: 11, color: C.muted, marginTop: 8, lineHeight: 1.5 }}>{st.blurb}</div>
      </div>

      <div style={{ overflow: "auto", flex: 1, padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
        {c.rejection && (
          <div style={{ background: C.dangerBg, borderRadius: 6, padding: "11px 13px", display: "flex", gap: 9 }}>
            <I as={Prohibited20Filled} size={15} color={C.danger} />
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.danger }}>{c.rejection.code}</div>
              <div style={{ fontSize: 11.5, color: C.danger, lineHeight: 1.5, marginTop: 2 }}>{c.rejection.text}</div>
            </div>
          </div>
        )}
        {c.status === "paused" && (
          <div style={{ background: C.warningBg, borderRadius: 6, padding: "11px 13px", display: "flex", gap: 9 }}>
            <I as={PauseCircle20Filled} size={15} color={C.warning} />
            <div style={{ fontSize: 11.5, color: C.warning, lineHeight: 1.5 }}>
              Paused {c.pausedOn}. {c.resumesOn}
            </div>
          </div>
        )}

        <Card title="Content" subtitle={`${type.name} · ${type.blurb}`}>
          <div style={{ background: C.surfaceAlt, border: `1px solid ${C.hairline}`, borderRadius: 6, padding: "12px 14px" }}>
            <TemplateBody body={c.body} />
          </div>
          {c.media && (
            <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, color: C.muted }}>
              <I as={Document20Regular} size={14} color={C.danger} /> Media header · {c.media}
            </div>
          )}
          {c.buttons?.length > 0 && (
            <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
              {c.buttons.map((b) => (
                <span key={b.text} style={{
                  border: `1px solid ${C.hairline}`, borderRadius: 6, padding: "6px 12px",
                  fontSize: 11.5, color: "#00A5F4", fontWeight: 600, background: "#fff",
                }}>{b.text}{b.url ? ` · ${b.url}` : ""}</span>
              ))}
            </div>
          )}
        </Card>

        <Card title="Variables" subtitle="Meta reviews the template against these sample values" pad={0}>
          {(c.variables || []).map((v) => (
            <div key={v.n} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 16px", borderTop: `1px solid ${C.hairline}` }}>
              <Mono size={11} color={C.brandDark}>{`{{${v.n}}}`}</Mono>
              <span style={{ fontSize: 11.5, color: C.ink, flex: 1 }}>{v.label}</span>
              <span style={{ fontSize: 11, color: C.muted }}>{v.sample}</span>
              <Mono>{v.field}</Mono>
            </div>
          ))}
          {!(c.variables || []).length && (
            <div style={{ padding: "12px 16px", fontSize: 11.5, color: C.faint }}>No variables.</div>
          )}
        </Card>

        <Card title="Registration" subtitle="What Twilio holds, and what Meta decided">
          <Row label="Content SID"><Mono size={11.5} color={C.ink}>{c.sid}</Mono></Row>
          <Row label="Friendly name"><Mono size={11.5} color={C.ink}>{c.friendlyName}</Mono></Row>
          <Row label="Language">{c.language}</Row>
          <Row label="Content type"><Mono size={11.5} color={C.ink}>{c.type}</Mono></Row>
          <Row label="Category">{cat.name} — {cat.blurb}</Row>
          <Row label="Quality rating">{(QUALITY[c.quality] || QUALITY.none).label}</Row>
          <Row label="Sent · 30 days">{fmt(c.sent30d)}</Row>
          <Row label="Sender">{SENDER.displayName} · {SENDER.number}</Row>
        </Card>

        <Card title="Approval timeline">
          {timeline.map((t, i) => (
            <div key={t.label} style={{ display: "flex", gap: 11, padding: "9px 0", borderTop: i === 0 ? "none" : `1px solid ${C.hairline}` }}>
              <I
                as={t.done ? (t.tone === "danger" ? Prohibited20Filled : t.tone === "warning" ? PauseCircle20Filled : CheckmarkCircle20Filled) : Clock20Regular}
                size={15}
                color={t.done ? TONE[t.tone || "success"].fg : C.faint}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: t.done ? C.ink : C.faint }}>{t.label}</div>
                <div style={{ fontSize: 10.5, color: C.faint }}>{t.at || "Not yet"}</div>
              </div>
            </div>
          ))}
        </Card>

        {c.note && (
          <div style={{ fontSize: 11.5, color: C.muted, lineHeight: 1.6, background: C.brandTintSoft, borderRadius: 6, padding: "11px 13px" }}>
            {c.note}
          </div>
        )}
      </div>

      <div style={{ padding: "12px 20px", borderTop: `1px solid ${C.hairline}`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexShrink: 0 }}>
        <span style={{ fontSize: 10.5, color: C.faint }}>
          {c.status === "approved" ? "Sendable on WhatsApp to any opted-in employee." : "Not sendable on WhatsApp."}
        </span>
        {["draft", "rejected"].includes(c.status) && (
          <Btn onClick={() => s.submitContent(c.id)}>
            <I as={Send20Filled} size={14} /> {c.status === "rejected" ? "Resubmit to Meta" : "Submit for WhatsApp approval"}
          </Btn>
        )}
        {c.status === "pending" && <Btn disabled loading>Awaiting Meta</Btn>}
      </div>
    </Drawer>
  );
}

// ─── Create drawer — the Content Template Builder, three steps ────────────────
const BLANK = {
  title: "",
  friendlyName: "",
  language: "en_ZA",
  type: "twilio/text",
  category: "UTILITY",
  body: "",
  variables: [],
  buttons: [],
  note: "Created in this session.",
};

function CreateDrawer({ onClose }) {
  const s = useComms();
  const [step, setStep] = useState(1);
  const [d, setD] = useState(BLANK);
  const set = (k) => (v) => setD((x) => ({ ...x, [k]: v }));

  // Variables are discovered from the body, exactly as the Builder does it.
  const found = useMemo(() => {
    const ns = [...String(d.body).matchAll(/\{\{(\d+)\}\}/g)].map((m) => Number(m[1]));
    return [...new Set(ns)].sort((a, b) => a - b);
  }, [d.body]);

  const samples = d.variables.reduce((m, v) => ({ ...m, [v.n]: v }), {});
  const setSample = (n, sample) =>
    setD((x) => {
      const rest = x.variables.filter((v) => v.n !== n);
      return { ...x, variables: [...rest, { n, label: `Variable ${n}`, sample, field: "—" }].sort((a, b) => a.n - b.n) };
    });

  const verdict = reviewSubmission(d);
  const nameOk = /^[a-z0-9_]{3,}$/.test(d.friendlyName);
  const canSubmit = d.title.trim() && nameOk && d.body.trim();

  const submit = () => {
    const variables = found.map((n) => samples[n] || { n, label: `Variable ${n}`, sample: "", field: "—" });
    const id = s.createContent({ ...d, variables });
    s.submitContent(id);
    onClose();
  };

  return (
    <FormDrawer
      title="New message template"
      onClose={onClose}
      width={580}
      footer={
        <>
          <span style={{ marginRight: "auto", fontSize: 10.5, color: C.faint }}>Step {step} of 3</span>
          {step > 1 && <Btn variant="secondary" onClick={() => setStep(step - 1)}>Back</Btn>}
          {step < 3
            ? <Btn onClick={() => setStep(step + 1)} disabled={step === 1 ? !(d.title.trim() && nameOk) : !d.body.trim()}>Continue</Btn>
            : <Btn onClick={submit} disabled={!canSubmit}><I as={Send20Filled} size={14} /> Submit to Meta</Btn>}
        </>
      }
    >
      <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
        {step === 1 && (
          <Card title="Content" subtitle="What Twilio stores. The friendly name is the handle your code and the payroll run will use.">
            <FormGrid columns={1}>
              <Field label="Template name" required hint="Shown in this console only.">
                <TextField value={d.title} onChange={set("title")} placeholder="Leave Approval" />
              </Field>
              <Field
                label="Friendly name"
                required
                hint={d.friendlyName && !nameOk
                  ? "Lowercase letters, numbers and underscores only — Meta rejects anything else."
                  : "Lowercase, underscores, no spaces. This is the identifier Meta registers."}
              >
                <TextField value={d.friendlyName} onChange={(v) => set("friendlyName")(v.toLowerCase().replace(/[^a-z0-9_]/g, "_"))} placeholder="nwpg_leave_approved" />
              </Field>
              <Field label="Language" hint="A template is approved per language. Each additional language is its own submission.">
                <FluentSelect value={d.language} onChange={(e) => set("language")(e.target.value)} options={[
                  { value: "en_ZA", label: "English (South Africa)" },
                  { value: "af", label: "Afrikaans" },
                  { value: "tn", label: "Setswana" },
                  { value: "zu", label: "isiZulu" },
                ]} />
              </Field>
              <Field label="Content type" hint={contentTypeById(d.type).blurb}>
                <FluentSelect value={d.type} onChange={(e) => set("type")(e.target.value)}
                              options={CONTENT_TYPES.map((t) => ({ value: t.id, label: t.name }))} />
              </Field>
            </FormGrid>
          </Card>
        )}

        {step === 2 && (
          <>
            <Card
              title="Body"
              subtitle="Use {{1}}, {{2}} for anything that changes per recipient. A template may not start or end with a variable."
              right={<span style={{ fontSize: 11, color: C.faint }}>{d.body.length} / 1024</span>}
            >
              <textarea
                value={d.body}
                onChange={(e) => set("body")(e.target.value)}
                rows={9}
                placeholder={"Dumelang {{1}}\n\nYour leave request for *{{2}} to {{3}}* has been approved."}
                style={{
                  width: "100%", border: `1px solid ${C.hairlineSoft}`, borderRadius: 6,
                  padding: "12px 14px", fontSize: 13, lineHeight: 1.55, color: C.text,
                  background: C.surfaceAlt, resize: "vertical", fontFamily: "inherit", boxSizing: "border-box",
                }}
              />
            </Card>
            <Card title="Sample values" subtitle={found.length ? "Meta reviews the template filled in with these." : "No variables in the body yet."} pad={found.length ? 16 : 12}>
              {found.map((n) => (
                <div key={n} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                  <Mono size={11.5} color={C.brandDark}>{`{{${n}}}`}</Mono>
                  <div style={{ flex: 1 }}>
                    <TextField value={samples[n]?.sample || ""} onChange={(v) => setSample(n, v)} placeholder="Sample value" />
                  </div>
                </div>
              ))}
              {!found.length && <span style={{ fontSize: 11.5, color: C.faint }}>Add {"{{1}}"} to the body and a sample field will appear here.</span>}
            </Card>
          </>
        )}

        {step === 3 && (
          <>
            <Card title="WhatsApp category" subtitle="Meta's decision rests on this more than on anything else in the submission.">
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {CATEGORIES.map((cat) => {
                  const on = d.category === cat.id;
                  return (
                    <button key={cat.id} onClick={() => set("category")(cat.id)} style={{
                      textAlign: "left", fontFamily: "inherit", cursor: "pointer",
                      border: `1.5px solid ${on ? C.brand : C.hairline}`,
                      background: on ? C.brandTintSoft : "#fff",
                      borderRadius: 8, padding: "11px 13px",
                    }}>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: on ? C.brand : C.ink }}>{cat.name}</div>
                      <div style={{ fontSize: 11, color: C.muted, lineHeight: 1.5, marginTop: 3 }}>{cat.blurb}</div>
                      <div style={{ fontSize: 10.5, color: C.faint, marginTop: 4 }}>e.g. {cat.examples}</div>
                    </button>
                  );
                })}
              </div>
            </Card>
            <Card title="Pre-submission check" subtitle="Run against the same rules Meta rejects on.">
              <div style={{ display: "flex", gap: 10 }}>
                <I as={verdict ? Warning20Filled : CheckmarkCircle20Filled} size={16} color={verdict ? C.warning : C.success} />
                <div style={{ fontSize: 11.5, color: verdict ? C.warning : C.success, lineHeight: 1.55 }}>
                  {verdict
                    ? <><strong>{verdict.id}</strong> — {verdict.text} Submitting anyway will come back rejected, which is worth seeing once.</>
                    : "Nothing here matches a common rejection reason. Meta usually returns a decision within minutes."}
                </div>
              </div>
            </Card>
          </>
        )}
      </div>
    </FormDrawer>
  );
}

// ─── Sender registration tab ──────────────────────────────────────────────────
function SenderTab() {
  const q = QUALITY[SENDER.quality];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Stat label="Sender" value={SENDER.number} sub={`${SENDER.displayName} · online since ${SENDER.registeredOn}`} icon={<I as={Phone20Filled} size={13} color={C.success} />} basis={260} />
        <Stat label="Quality rating" value={q.label} tone={TONE[q.tone].fg} sub="Set by Meta from recipient feedback over 7 days" icon={<I as={ShieldCheckmark20Regular} size={13} color={TONE[q.tone].fg} />} />
        <Stat label="Messaging limit" value={fmt(SENDER.tier)} sub="Business-initiated conversations per 24 hours" />
        <Stat label="Business verification" value="Verified" tone={C.success} sub={SENDER.business.name} />
      </div>

      <Card title="Registering the sender" subtitle="Done once per number, by an administrator — not by a communications officer. Shown here because “how do we get a number on WhatsApp Business” is always the first question.">
        {SENDER_STEPS.map((st, i) => (
          <div key={st.id} style={{ display: "flex", gap: 12, padding: "12px 0", borderTop: i === 0 ? "none" : `1px solid ${C.hairline}` }}>
            <div style={{
              width: 22, height: 22, borderRadius: "50%", background: C.successBg, color: C.success,
              display: "grid", placeItems: "center", fontSize: 11, fontWeight: 700, flexShrink: 0,
            }}>{i + 1}</div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: C.ink }}>{st.name}</span>
                <Pill outline fg={C.success} bg={C.successBg}>
                  <I as={CheckmarkCircle20Filled} size={10} color={C.success} /> Done
                </Pill>
                <span style={{ fontSize: 10, color: C.faint }}>{st.owner}</span>
              </div>
              <div style={{ fontSize: 11.5, color: C.muted, lineHeight: 1.55, marginTop: 3 }}>{st.detail}</div>
              <div style={{ fontSize: 11, color: C.text, marginTop: 4, fontWeight: 600 }}>{st.done}</div>
            </div>
          </div>
        ))}
      </Card>

      <Card title="Account identifiers" subtitle="What an administrator would be asked for in a support ticket">
        <Row label="WhatsApp sender"><Mono size={11.5} color={C.ink}>{SENDER.sid}</Mono></Row>
        <Row label="Messaging Service"><Mono size={11.5} color={C.ink}>{SENDER.messagingService.sid}</Mono> · {SENDER.messagingService.name}</Row>
        <Row label="WABA ID"><Mono size={11.5} color={C.ink}>{SENDER.waba.id}</Mono> · {SENDER.waba.name}</Row>
        <Row label="Business Manager"><Mono size={11.5} color={C.ink}>{SENDER.business.id}</Mono> · {SENDER.business.name}</Row>
        <Row label="Display name">{SENDER.displayName}</Row>
        <Row label="Profile">{SENDER.profile.category} · {SENDER.profile.email} · {SENDER.profile.website}</Row>
        <Row label="Two-step PIN">Set — required again to move this number to another account</Row>
      </Card>
    </div>
  );
}

// ─── View ─────────────────────────────────────────────────────────────────────
export function TemplatesView() {
  const s = useComms();
  const narrow = useMaxWidth(BP.md);
  const [tab, setTab] = useState("content");
  const [filter, setFilter] = useState("all");
  const [openId, setOpenId] = useState(null);
  const [creating, setCreating] = useState(false);

  const list = useMemo(
    () => (filter === "all" ? s.content : s.content.filter((c) => c.status === filter)),
    [s.content, filter],
  );
  const open = s.content.find((c) => c.id === openId) || null;
  const approved = s.content.filter((c) => c.status === "approved").length;
  const pending = s.content.filter((c) => c.status === "pending").length;
  const blocked = s.content.filter((c) => ["rejected", "paused", "disabled", "draft"].includes(c.status)).length;

  return (
    <>
      <ViewHeader
        title="Message templates"
        subtitle={`Twilio Content Template Builder · ${SENDER.messagingService.name}`}
        action={<Btn size="lg" onClick={() => setCreating(true)}><I as={Add20Regular} size={15} /> New template</Btn>}
      />
      <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

          <Tabs
            active={tab}
            onChange={setTab}
            items={[
              { id: "content", label: "Content templates", count: s.content.length },
              { id: "sender", label: "Sender registration" },
            ]}
          />

          {tab === "sender" ? <SenderTab /> : (
            <>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <Stat label="Approved" value={approved} tone={C.success} sub="Sendable on WhatsApp to any opted-in employee" icon={<I as={CheckmarkCircle20Filled} size={13} color={C.success} />} />
                <Stat label="In review" value={pending} tone={pending ? C.warning : C.ink} sub="Submitted to Meta, awaiting a decision" icon={<I as={Clock20Regular} size={13} color={C.warning} />} />
                <Stat label="Not sendable" value={blocked} tone={blocked ? C.danger : C.ink} sub="Draft, rejected or paused — SMS and email are unaffected" icon={<I as={Warning20Filled} size={13} color={C.danger} />} />
                <Stat label="Sender quality" value={QUALITY[SENDER.quality].label} tone={C.success} sub={`${SENDER.number} · ${fmt(SENDER.tier)} per 24h`} />
              </div>

              <div style={{
                background: C.brandTintSoft, borderRadius: 6, padding: "11px 14px",
                fontSize: 11.5, color: C.text, lineHeight: 1.6, display: "flex", gap: 10,
              }}>
                <I as={ShieldCheckmark20Regular} size={16} color={C.brand} />
                <span>
                  A business-initiated WhatsApp message must use a template Meta has approved, in a category Meta agrees with.
                  Authoring is instant; approval is not, and it is Meta's call rather than the province's or Twilio's. Everything the
                  broadcast composer offers on WhatsApp is an <strong>Approved</strong> row in this list — and the one exception,
                  free text inside an open 24-hour window, is spelled out on the composer itself.
                </span>
              </div>

              <Card
                title="Content templates"
                subtitle={`${s.content.length} registered against ${SENDER.messagingService.name}`}
                pad={0}
                right={
                  <div style={{ width: 170 }}>
                    <FluentSelect
                      size="sm"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                      options={[
                        { value: "all", label: "All statuses" },
                        ...Object.entries(TEMPLATE_STATUS).map(([k, v]) => ({ value: k, label: v.label })),
                      ]}
                    />
                  </div>
                }
              >
                {list.map((c) => <ContentRow key={c.id} c={c} onOpen={setOpenId} narrow={narrow} />)}
                {!list.length && (
                  <div style={{ padding: "22px 16px", textAlign: "center", fontSize: 12, color: C.faint, borderTop: `1px solid ${C.hairline}` }}>
                    Nothing with that status.
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      </div>

      {open && <ContentDetail c={open} onClose={() => setOpenId(null)} />}
      {creating && <CreateDrawer onClose={() => setCreating(false)} />}
    </>
  );
}

