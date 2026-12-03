// Channel previews — how the same broadcast lands on each channel.
// Each preview shows the recipient's view; the receipt strip underneath is the
// operator's console readout of the delivery webhooks.
import {
  CheckmarkCircle20Filled, Mail20Filled, Alert20Filled, Chat20Filled,
  ChevronLeft20Filled, Video20Filled, Call20Filled, Add20Regular,
  Camera20Regular, Mic20Filled, Sticker20Regular, LockClosed12Filled,
} from "@fluentui/react-icons";
import {
  I, C, SHADOW,
  // The handset chassis, receipt ticks, markup renderer and attachment card
  // are shared with the OPFA prototype — see components/whatsapp.jsx. The
  // WhatsApp chat colours are local to this file: Employee Connect renders
  // WhatsApp on iOS, OPFA renders the older Android chrome.
  PhoneFrame, Ticks, WaBody, AttachmentCard,
} from "../components/index.js";
import { renderBody, deliveryStyle, nowTime, smsSegments } from "./helpers.js";
import { channelById } from "./data.js";

// Delivery.jsx imports Ticks from here; keep that path working.
export { Ticks };

// ─── Operator-side receipt strip (shared by every channel) ────────────────────
function Receipt({ person, status, channel }) {
  if (!status) return null;
  const st = deliveryStyle(status);
  const ch = channel ? channelById(channel) : null;
  const to = ch?.id === "email" ? person?.email : ch?.id === "app" ? "App notification" : person?.mobile;
  return (
    <div style={{
      marginTop: 10, background: "#fff", border: `1px solid ${C.hairline}`,
      borderRadius: 6, padding: "8px 12px", display: "flex",
      alignItems: "center", justifyContent: "space-between", gap: 8,
    }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {person?.name || "Recipient"}
        </div>
        <div style={{ fontSize: 10, color: C.faint }}>
          {ch ? `${ch.name} · ` : ""}{to}
        </div>
      </div>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
        <Ticks state={status} />
        <span style={{ fontSize: 11, fontWeight: 700, color: st.fg }}>{st.label}</span>
      </div>
    </div>
  );
}

// ─── WhatsApp ─────────────────────────────────────────────────────────────────
// Rendered to match WhatsApp on iOS as Meta ships it, because the handset is
// what an evaluation panel stares at: light navigation bar, the doodled
// wallpaper, the end-to-end-encryption system notice, a tailed inbound bubble
// and the real composer. A broadcast arrives as an *inbound* message, so the
// bubble is white and left-aligned — never the outgoing green one.
const IOS = {
  nav: "#F6F6F6",        // navigation bar / status bar
  navLine: "#D4D4D8",    // hairline under the nav bar
  tint: "#00A884",       // WhatsApp's control tint
  title: "#000000",
  sub: "#8E8E93",
  paper: "#EFEAE2",      // conversation wallpaper
  bubble: "#FFFFFF",     // inbound bubble
  meta: "#667781",       // timestamps and secondary text
  ink: "#111B21",
  chip: "rgba(255,255,255,0.88)",
  chipInk: "#54656F",
  system: "#FFF5C4",     // encryption notice
  systemInk: "#5B5B3F",
  composer: "#F6F6F6",
  field: "#FFFFFF",
  fieldLine: "#D9D9DE",
  placeholder: "#A3A3A8",
};

// WhatsApp's wallpaper is a faint doodle, not a dot grid. Drawn here as a
// repeating tile so the chat never reads as a wireframe.
const DOODLE =
  "url(\"data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'>` +
    `<g fill='none' stroke='#0b141a' stroke-opacity='0.055' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'>` +
    // row 1
    `<g transform='translate(8,10) rotate(-14)'><path d='M0 0h15l-7.5 6z'/><path d='M0 0v9h15V0'/></g>` +
    `<g transform='translate(44,6) rotate(22)'><path d='M6 11c-3-3-6-5-6-8a3.4 3.4 0 0 1 6-1.8A3.4 3.4 0 0 1 12 3c0 3-3 5-6 8z'/></g>` +
    `<g transform='translate(76,12) rotate(-8)'><circle cx='6' cy='6' r='5.5'/><path d='M6 3v3.4l2.2 1.6'/></g>` +
    `<g transform='translate(108,4) rotate(16)'><rect x='0' y='2' width='13' height='9' rx='2.5'/><circle cx='6.5' cy='6.5' r='2.6'/><path d='M4 2l1.4-2h2.2L9 2'/></g>` +
    `<g transform='translate(138,14) rotate(-20)'><path d='M0 6h12M6 0v12'/></g>` +
    // row 2
    `<g transform='translate(14,44) rotate(10)'><path d='M5.5 0a5.5 5.5 0 0 1 5.5 5.5c0 3.2-3.6 3.8-4.6 6.3'/><circle cx='6.4' cy='15' r='0.8'/></g>` +
    `<g transform='translate(42,48) rotate(-24)'><path d='M0 3.5A3.5 3.5 0 0 1 3.5 0h9A3.5 3.5 0 0 1 16 3.5v4A3.5 3.5 0 0 1 12.5 11H6l-4 3.5V11H3.5A3.5 3.5 0 0 1 0 7.5z'/></g>` +
    `<g transform='translate(78,42) rotate(18)'><path d='M7 0l7 12H0z'/></g>` +
    `<g transform='translate(106,50) rotate(-12)'><path d='M2 0v11a2.6 2.6 0 1 1-2.6-2.6'/><path d='M2 0l8 2v9a2.6 2.6 0 1 1-2.6-2.6'/></g>` +
    `<g transform='translate(134,44) rotate(28)'><circle cx='6' cy='6' r='6'/><path d='M3.4 6.6s1 1.6 2.6 1.6 2.6-1.6 2.6-1.6'/></g>` +
    // row 3
    `<g transform='translate(6,84) rotate(-18)'><rect x='0' y='0' width='11' height='15' rx='1.6'/><path d='M2.6 4h5.8M2.6 7.4h5.8M2.6 10.8h3.4'/></g>` +
    `<g transform='translate(36,90) rotate(14)'><path d='M0 8c3-6 9-6 12 0'/><path d='M6 8v5'/></g>` +
    `<g transform='translate(66,82) rotate(-6)'><path d='M6 0l1.9 3.9 4.3.6-3.1 3 .7 4.3L6 9.8 2.2 11.8l.7-4.3-3.1-3 4.3-.6z'/></g>` +
    `<g transform='translate(98,88) rotate(24)'><path d='M0 0l13 6.5L0 13l3-6.5z'/></g>` +
    `<g transform='translate(130,84) rotate(-26)'><rect x='0' y='0' width='14' height='10' rx='2'/><path d='M0 1.4l7 5 7-5'/></g>` +
    // row 4
    `<g transform='translate(18,122) rotate(20)'><path d='M6.5 15S0 9.6 0 5.2A3.6 3.6 0 0 1 6.5 3 3.6 3.6 0 0 1 13 5.2C13 9.6 6.5 15 6.5 15z'/></g>` +
    `<g transform='translate(50,128) rotate(-14)'><circle cx='5' cy='5' r='4.6'/><path d='M8.4 8.4L13 13'/></g>` +
    `<g transform='translate(82,120) rotate(8)'><path d='M0 11V3.5L5.5 0 11 3.5V11z'/><path d='M4 11V7h3v4'/></g>` +
    `<g transform='translate(112,126) rotate(-22)'><path d='M0 5h14M9 0l5 5-5 5'/></g>` +
    `<g transform='translate(140,118) rotate(12)'><path d='M0 0v12M0 0c4-2 8 2 12 0v6c-4 2-8-2-12 0'/></g>` +
    `</g></svg>`
  ) +
  "\")";

