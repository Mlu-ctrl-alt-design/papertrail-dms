// Operator home — reach at a glance, one-click start and recent broadcasts.
import {
  Send20Filled, People20Regular, CheckmarkCircle20Filled,
  Add20Regular, ChevronRight20Regular,
} from "@fluentui/react-icons";

// Compact channel chips used on the broadcast rows.
function ChannelChips({ ids = [] }) {
  return (
    <div style={{ display: "inline-flex", gap: 4, flexShrink: 0 }}>
      {ids.map((id) => {
        const ch = channelById(id);
        return (
          <span key={id} title={ch.name} style={{
            width: 20, height: 20, borderRadius: 5, display: "grid", placeItems: "center",
            border: `1px solid ${ch.colour}59`, color: ch.colour,
          }}>
            <ChannelIcon id={id} size={11} />
          </span>
        );
      })}
    </div>
  );
}
import { ViewHeader, Btn, Pill, I, C, useMaxWidth, BP } from "../../components/index.js";
import { useComms } from "../state.js";
import {
  ORG, SEGMENTS,
  channelReach, combinedReach, channelById,
} from "../data.js";
import { fmt, pct } from "../helpers.js";
import { Card, Stat } from "../ui.jsx";
import { ChannelIcon } from "../icons.jsx";

export function DashboardView({ setActive }) {
  const s = useComms();
  const narrow = useMaxWidth(BP.md);
  const last = s.history[0];

  return (
    <>
      <ViewHeader
        title="Communications dashboard"
        subtitle={`${ORG.name} · ${ORG.unit}`}
        action={<Btn size="lg" onClick={() => setActive("broadcast")}><I as={Add20Regular} size={15} /> New broadcast</Btn>}
      />
      <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Stat
              label="Employees reachable"
              value={fmt(combinedReach(ORG.headcount, ["whatsapp", "sms"]))}
              sub={`${fmt(channelReach(ORG.headcount, "whatsapp"))} on WhatsApp · the rest picked up by SMS`}
              icon={<I as={People20Regular} size={13} color={C.muted} />}
            />
            <Stat
              label="WhatsApp opt-in"
              value={fmt(channelReach(ORG.headcount, "whatsapp"))}
              sub={`${pct(channelReach(ORG.headcount, "whatsapp"), ORG.headcount)}% consented · the rest go by SMS or email`}
              icon={<I as={Send20Filled} size={13} color={C.muted} />}
            />
            <Stat label="Avg. delivery rate" value="99.1%" sub="Last 30 days" tone={C.success} icon={<I as={CheckmarkCircle20Filled} size={13} color={C.success} />} />
            <Stat label="Messages this month" value="14,286" sub="18 broadcasts · 4 departments" tone={C.ink} icon={<I as={Send20Filled} size={13} color={C.muted} />} />
          </div>

          <Card
            title="Send a message"
            subtitle="Pick the audience, write the message, broadcast. Two steps."
            right={<Btn onClick={() => setActive("broadcast")}>Start <I as={ChevronRight20Regular} size={14} /></Btn>}
          >
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {SEGMENTS.slice(0, 3).map((seg) => (
                <div key={seg.id} style={{
                  flex: "1 1 200px", border: `1px solid ${C.hairline}`, borderRadius: 8,
                  padding: "12px 14px", background: C.surfaceAlt,
                }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: C.ink }}>{seg.name}</div>
                  <div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}>
                    {fmt(combinedReach(seg.size, ["whatsapp", "sms"]))} recipients on WhatsApp + SMS
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Recent broadcasts" subtitle="What the provider reported for the last five broadcasts" pad={0}
                right={<Btn variant="secondary" size="sm" onClick={() => setActive("history")}>View all</Btn>}>
            {s.history.slice(0, 5).map((b) => (
              <div key={b.id} style={{
                display: "flex", alignItems: "center", gap: 14, padding: "11px 16px",
                borderTop: `1px solid ${C.hairline}`, flexWrap: narrow ? "wrap" : "nowrap",
              }}>
                <div style={{ minWidth: 0, flex: "1 1 220px" }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</div>
                  <div style={{ fontSize: 10.5, color: C.muted, marginTop: 2 }}>{b.audience} · {b.at} · {b.by}</div>
                </div>
                <div style={{ width: narrow ? "100%" : 190, flexShrink: 0, fontSize: 11, color: C.muted, textAlign: narrow ? "left" : "right" }}>
                  {fmt(b.delivered)} delivered of {fmt(b.sent)} accepted
                  {b.failed > 0 && (
                    <div style={{ fontSize: 10, color: C.faint, marginTop: 2 }}>{fmt(b.failed)} failed</div>
                  )}
                </div>
                <ChannelChips ids={b.channels} />
                <Pill outline fg={C.success} bg={C.successBg} style={{ flexShrink: 0 }}>
                  {pct(b.delivered, b.sent)}% delivered
                </Pill>
              </div>
            ))}
          </Card>

          {last && (
            <div style={{ fontSize: 11, color: C.faint, textAlign: "center", paddingBottom: 8 }}>
              Demo data · last broadcast {last.at} by {last.by}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
