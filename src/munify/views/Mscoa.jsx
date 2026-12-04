// mSCOA configuration — the seven segments, and the mapping from the Item
// segment to the AFS specimen.
//
// The mapping is the part that is usually a spreadsheet. Here it is
// configuration the statements actually read, which is why a figure can be
// opened from the statement back to the ledger without anyone reconciling
// anything.
import { useState } from "react";
import {
  CheckmarkCircle20Filled, Warning20Filled, Flow20Regular, ShieldCheckmark20Regular,
} from "@fluentui/react-icons";
import { I, useMaxWidth, BP } from "../../components/index.js";
import {
  ViewHeader, Pill, Tabs, FluentSelect, Card, Stat,
} from "../chrome.jsx";
import { C, MU } from "../tokens.js";
import { useMunify } from "../state.js";
import {
  SEGMENTS, TABLES, CHART_VERSION, ITEMS, RULES, postingCodes,
} from "../mscoa.js";
import { PERFORMANCE, POSITION } from "../afs.js";
import { byItem } from "../data.js";
import { R, count } from "../format.js";

const AFS_LABEL = {};
[...PERFORMANCE, ...POSITION].forEach((r) => { if (r.kind === "line") AFS_LABEL[r.id] = r.label; });

function Mono({ children, size = 10.5, color = C.faint }) {
  return <span style={{ fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace", fontSize: size, color }}>{children}</span>;
}

// ─── Segments tab ─────────────────────────────────────────────────────────────
function SegmentsTab() {
  const [open, setOpen] = useState("item");
  const seg = SEGMENTS.find((x) => x.id === open);
  const codes = TABLES[open];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Card
        title="The seven segments"
        subtitle={`${CHART_VERSION.gazette} — every transaction must carry all seven, at posting level`}
      >
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {SEGMENTS.map((x) => {
            const on = x.id === open;
            const n = postingCodes(x.id).length;
            return (
              <button key={x.id} onClick={() => setOpen(x.id)} style={{
                cursor: "pointer", fontFamily: "inherit", textAlign: "left",
                border: `1.5px solid ${on ? x.colour : C.hairline}`,
                background: on ? `${x.colour}12` : "#fff",
                borderRadius: 8, padding: "10px 12px", flex: "1 1 170px", minWidth: 0,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 4 }}>
                  <span style={{
                    width: 20, height: 20, borderRadius: 5, background: `${x.colour}22`, color: x.colour,
                    display: "grid", placeItems: "center", fontSize: 10.5, fontWeight: 700,
                  }}>{x.n}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: on ? x.colour : C.ink }}>{x.name}</span>
                </div>
                <div style={{ fontSize: 10, color: C.faint }}>{count(n)} posting codes</div>
              </button>
            );
          })}
        </div>
      </Card>

      <Card
        title={`${seg.n}. ${seg.name}`}
        subtitle={seg.blurb}
        right={<Pill outline fg={seg.colour} bg={`${seg.colour}15`}>{count(codes.length)} codes</Pill>}
        pad={0}
      >
        <div style={{
          padding: "10px 16px", borderTop: `1px solid ${C.hairline}`, background: C.surfaceAlt,
          fontSize: 11, color: C.text, lineHeight: 1.6,
        }}>
          <strong>When is it required?</strong> {seg.required}
        </div>
        <div style={{ maxHeight: 420, overflowY: "auto" }}>
          {codes.map((c) => (
            <div key={c.code} style={{
              display: "flex", alignItems: "center", gap: 12, padding: "8px 16px",
              borderTop: `1px solid ${C.hairline}`,
              paddingLeft: c.parent ? 36 : 16,
              background: c.posting ? "transparent" : C.surfaceAlt,
            }}>
              <Mono size={10.5} color={c.posting ? seg.colour : C.faint}>{c.code}</Mono>
              <span style={{ fontSize: 11.5, color: c.posting ? C.ink : C.muted, fontWeight: c.posting ? 400 : 700, flex: 1, minWidth: 0 }}>
                {c.name}
              </span>
              {c.conditional && <Pill outline fg={C.warning} bg={C.warningBg}>Conditional grant</Pill>}
              <Pill outline fg={c.posting ? C.success : C.faint} bg={c.posting ? C.successBg : C.surfaceMute}>
                {c.posting ? "Posting" : "Rollup"}
              </Pill>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ─── Mapping tab ──────────────────────────────────────────────────────────────
function MappingTab() {
  const narrow = useMaxWidth(BP.md);
  const [filter, setFilter] = useState("all");
  const posting = ITEMS.filter((i) => i.posting);
  const rows = posting.filter((i) => filter === "all" || i.type === filter);
  const unmapped = posting.filter((i) => !i.afsLine);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Stat label="Posting items" value={count(posting.length)} sub="In the Item segment of this chart version" basis={200} />
        <Stat label="Mapped to the AFS" value={count(posting.length - unmapped.length)} tone={C.success}
              sub="Every posting item feeds a specimen line" icon={<I as={CheckmarkCircle20Filled} size={13} color={C.success} />} basis={220} />
        <Stat label="Unmapped" value={count(unmapped.length)} tone={unmapped.length ? C.danger : C.success}
              sub={unmapped.length ? "Would disappear from the statements" : "None — nothing can fall out of the statements"} basis={220} />
        <Stat label="Specimen lines" value={count(Object.keys(AFS_LABEL).length)} sub="National Treasury AFS specimen" basis={200} />
      </div>

      <div style={{
        background: C.brandTintSoft, borderRadius: 6, padding: "11px 14px",
        fontSize: 11.5, color: C.text, lineHeight: 1.6, display: "flex", gap: 10,
      }}>
        <I as={Flow20Regular} size={16} color={C.brand} />
        <span>
          The mapping is configuration the statements read at run time, not a spreadsheet kept
          beside them. Change a mapping and every statement, note and lead sheet moves with it —
          and because the Item segment is the only thing that decides an AFS line, a new posting
          code cannot quietly land nowhere.
        </span>
      </div>

      <Card
        title="Item segment → AFS specimen line"
        subtitle="What each posting-level item feeds, and what is sitting on it this year"
        pad={0}
        right={
          <div style={{ width: 180 }}>
            <FluentSelect
              size="sm"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              options={[
                { value: "all", label: `All items (${posting.length})` },
                { value: "revenue", label: "Revenue" },
                { value: "expenditure", label: "Expenditure" },
                { value: "asset", label: "Assets" },
                { value: "liability", label: "Liabilities" },
                { value: "net", label: "Net assets" },
              ]}
            />
          </div>
        }
      >
        <div style={{
          display: "flex", gap: 12, padding: "7px 16px", borderTop: `1px solid ${C.hairline}`,
          background: C.surfaceAlt, fontSize: 9.5, fontWeight: 700, color: C.muted,
          textTransform: "uppercase", letterSpacing: "0.5px",
        }}>
          <span style={{ flex: "1 1 260px", minWidth: 0 }}>mSCOA item</span>
          {!narrow && <span style={{ flex: "1 1 240px", minWidth: 0 }}>AFS specimen line</span>}
          <span style={{ width: 90, flexShrink: 0 }}>Type</span>
          <span style={{ width: 140, flexShrink: 0, textAlign: "right" }}>Balance</span>
        </div>
        <div style={{ maxHeight: 520, overflowY: "auto" }}>
          {rows.map((i) => (
            <div key={i.code} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 16px", borderTop: `1px solid ${C.hairline}` }}>
              <div style={{ flex: "1 1 260px", minWidth: 0 }}>
                <div style={{ fontSize: 11.5, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{i.name}</div>
                <Mono size={9.5}>{i.code}</Mono>
              </div>
              {!narrow && (
                <div style={{ flex: "1 1 240px", minWidth: 0, display: "flex", alignItems: "center", gap: 7 }}>
                  <I as={Flow20Regular} size={13} color={C.faint} />
                  <span style={{ fontSize: 11.5, color: i.afsLine ? C.brandDark : C.danger, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {AFS_LABEL[i.afsLine] || "Not mapped"}
                  </span>
                </div>
              )}
              <span style={{ width: 90, flexShrink: 0 }}>
                <Pill outline fg={C.muted} bg={C.surfaceMute}>{i.type}</Pill>
              </span>
              <span style={{ width: 140, flexShrink: 0, textAlign: "right", fontSize: 11.5, color: C.ink, fontVariantNumeric: "tabular-nums" }}>
                {R(byItem(i.code))}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ─── Rules tab ────────────────────────────────────────────────────────────────
function RulesTab() {
  const s = useMunify();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Card title="Validation rules" subtitle="Run over every trial-balance line on import, and again on every re-import" pad={0}>
        {RULES.map((r) => {
          const hit = s.validation.byRule.find((b) => b.id === r.id);
          const n = hit?.count || 0;
          const tone = n === 0 ? C.success : r.severity === "error" ? C.danger : C.warning;
          return (
            <div key={r.id} style={{ display: "flex", gap: 11, padding: "12px 16px", borderTop: `1px solid ${C.hairline}` }}>
              <I as={n === 0 ? CheckmarkCircle20Filled : Warning20Filled} size={16} color={tone} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <Mono size={10} color={tone}>{r.id}</Mono>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: C.ink }}>{r.title}</span>
                  <Pill outline fg={r.severity === "error" ? C.danger : C.warning} bg={r.severity === "error" ? C.dangerBg : C.warningBg}>
                    {r.severity}
                  </Pill>
                </div>
                <div style={{ fontSize: 11.5, color: C.muted, lineHeight: 1.6, marginTop: 3 }}>{r.detail}</div>
              </div>
              <Pill outline fg={tone} bg={n === 0 ? C.successBg : r.severity === "error" ? C.dangerBg : C.warningBg}>
                {n === 0 ? "Clean" : `${n} line${n === 1 ? "" : "s"}`}
              </Pill>
            </div>
          );
        })}
      </Card>

      <Card title="Chart version" subtitle={CHART_VERSION.note}>
        {[
          ["Version", CHART_VERSION.name],
          ["Financial year", CHART_VERSION.financialYear],
          ["Effective", CHART_VERSION.effective],
          ["Regulation", CHART_VERSION.gazette],
          ["Segments", `${SEGMENTS.length} — ${SEGMENTS.map((x) => x.name).join(", ")}`],
        ].map(([k, v]) => (
          <div key={k} style={{ display: "flex", gap: 14, padding: "8px 0", borderTop: `1px solid ${C.hairline}` }}>
            <span style={{ width: 130, flexShrink: 0, fontSize: 11.5, color: C.muted }}>{k}</span>
            <span style={{ fontSize: 11.5, color: C.ink, minWidth: 0, flex: 1 }}>{v}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}

export function MscoaView() {
  const s = useMunify();
  const [tab, setTab] = useState("segments");
  return (
    <>
      <ViewHeader
        commands={[
          { label: "Save" },
          { label: "Save & Close" },
          { label: "Deactivate" },
          { label: "Export" },
        ]}
        title="mSCOA and AFS mapping"
        subtitle={`${CHART_VERSION.name} · ${CHART_VERSION.financialYear} · locked to this engagement`}
        action={
          <Pill outline fg={s.validation.compliant ? C.success : C.danger} bg={s.validation.compliant ? C.successBg : C.dangerBg}>
            <I as={ShieldCheckmark20Regular} size={12} color={s.validation.compliant ? C.success : C.danger} />
            {s.validation.compliant ? "Chart compliant" : `${s.validation.failed} lines fail`}
          </Pill>
        }
      />
      <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
          <Tabs
            active={tab}
            onChange={setTab}
            items={[
              { id: "segments", label: "Seven segments" },
              { id: "mapping", label: "AFS mapping" },
              { id: "rules", label: "Validation rules", count: RULES.length },
            ]}
          />
          {tab === "segments" && <SegmentsTab />}
          {tab === "mapping" && <MappingTab />}
          {tab === "rules" && <RulesTab />}
        </div>
      </div>
    </>
  );
}