// The tail on the first inbound bubble. WhatsApp draws it; a square corner
// reads as a chat lookalike rather than the real thing.
function BubbleTail() {
  return (
    <svg viewBox="0 0 8 13" width="8" height="13" aria-hidden="true"
         style={{ position: "absolute", top: 0, left: -7, display: "block" }}>
      <path d="M8 0H1.4C.3 0 -.3 1.2.4 2L8 10V0z" fill={IOS.bubble} />
    </svg>
  );
}

export function WhatsAppPreview({
  person, body, attachment, time,
  status = null,            // null = composing; otherwise a delivery state
  channelName = "NW Provincial Government",
  width = 300,
}) {
  const clock = time || nowTime();
  const text = renderBody(body, person);
  const empty = !text.trim() && !attachment;

  return (
    <div style={{ width, maxWidth: "100%" }}>
      <PhoneFrame width="100%" headerBg={IOS.nav} statusTime={clock} statusTone="dark">
        {/* Navigation bar — back, avatar, name, call buttons */}
        <div style={{
          background: IOS.nav, borderBottom: `0.5px solid ${IOS.navLine}`,
          padding: "4px 10px 8px", display: "flex", alignItems: "center", gap: 6,
        }}>
          <span style={{ display: "inline-flex", alignItems: "center", color: IOS.tint, flexShrink: 0 }}>
            <I as={ChevronLeft20Filled} size={19} color={IOS.tint} />
            <span style={{ fontSize: 12, fontWeight: 500, marginLeft: -3 }}>12</span>
          </span>
          <div style={{
            width: 32, height: 32, borderRadius: "50%", background: "#101114",
            display: "grid", placeItems: "center", flexShrink: 0, overflow: "hidden", marginLeft: 2,
          }}>
            <img src="/xiquel-mark.png" alt="" style={{ width: 20 }} />
          </div>
          <div style={{ minWidth: 0, flex: 1, marginLeft: 2 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 3, minWidth: 0 }}>
              <span style={{
                color: IOS.title, fontSize: 13.5, fontWeight: 600, letterSpacing: "-0.2px",
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              }}>{channelName}</span>
              {/* Meta's verified-business badge */}
              <I as={CheckmarkCircle20Filled} size={11} color={IOS.tint} />
            </div>
            <div style={{ color: IOS.sub, fontSize: 10.5, marginTop: 0 }}>Business account</div>
          </div>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
            <I as={Video20Filled} size={18} color={IOS.tint} />
            <I as={Call20Filled} size={16} color={IOS.tint} />
          </span>
        </div>

        {/* Conversation */}
        <div style={{
          background: IOS.paper,
          backgroundImage: DOODLE,
          backgroundSize: "120px 120px",
          padding: "10px 8px 14px", minHeight: 360, maxHeight: 430, overflowY: "auto",
        }}>
          {/* End-to-end encryption notice — the first thing in every WhatsApp chat */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
            <div style={{
              background: IOS.system, color: IOS.systemInk, fontSize: 9.5, lineHeight: 1.45,
              padding: "6px 10px", borderRadius: 7, maxWidth: "88%", textAlign: "center",
            }}>
              <I as={LockClosed12Filled} size={9} color={IOS.systemInk} style={{ verticalAlign: "-1px", marginRight: 3 }} />
              Messages are end-to-end encrypted. No one outside of this chat, not even
              WhatsApp, can read or listen to them.
            </div>
          </div>

          <div style={{ textAlign: "center", marginBottom: 10 }}>
            <span style={{
              background: IOS.chip, color: IOS.chipInk, fontSize: 10, fontWeight: 500,
              padding: "4px 11px", borderRadius: 7, textTransform: "uppercase", letterSpacing: "0.3px",
            }}>Today</span>
          </div>

          {empty ? (
            <div style={{ textAlign: "center", color: IOS.chipInk, fontSize: 12, marginTop: 72, padding: "0 24px", lineHeight: 1.6 }}>
              Your message preview appears here as the recipient will see it.
            </div>
          ) : (
            <div style={{ display: "flex", paddingLeft: 7 }}>
              <div className="fade-up" style={{
                position: "relative", background: IOS.bubble, borderRadius: 7.5,
                padding: "6px 8px 5px", maxWidth: "78%",
                boxShadow: "0 1px 0.5px rgba(11,20,26,0.13)",
              }}>
                <BubbleTail />
                {attachment && <AttachmentCard attachment={attachment} />}
                <WaBody text={text} size={13} color={IOS.ink} />
                <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", marginTop: 1 }}>
                  <span style={{ fontSize: 10, color: IOS.meta, letterSpacing: "0.1px" }}>{clock}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Composer — iOS layout: plus, field with sticker, camera, mic */}
        <div style={{
          background: IOS.composer, borderTop: `0.5px solid ${IOS.navLine}`,
          padding: "7px 9px", display: "flex", alignItems: "center", gap: 9,
        }}>
          <I as={Add20Regular} size={21} color={IOS.tint} />
          <div style={{
            flex: 1, background: IOS.field, border: `0.5px solid ${IOS.fieldLine}`,
            borderRadius: 16, padding: "5px 9px 5px 11px", display: "flex",
            alignItems: "center", gap: 6, minWidth: 0,
          }}>
            <span style={{ flex: 1, fontSize: 12, color: IOS.placeholder }}>Message</span>
            <I as={Sticker20Regular} size={15} color={IOS.sub} />
          </div>
          <I as={Camera20Regular} size={18} color={IOS.tint} />
          <I as={Mic20Filled} size={18} color={IOS.tint} />
        </div>
      </PhoneFrame>
      <Receipt person={person} status={status} channel="whatsapp" />
    </div>
  );
}

// ─── SMS ──────────────────────────────────────────────────────────────────────
// No formatting, no attachment — the text stands alone and the segment count
// is what the province gets billed for.
export function SmsPreview({ person, text, time, status = null, width = 300 }) {
  const clock = time || nowTime();
  const body = renderBody(text, person);
  const segments = smsSegments(body);

  return (
    <div style={{ width, maxWidth: "100%" }}>
      <PhoneFrame width="100%" headerBg="#1c1c1e" statusTime={clock}>
        <div style={{ background: "#f6f6f6", borderBottom: "1px solid #d8d8dc", padding: "10px 12px", textAlign: "center" }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#111" }}>NWPG</div>
          <div style={{ fontSize: 10, color: "#8a8a8e" }}>Text message · SMS</div>
        </div>
        <div style={{ background: "#fff", padding: "14px 12px", minHeight: 360, maxHeight: 430, overflowY: "auto" }}>
          <div style={{ textAlign: "center", fontSize: 10, color: "#8a8a8e", marginBottom: 12 }}>
            Today {clock}
          </div>
          {body.trim() ? (
            <div className="fade-up" style={{
              background: "#e9e9eb", color: "#111", borderRadius: 18,
              padding: "9px 13px", fontSize: 13, lineHeight: 1.45,
              maxWidth: "88%", whiteSpace: "pre-wrap", wordBreak: "break-word",
            }}>{body}</div>
          ) : (
            <div style={{ textAlign: "center", color: "#8a8a8e", fontSize: 12, marginTop: 90, padding: "0 24px", lineHeight: 1.6 }}>
              The SMS version of this message appears here.
            </div>
          )}
        </div>
        <div style={{ background: "#f6f6f6", padding: "8px 10px", display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ flex: 1, background: "#fff", border: "1px solid #d8d8dc", borderRadius: 18, padding: "6px 12px", fontSize: 11, color: "#9aa4ab" }}>
            Text message
          </div>
        </div>
      </PhoneFrame>
      <div style={{
        marginTop: 10, display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "#fff", border: `1px solid ${C.hairline}`, borderRadius: 6, padding: "8px 12px",
      }}>
        <span style={{ fontSize: 11, color: C.muted }}>
          {body.length} characters
        </span>
        <span style={{ fontSize: 11, fontWeight: 700, color: segments > 1 ? C.warning : C.success }}>
          {segments} SMS segment{segments === 1 ? "" : "s"} per recipient
        </span>
      </div>
      <Receipt person={person} status={status} channel="sms" />
    </div>
  );
}

// ─── Email ────────────────────────────────────────────────────────────────────
export function EmailPreview({ person, subject, body, attachment, time, status = null, width = 300 }) {
  const clock = time || nowTime();
  const text = renderBody(body, person);
  return (
    <div style={{ width, maxWidth: "100%" }}>
      <div style={{
        border: `1px solid ${C.hairline}`, borderRadius: 8, overflow: "hidden",
        background: "#fff", boxShadow: SHADOW.md,
      }}>
        <div style={{ background: "#f3f2f1", borderBottom: `1px solid ${C.hairline}`, padding: "8px 12px", display: "flex", alignItems: "center", gap: 7 }}>
          <I as={Mail20Filled} size={14} color={C.muted} />
          <span style={{ fontSize: 11, fontWeight: 700, color: C.muted }}>Inbox</span>
        </div>
        <div style={{ padding: "12px 14px", borderBottom: `1px solid ${C.hairline}` }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: C.ink, lineHeight: 1.35 }}>
            {subject || "(no subject)"}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#101114", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <img src="/xiquel-mark.png" alt="" style={{ width: 18 }} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: C.ink }}>Provincial Communications</div>
              <div style={{ fontSize: 10, color: C.faint, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                comms@nwpg.gov.za · to {person?.email || "you"}
              </div>
            </div>
            <span style={{ fontSize: 10, color: C.faint, flexShrink: 0 }}>{clock}</span>
          </div>
        </div>
        <div style={{ padding: "14px", maxHeight: 340, overflowY: "auto" }}>
          {attachment && <AttachmentCard attachment={attachment} />}
          <WaBody text={text} />
        </div>
        <div style={{ padding: "10px 14px", borderTop: `1px solid ${C.hairline}`, background: C.surfaceAlt, fontSize: 10, color: C.faint, lineHeight: 1.5 }}>
          Sent by the North West Provincial Government · Provincial Communications.
          You are receiving this because you are on the provincial employee register.
        </div>
      </div>
      <Receipt person={person} status={status} channel="email" />
    </div>
  );
}

// ─── App notification ─────────────────────────────────────────────────────────
export function AppPreview({ person, body, attachment, time, status = null, width = 300 }) {
  const clock = time || nowTime();
  const text = renderBody(body, person);
  const firstLine = text.split("\n").find((l) => l.trim()) || "New message";
  return (
    <div style={{ width, maxWidth: "100%" }}>
      <PhoneFrame width="100%" headerBg="#1c1c1e" statusTime={clock}>
        <div style={{
          background: "linear-gradient(160deg,#0f2f45,#123a56)",
          padding: "16px 12px 20px", minHeight: 420, maxHeight: 470, overflowY: "auto",
        }}>
          {/* Lock-screen push */}
          <div className="fade-up" style={{
            background: "rgba(255,255,255,0.92)", backdropFilter: "blur(8px)",
            borderRadius: 14, padding: "10px 12px", marginBottom: 14,
            boxShadow: "0 6px 20px rgba(0,0,0,0.25)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
              <div style={{ width: 16, height: 16, borderRadius: 4, background: C.brand, display: "grid", placeItems: "center" }}>
                <I as={Alert20Filled} size={10} color="#fff" />
              </div>
              <span style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Employee Connect · now
              </span>
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.ink }}>Provincial Communications</div>
            <div style={{ fontSize: 11.5, color: C.text, lineHeight: 1.4, marginTop: 2 }}>
              {firstLine.slice(0, 90)}{firstLine.length > 90 ? "…" : ""}
            </div>
          </div>
          {/* In-app inbox card */}
          <div style={{ background: "#fff", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ padding: "10px 12px", borderBottom: `1px solid ${C.hairline}`, display: "flex", alignItems: "center", gap: 7 }}>
              <I as={Chat20Filled} size={14} color={C.brand} />
              <span style={{ fontSize: 11.5, fontWeight: 700, color: C.ink }}>Employee inbox</span>
            </div>
            <div style={{ padding: "12px", maxHeight: 250, overflowY: "auto" }}>
              {attachment && <AttachmentCard attachment={attachment} />}
              <WaBody text={text} />
            </div>
          </div>
        </div>
      </PhoneFrame>
      <Receipt person={person} status={status} channel="app" />
    </div>
  );
}

// ─── Dispatcher ───────────────────────────────────────────────────────────────
export function ChannelPreview({ channel, person, body, smsBody, subject, attachment, status, width }) {
  if (channel === "sms") return <SmsPreview person={person} text={smsBody} status={status} width={width} />;
  if (channel === "email") return <EmailPreview person={person} subject={subject} body={body} attachment={attachment} status={status} width={width} />;
  if (channel === "app") return <AppPreview person={person} body={body} attachment={attachment} status={status} width={width} />;
  return <WhatsAppPreview person={person} body={body} attachment={attachment} status={status} width={width} />;
}
