// About and environment.
//
// Munify is deployed on the municipality's own infrastructure, inside its
// network. This screen is what an administrator opens to answer "what is
// running, where, and against which chart version" — and it is the evidence
// that the application is on-premises rather than hosted.
import {
  CheckmarkCircle20Filled, Server20Regular, Database20Regular, ShieldCheckmark20Regular,
  Globe20Regular, Clock20Regular,
} from "@fluentui/react-icons";
import { I } from "../../components/index.js";
import { ViewHeader, Pill, Card, Stat, GridHead, GridRow } from "../chrome.jsx";
import { MU } from "../tokens.js";
import { MUNICIPALITY, ENGAGEMENT } from "../data.js";
import { CHART_VERSION } from "../mscoa.js";

const DEPLOYMENT = {
  product: "Ezra360 Munify AFS",
  version: "4.2.1",
  build: "4.2.1+2026.07.0918",
  released: "09 July 2026",
  edition: "Municipal Edition — Annual Financial Statements",
  deployment: "On-premises",
  host: "afs.mahikeng.local",
  url: "https://afs.mahikeng.local",
  server: "MAHIKENG-APP-02 · Windows Server 2022 Standard",
  runtime: ".NET 8.0.7 · IIS 10.0",
  database: "Microsoft SQL Server 2022 · MAHIKENG-SQL-01\\EZRA360",
  dbName: "Ezra360_Munify_Prod",
  network: "Municipal LAN · 10.42.6.0/24 — no outbound internet dependency",
  certificate: "Internal CA — mahikeng.local Issuing CA 01, valid to 14 Mar 2028",
  auth: "Active Directory (LDAPS) · MAHIKENG\\ domain accounts",
  backup: "Nightly 23:00 to MAHIKENG-BKP-01, 35-day retention",
  licence: "Perpetual, 25 named users · Mahikeng Local Municipality",
  support: "Xiquel Group · 8x5 with 4-hour response",
  installed: "02 March 2026",
  lastUpdate: "11 July 2026 · 4.2.0 → 4.2.1",
};

const MODULES = [
  { name: "AFS Generator", version: "4.2.1", status: "Running", note: "NT mSCOA specimen — Local Government" },
  { name: "mSCOA Validation Engine", version: `Chart ${CHART_VERSION.version}`, status: "Running", note: `${CHART_VERSION.financialYear} chart loaded` },
  { name: "Trial Balance Import", version: "4.2.1", status: "Running", note: "CSV, XLSX and mSCOA data string" },
  { name: "Working Paper Repository", version: "4.2.1", status: "Running", note: "On-premises file store, 42 GB used" },
  { name: "Interim Reporting", version: "4.2.1", status: "Running", note: "Period 1 to 12" },
  { name: "Audit Trail", version: "4.2.1", status: "Running", note: "Immutable, 7-year retention" },
];

function Row({ label, value, mono }) {
  return (
    <div style={{ display: "flex", gap: 14, padding: "8px 16px", borderBottom: `1px solid ${MU.lineSoft}` }}>
      <span style={{ width: 190, flexShrink: 0, fontSize: 11.5, color: MU.muted }}>{label}</span>
      <span style={{
        fontSize: 11.5, color: MU.ink, minWidth: 0, flex: 1,
        fontFamily: mono ? "ui-monospace,SFMono-Regular,Menlo,monospace" : "inherit",
      }}>{value}</span>
    </div>
  );
}

