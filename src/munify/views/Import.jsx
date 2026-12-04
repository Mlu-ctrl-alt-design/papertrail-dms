// Trial balance import — the source file, the column mapping, and the
// validation result.
//
// The mapping is the part that matters. A municipal trial balance arrives as a
// flat export, and the only thing that makes it an mSCOA trial balance is that
// each of its columns is bound to one of the seven segments. Munify holds that
// binding as a saved mapping profile, so next month's import is one click and
// the segments cannot quietly land in the wrong place.
import { useState } from "react";
import {
  CheckmarkCircle20Filled, Warning20Filled, Prohibited20Filled, Document20Filled,
  ArrowUpload20Regular, Flow20Regular, Link20Regular,
} from "@fluentui/react-icons";
import { I } from "../../components/index.js";
import {
  ViewHeader, Btn, Pill, Tabs, Card, Stat, FormGrid, Field, Select, TextField,
  GridHead, GridRow,
} from "../chrome.jsx";
import { C, MU } from "../tokens.js";
import { useMunify } from "../state.js";
import { MUNICIPALITY, ENGAGEMENT, PERIODS, TB } from "../data.js";
import { SEGMENTS, CHART_VERSION } from "../mscoa.js";
import { R, count } from "../format.js";

const NUM = { fontVariantNumeric: "tabular-nums", textAlign: "right", whiteSpace: "nowrap" };

function Mono({ children, size = 10.5, color = C.faint }) {
  return <span style={{ fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace", fontSize: size, color }}>{children}</span>;
}

// ─── The source file ──────────────────────────────────────────────────────────
const SOURCE_FILE = {
  name: "MahikengLM_TB_2025-26_FY_Final.xlsx",
  kind: "Microsoft Excel Workbook (.xlsx)",
  size: "412 KB",
  sheet: "TB_EXPORT",
  rows: 54,
  columns: 11,
  modified: "14 July 2026 08:12",
  system: "Munsoft Financial System · mSCOA export",
  checksum: "SHA-256 9f4c…b218",
};

// How the file's own column headers bind to the engagement. `target` is the
// mSCOA segment or the amount column it feeds.
const MAPPING = [
  { col: "A", header: "ACC_CODE", target: "item", sample: "ITM-REV-EXC-ELE", status: "ok" },
  { col: "B", header: "ACC_DESC", target: "description", sample: "Service Charges — Electricity", status: "ok" },
  { col: "C", header: "PROJ_SEG", target: "project", sample: "PRJ-OP-DEF", status: "ok" },
  { col: "D", header: "FUNC_SEG", target: "function", sample: "FNC-ENERGY", status: "ok" },
  { col: "E", header: "FUND_SEG", target: "funding", sample: "FND-OWN-SVC", status: "ok" },
  { col: "F", header: "COST_SEG", target: "costing", sample: "CST-DEF", status: "ok" },
  { col: "G", header: "REG_SEG", target: "region", sample: "REG-WHOLE", status: "warn" },
  { col: "H", header: "VOTE_SEG", target: "msc", sample: "MSC-V08", status: "ok" },
  { col: "I", header: "DEBIT", target: "debit", sample: "0.00", status: "ok" },
  { col: "J", header: "CREDIT", target: "credit", sample: "612 480 113.00", status: "ok" },
  { col: "K", header: "BALANCE", target: "balance", sample: "-612 480 113.00", status: "ok" },
];

const TARGETS = [
  ...SEGMENTS.map((s) => ({ value: s.id, label: `Segment ${s.n} — ${s.name}`, colour: s.colour })),
  { value: "description", label: "Account description", colour: MU.muted },
  { value: "debit", label: "Debit amount", colour: MU.heading },
  { value: "credit", label: "Credit amount", colour: MU.heading },
  { value: "balance", label: "Balance (signed)", colour: MU.heading },
  { value: "", label: "— not imported —", colour: MU.faint },
];

const targetFor = (v) => TARGETS.find((t) => t.value === v) || TARGETS[TARGETS.length - 1];

// ─── Tab 1: source and mapping (SS-02) ────────────────────────────────────────
function MappingTab() {
  const s = useMunify();
  const [year, setYear] = useState("2025/26");
  const [period, setPeriod] = useState("12");
  const [map, setMap] = useState(MAPPING);

  const mapped = map.filter((m) => m.target);
  const segmentsBound = SEGMENTS.filter((seg) => map.some((m) => m.target === seg.id));
  const unbound = SEGMENTS.filter((seg) => !map.some((m) => m.target === seg.id));

  const setTarget = (col, value) =>
    setMap((m) => m.map((x) => (x.col === col ? { ...x, target: value } : x)));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Stat label="Source file" value={SOURCE_FILE.rows} sub={`rows · ${SOURCE_FILE.columns} columns · ${SOURCE_FILE.size}`}
              icon={<I as={Document20Filled} size={13} color={MU.ok} />} basis={200} />
        <Stat label="Columns mapped" value={`${mapped.length} / ${map.length}`} tone={MU.ok}
              sub="Bound to a segment or an amount column" basis={200} />
        <Stat label="Segments bound" value={`${segmentsBound.length} / 7`}
              tone={unbound.length ? MU.danger : MU.ok}
              sub={unbound.length ? `Missing: ${unbound.map((x) => x.name).join(", ")}` : "All seven mSCOA segments bound"}
              basis={280} />
        <Stat label="Financial year" value={year} sub={`${ENGAGEMENT.yearStart} to ${ENGAGEMENT.yearEnd}`} basis={190} />
      </div>

      <Card title="Source file" subtitle="Selected for import into this engagement">
        <div style={{
          display: "flex", alignItems: "center", gap: 13, padding: "12px 14px",
          border: `1px solid ${MU.line}`, background: "#fcfcfc", marginBottom: 14,
        }}>
          <div style={{ width: 36, height: 36, background: "#1e6c41", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <span style={{ color: "#fff", fontSize: 12, fontWeight: 700 }}>XLS</span>
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: MU.ink }}>{SOURCE_FILE.name}</div>
            <div style={{ fontSize: 11, color: MU.muted, marginTop: 2 }}>
              {SOURCE_FILE.kind} · {SOURCE_FILE.size} · sheet <strong>{SOURCE_FILE.sheet}</strong> · modified {SOURCE_FILE.modified}
            </div>
          </div>
          <Pill fg={MU.ok} bg={MU.okBg}><I as={CheckmarkCircle20Filled} size={11} color={MU.ok} /> File read</Pill>
          <Btn variant="secondary" size="sm"><I as={ArrowUpload20Regular} size={13} /> Choose a different file</Btn>
        </div>

        <FormGrid columns={2}>
          <Field label="Source system" required>
            <TextField value={SOURCE_FILE.system} readOnly />
          </Field>
          <Field label="Checksum">
            <TextField value={SOURCE_FILE.checksum} readOnly />
          </Field>
          <Field label="Financial year" required hint="The engagement is locked to this year and cannot import another.">
            <Select value={year} onChange={(e) => setYear(e.target.value)} options={[
              { value: "2025/26", label: "2025/26 — year ended 30 June 2026" },
              { value: "2024/25", label: "2024/25 — year ended 30 June 2025" },
            ]} />
          </Field>
          <Field label="Period" required hint={period === "12" ? "Period 12 is the annual trial balance at year end." : "An interim import produces interim statements at that period end."}>
            <Select value={period} onChange={(e) => setPeriod(e.target.value)}
                    options={PERIODS.map((p) => ({ value: String(p.n), label: `${p.label} — ${p.end}` }))} />
          </Field>
          <Field label="mSCOA chart version" required hint="Codes are validated against this version. It is locked at import.">
            <TextField value={`${CHART_VERSION.name} · effective ${CHART_VERSION.effective}`} readOnly />
          </Field>
          <Field label="Municipality" required>
            <TextField value={`${MUNICIPALITY.name} (${MUNICIPALITY.demarcation})`} readOnly />
          </Field>
        </FormGrid>
      </Card>

      <Card
        title="Column mapping"
        subtitle="Each file column is bound to one of the seven mSCOA segments, or to a debit, credit or balance column"
        pad={0}
        right={
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <Pill fg={unbound.length ? MU.danger : MU.ok} bg={unbound.length ? MU.dangerBg : MU.okBg}>
              <I as={Flow20Regular} size={11} color={unbound.length ? MU.danger : MU.ok} />
              {segmentsBound.length} of 7 segments bound
            </Pill>
            <Btn variant="secondary" size="sm"><I as={Link20Regular} size={12} /> Save as mapping profile</Btn>
          </div>
        }
      >
        <GridHead>
          <span style={{ width: 34, flexShrink: 0 }}>Col</span>
          <span style={{ flex: "1 1 160px", minWidth: 0 }}>File column header</span>
          <span style={{ width: 22, flexShrink: 0 }} />
          <span style={{ flex: "1 1 250px", minWidth: 0 }}>Maps to</span>
          <span style={{ flex: "1 1 190px", minWidth: 0 }}>Sample value — row 2</span>
          <span style={{ width: 74, flexShrink: 0, textAlign: "center" }}>Status</span>
        </GridHead>
        {map.map((m) => {
          const t = targetFor(m.target);
          const seg = SEGMENTS.find((x) => x.id === m.target);
          const bad = !m.target;
          return (
            <GridRow key={m.col} tone={bad ? "#fdf6f5" : undefined}>
              <span style={{ width: 34, flexShrink: 0 }}><Mono size={11}>{m.col}</Mono></span>
              <span style={{ flex: "1 1 160px", minWidth: 0 }}>
                <Mono size={11.5} color={MU.ink}>{m.header}</Mono>
              </span>
              <span style={{ width: 22, flexShrink: 0, color: MU.faint, textAlign: "center" }}>→</span>
              <span style={{ flex: "1 1 250px", minWidth: 0, display: "flex", alignItems: "center", gap: 8 }}>
                {seg && (
                  <span style={{
                    width: 17, height: 17, borderRadius: 2, background: `${seg.colour}22`, color: seg.colour,
                    display: "grid", placeItems: "center", fontSize: 10, fontWeight: 700, flexShrink: 0,
                  }}>{seg.n}</span>
                )}
                <Select
                  size="sm"
                  value={m.target}
                  onChange={(e) => setTarget(m.col, e.target.value)}
                  options={TARGETS.map((x) => ({ value: x.value, label: x.label }))}
                  style={{ flex: 1, minWidth: 0 }}
                />
              </span>
              <span style={{ flex: "1 1 190px", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                <Mono size={11} color={t.colour}>{m.sample}</Mono>
              </span>
              <span style={{ width: 74, flexShrink: 0, textAlign: "center" }}>
                <I
                  as={bad ? Prohibited20Filled : m.status === "warn" ? Warning20Filled : CheckmarkCircle20Filled}
                  size={15}
                  color={bad ? MU.danger : m.status === "warn" ? MU.warn : MU.ok}
                />
              </span>
            </GridRow>
          );
        })}
        <div style={{
          padding: "11px 14px", background: MU.infoBg, fontSize: 11.5, color: MU.ink, lineHeight: 1.6,
        }}>
          Column <strong>G — REG_SEG</strong> is bound but not populated on every row. The regional
          indicator is mandatory, so those rows will import and then fail validation by name rather
          than being silently defaulted to whole-of-municipality.
        </div>
      </Card>

      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <Btn variant="secondary">Cancel</Btn>
        <Btn onClick={() => s.setPeriod(Number(period))}>Import and validate</Btn>
      </div>
    </div>
  );
}

// ─── Tab 2: validation results (SS-03) ────────────────────────────────────────
const IMPORT_RUN = {
  version: 1,
  versionLabel: "v1",
  at: "14 July 2026 · 09:41",
  by: "T. Mokgatlhe",
  byRole: "Manager: Budget and Treasury",
  duration: "3.2 seconds",
  ref: "IMP-2026-0714-001",
};

function ResultsTab() {
  const s = useMunify();
  const dr = TB.filter((l) => l.amount > 0).reduce((n, l) => n + l.amount, 0);
  const cr = -TB.filter((l) => l.amount < 0).reduce((n, l) => n + l.amount, 0);
  const balanced = Math.abs(dr - cr) < 1;
  const v = s.validation;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Stat label="Import version" value={IMPORT_RUN.versionLabel} sub={`${IMPORT_RUN.ref} · ${IMPORT_RUN.at}`} basis={230} />
        <Stat label="Imported by" value={IMPORT_RUN.by} sub={IMPORT_RUN.byRole} basis={220} />
        <Stat label="Lines read" value={count(TB.length)} sub={`from ${SOURCE_FILE.rows} rows in ${SOURCE_FILE.name.slice(0, 18)}…`} basis={200} />
        <Stat label="Validation" value={v.compliant ? "Passed" : "Failed"} tone={v.compliant ? MU.ok : MU.danger}
              sub={`${v.errors.length} errors · ${v.warnings.length} warnings`} basis={200} />
      </div>

      <Card title="Balance check" subtitle="Total debits must equal total credits before the import is accepted">
        <div style={{ display: "flex", gap: 0, flexWrap: "wrap", border: `1px solid ${MU.line}` }}>
          {[
            ["Total debits", R(dr), MU.ink],
            ["Total credits", R(cr), MU.ink],
            ["Difference", R(dr - cr, { dash: false }), balanced ? MU.ok : MU.danger],
          ].map(([k, val, tone], i) => (
            <div key={k} style={{
              flex: "1 1 220px", padding: "14px 16px",
              borderLeft: i ? `1px solid ${MU.line}` : "none",
            }}>
              <div style={{ fontSize: 10.5, fontWeight: 600, color: MU.muted, textTransform: "uppercase", letterSpacing: "0.4px" }}>{k}</div>
              <div style={{ fontSize: 22, fontWeight: 600, color: tone, marginTop: 4, ...NUM, textAlign: "left" }}>{val}</div>
            </div>
          ))}
        </div>
        <div style={{
          marginTop: 12, display: "flex", alignItems: "center", gap: 10,
          background: balanced ? MU.okBg : MU.dangerBg, padding: "10px 13px",
        }}>
          <I as={balanced ? CheckmarkCircle20Filled : Prohibited20Filled} size={16} color={balanced ? MU.ok : MU.danger} />
          <span style={{ fontSize: 11.5, color: balanced ? MU.ok : MU.danger, fontWeight: 600 }}>
            {balanced
              ? "Debits equal credits. The trial balance is accepted into the engagement."
              : "Debits do not equal credits. The import is rejected."}
          </span>
        </div>
      </Card>

      <Card
        title="Segment validation"
        subtitle={`Every line checked against all seven segments of ${CHART_VERSION.name}, plus the Treasury business rules`}
        pad={0}
        right={
          <Pill fg={v.compliant ? MU.ok : MU.danger} bg={v.compliant ? MU.okBg : MU.dangerBg}>
            {v.failed === 0 ? "No errors" : `${v.failed} lines in error`}
          </Pill>
        }
      >
        <div style={{ display: "flex", flexWrap: "wrap", borderBottom: `1px solid ${MU.line}` }}>
          {[
            ["Lines checked", count(v.lines), MU.ink],
            ["Lines passed", count(v.passed), MU.ok],
            ["Lines in error", count(v.failed), v.failed ? MU.danger : MU.ok],
            ["Errors raised", count(v.errors.length), v.errors.length ? MU.danger : MU.ok],
            ["Warnings", count(v.warnings.length), v.warnings.length ? MU.warn : MU.ok],
            ["Rules run", count(v.byRule.length + (7 - v.byRule.length)), MU.ink],
          ].map(([k, val, tone], i) => (
            <div key={k} style={{
              flex: "1 1 150px", padding: "12px 16px",
              borderLeft: i ? `1px solid ${MU.lineSoft}` : "none",
            }}>
              <div style={{ fontSize: 10, fontWeight: 600, color: MU.muted, textTransform: "uppercase", letterSpacing: "0.4px" }}>{k}</div>
              <div style={{ fontSize: 19, fontWeight: 600, color: tone, marginTop: 3 }}>{val}</div>
            </div>
          ))}
        </div>
        <GridHead>
          <span style={{ width: 118, flexShrink: 0 }}>Rule</span>
          <span style={{ flex: 1, minWidth: 0 }}>Check</span>
          <span style={{ width: 86, flexShrink: 0, textAlign: "center" }}>Severity</span>
          <span style={{ width: 96, flexShrink: 0, textAlign: "center" }}>Result</span>
        </GridHead>
        {v.byRule.length === 0 && (
          <div style={{ padding: "14px 16px", fontSize: 12, color: MU.ok }}>Every rule passed on every line.</div>
        )}
        {[...v.byRule].map((r) => (
          <GridRow key={r.id}>
            <span style={{ width: 118, flexShrink: 0 }}>
              <Mono size={10.5} color={r.severity === "error" ? MU.danger : MU.warn}>{r.id}</Mono>
            </span>
            <span style={{ flex: 1, minWidth: 0, fontSize: 11.5, color: MU.ink }}>{r.title}</span>
            <span style={{ width: 86, flexShrink: 0, textAlign: "center" }}>
              <Pill fg={r.severity === "error" ? MU.danger : MU.warn} bg={r.severity === "error" ? MU.dangerBg : MU.warnBg}>
                {r.severity}
              </Pill>
            </span>
            <span style={{ width: 96, flexShrink: 0, textAlign: "center", fontSize: 11.5, fontWeight: 600, color: r.severity === "error" ? MU.danger : MU.warn }}>
              {r.count} line{r.count === 1 ? "" : "s"}
            </span>
          </GridRow>
        ))}
      </Card>

      <Card title="Import history" subtitle="Each import is a version. Adjustments are posted against a version, so the two can never drift apart." pad={0}>
        <GridHead>
          <span style={{ width: 70, flexShrink: 0 }}>Version</span>
          <span style={{ width: 150, flexShrink: 0 }}>Reference</span>
          <span style={{ flex: 1, minWidth: 0 }}>Source file</span>
          <span style={{ width: 170, flexShrink: 0 }}>Imported</span>
          <span style={{ width: 140, flexShrink: 0 }}>By</span>
          <span style={{ width: 90, flexShrink: 0, textAlign: "center" }}>Status</span>
        </GridHead>
        <GridRow>
          <span style={{ width: 70, flexShrink: 0, fontSize: 11.5, fontWeight: 600, color: MU.ink }}>{IMPORT_RUN.versionLabel}</span>
          <span style={{ width: 150, flexShrink: 0 }}><Mono size={10.5}>{IMPORT_RUN.ref}</Mono></span>
          <span style={{ flex: 1, minWidth: 0, fontSize: 11.5, color: MU.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {SOURCE_FILE.name}
          </span>
          <span style={{ width: 170, flexShrink: 0, fontSize: 11, color: MU.muted }}>{IMPORT_RUN.at}</span>
          <span style={{ width: 140, flexShrink: 0, fontSize: 11, color: MU.muted }}>{IMPORT_RUN.by}</span>
          <span style={{ width: 90, flexShrink: 0, textAlign: "center" }}>
            <Pill fg={MU.ok} bg={MU.okBg}>Current</Pill>
          </span>
        </GridRow>
        <div style={{ padding: "11px 14px", fontSize: 11, color: MU.muted, lineHeight: 1.6 }}>
          Imported in {IMPORT_RUN.duration}. A failing line is corrected in the financial system and
          the trial balance is re-imported as <strong>v2</strong> — Munify never writes back, and it
          never patches a figure in place.
        </div>
      </Card>
    </div>
  );
}

// ─── View ─────────────────────────────────────────────────────────────────────
export function ImportView() {
  const s = useMunify();
  const [tab, setTab] = useState("mapping");
  return (
    <>
      <ViewHeader
        badge="I"
        title="Trial balance import"
        subtitle={`${MUNICIPALITY.name} · ${ENGAGEMENT.name} · import ${IMPORT_RUN.versionLabel}`}
        commands={[
          { label: "Import" },
          { label: "Validate" },
          { label: "Save Mapping" },
          { label: "Export Log" },
        ]}
        action={
          <Pill fg={s.validation.compliant ? MU.ok : MU.danger} bg={s.validation.compliant ? MU.okBg : MU.dangerBg}>
            <I as={s.validation.compliant ? CheckmarkCircle20Filled : Warning20Filled} size={12}
               color={s.validation.compliant ? MU.ok : MU.danger} />
            {s.validation.compliant ? "Validation passed" : `${s.validation.failed} lines in error`}
          </Pill>
        }
      />
      <div style={{ flex: 1, padding: 18 }}>
        <div style={{ maxWidth: 1400, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
          <Tabs
            active={tab}
            onChange={setTab}
            items={[
              { id: "mapping", label: "Source and column mapping" },
              { id: "results", label: "Validation results" },
            ]}
          />
          {tab === "mapping" ? <MappingTab /> : <ResultsTab />}
        </div>
      </div>
    </>
  );
}