export function EnvironmentView() {
  return (
    <>
      <ViewHeader
        badge="E"
        title="About Ezra360 Munify"
        subtitle={`${DEPLOYMENT.edition} · version ${DEPLOYMENT.version} · ${MUNICIPALITY.name}`}
        commands={[
          { label: "Check Licence" },
          { label: "System Log" },
          { label: "Export Manifest" },
        ]}
        action={
          <Pill fg={MU.ok} bg={MU.okBg}>
            <I as={CheckmarkCircle20Filled} size={12} color={MU.ok} /> All services running
          </Pill>
        }
      />
      <div style={{ flex: 1, padding: 18 }}>
        <div style={{ maxWidth: 1240, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

          {/* The address, called out — this is the on-premises evidence */}
          <div style={{
            border: `1px solid ${MU.line}`, borderLeft: `4px solid ${MU.appBar}`,
            background: "#fbfcfd", padding: "14px 18px",
            display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap",
          }}>
            <I as={Globe20Regular} size={22} color={MU.appBar} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 10.5, fontWeight: 600, color: MU.muted, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Application address
              </div>
              <div style={{
                fontSize: 19, fontWeight: 600, color: MU.heading, marginTop: 2,
                fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace",
              }}>{DEPLOYMENT.url}</div>
            </div>
            <div style={{ marginLeft: "auto", display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Pill fg={MU.ok} bg={MU.okBg}><I as={Server20Regular} size={11} color={MU.ok} /> On-premises</Pill>
              <Pill fg={MU.appBar} bg="#eaf1f7"><I as={ShieldCheckmark20Regular} size={11} color={MU.appBar} /> Internal CA · TLS</Pill>
              <Pill fg={MU.muted} bg="#f0f0f0">No internet dependency</Pill>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Stat label="Version" value={DEPLOYMENT.version} sub={`Build ${DEPLOYMENT.build}`} basis={210} />
            <Stat label="Deployment" value="On-premises" tone={MU.ok} sub={DEPLOYMENT.host} icon={<I as={Server20Regular} size={13} color={MU.ok} />} basis={230} />
            <Stat label="Database" value="SQL Server 2022" sub={DEPLOYMENT.dbName} icon={<I as={Database20Regular} size={13} color={MU.muted} />} basis={230} />
            <Stat label="mSCOA chart" value={`v${CHART_VERSION.version}`} sub={`${CHART_VERSION.financialYear} · loaded`} icon={<I as={ShieldCheckmark20Regular} size={13} color={MU.muted} />} basis={190} />
            <Stat label="Open engagement" value="2025/26" sub={ENGAGEMENT.name} icon={<I as={Clock20Regular} size={13} color={MU.muted} />} basis={210} />
          </div>

          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
            <Card title="Environment" subtitle="Where the application runs" pad={0} style={{ flex: "1 1 460px" }}>
              <Row label="Host name" value={DEPLOYMENT.host} mono />
              <Row label="Application server" value={DEPLOYMENT.server} />
              <Row label="Runtime" value={DEPLOYMENT.runtime} />
              <Row label="Database server" value={DEPLOYMENT.database} mono />
              <Row label="Database" value={DEPLOYMENT.dbName} mono />
              <Row label="Network" value={DEPLOYMENT.network} />
              <Row label="Certificate" value={DEPLOYMENT.certificate} />
              <Row label="Authentication" value={DEPLOYMENT.auth} />
              <Row label="Backup" value={DEPLOYMENT.backup} />
            </Card>

            <Card title="Product" subtitle="What is licensed and installed" pad={0} style={{ flex: "1 1 420px" }}>
              <Row label="Product" value={DEPLOYMENT.product} />
              <Row label="Edition" value={DEPLOYMENT.edition} />
              <Row label="Version" value={DEPLOYMENT.version} mono />
              <Row label="Build" value={DEPLOYMENT.build} mono />
              <Row label="Released" value={DEPLOYMENT.released} />
              <Row label="Installed" value={DEPLOYMENT.installed} />
              <Row label="Last update" value={DEPLOYMENT.lastUpdate} />
              <Row label="Licence" value={DEPLOYMENT.licence} />
              <Row label="Support" value={DEPLOYMENT.support} />
            </Card>
          </div>

          <Card title="Modules" subtitle="Installed components and their state" pad={0}>
            <GridHead>
              <span style={{ flex: "1 1 240px", minWidth: 0 }}>Module</span>
              <span style={{ width: 150, flexShrink: 0 }}>Version</span>
              <span style={{ flex: "1 1 280px", minWidth: 0 }}>Notes</span>
              <span style={{ width: 96, flexShrink: 0, textAlign: "center" }}>Status</span>
            </GridHead>
            {MODULES.map((m) => (
              <GridRow key={m.name}>
                <span style={{ flex: "1 1 240px", minWidth: 0, fontSize: 12, fontWeight: 600, color: MU.ink }}>{m.name}</span>
                <span style={{ width: 150, flexShrink: 0, fontSize: 11, color: MU.muted, fontFamily: "ui-monospace,SFMono-Regular,Menlo,monospace" }}>{m.version}</span>
                <span style={{ flex: "1 1 280px", minWidth: 0, fontSize: 11, color: MU.muted }}>{m.note}</span>
                <span style={{ width: 96, flexShrink: 0, textAlign: "center" }}>
                  <Pill fg={MU.ok} bg={MU.okBg}>{m.status}</Pill>
                </span>
              </GridRow>
            ))}
          </Card>

          <div style={{ fontSize: 11, color: MU.muted, lineHeight: 1.7, padding: "0 2px 10px" }}>
            Munify is installed inside the municipality's network and reached at{" "}
            <strong>{DEPLOYMENT.url}</strong>. No municipal financial data leaves the premises:
            the application server, the database and the working-paper store are all on municipal
            infrastructure, authentication is against the municipality's own Active Directory, and
            the certificate is issued by its internal certificate authority.
          </div>
        </div>
      </div>
    </>
  );
}
