// Ezra360 Munify AFS — municipal Annual Financial Statements.
//
// Rendered in the platform's own chrome rather than the shared Fluent 2 design
// system the other prototypes use: steel-blue application bar, terracotta
// module bar, black command strip, grey section bands with blue headings, and
// the status bar along the foot. See chrome.jsx — the colours are sampled from
// the product, not approximated.
//
// The module itself is unchanged. The statements are still a view of an
// mSCOA-compliant ledger: the trial balance arrives with all seven segments,
// is validated against the adopted chart version, is mapped to the National
// Treasury specimen by configuration, and every printed figure opens back to
// the seven-segment lines behind it.
import { useEffect, useState } from "react";
import { GlobalStyles, ToastProvider } from "../components/index.js";
import { MunifyContext, useMunifyStore } from "./state.js";
import { MUNICIPALITY, ENGAGEMENT } from "./data.js";
import { CHART_VERSION } from "./mscoa.js";
import {
  AppBar, ModuleBar, StatusBar,
} from "./chrome.jsx";
import { MU } from "./tokens.js";
import { DashboardView } from "./views/Dashboard.jsx";
import { ImportView } from "./views/Import.jsx";
import { EnvironmentView } from "./views/Environment.jsx";
import { TrialBalanceView } from "./views/TrialBalance.jsx";
import { MscoaView } from "./views/Mscoa.jsx";
import { LeadSheetsView } from "./views/LeadSheets.jsx";
import { JournalsView } from "./views/Journals.jsx";
import { ReviewView } from "./views/Review.jsx";
import { SignOffView } from "./views/SignOff.jsx";
import { StatementsView } from "./views/Statements.jsx";

// The module bar carries the navigation. The platform has no left rail — a
// module is reached from the terracotta strip, and everything below it belongs
// to that module.
const MODULES = [
  { id: "dashboard", label: "Main Menu" },
  { id: "import", label: "Import" },
  { id: "tb", label: "Trial Balance" },
  { id: "lead", label: "Lead Sheets" },
  { id: "journals", label: "Adjustments" },
  { id: "review", label: "QA & Review" },
  { id: "signoff", label: "Sign-off" },
  { id: "statements", label: "Financial Statements" },
  { id: "mscoa", label: "mSCOA & Mapping" },
  { id: "about", label: "About" },
];

const VIEWS = {
  dashboard: DashboardView,
  import: ImportView,
  tb: TrialBalanceView,
  lead: LeadSheetsView,
  journals: JournalsView,
  review: ReviewView,
  signoff: SignOffView,
  statements: StatementsView,
  mscoa: MscoaView,
  about: EnvironmentView,
};

// What the status bar reports, per screen — the platform names the record
// being edited rather than describing the page.
const STATUS = {
  dashboard: "Edit Engagement",
  import: "Edit TrialBalanceImport",
  tb: "Edit TrialBalance",
  lead: "Edit LeadSheet",
  journals: "Edit AdjustmentJournal",
  review: "Edit ReviewPoint",
  signoff: "Edit SignOffChain",
  statements: "View AnnualFinancialStatements",
  mscoa: "Edit ObjectMetadata",
  about: "View SystemEnvironment",
};

function ShellInner() {
  const store = useMunifyStore();
  const [active, setActive] = useState("dashboard");

  // Scroll the content back to the top on navigation, as a page load would.
  useEffect(() => {
    const el = document.getElementById("munify-scroll");
    if (el) el.scrollTop = 0;
  }, [active]);

  const ActiveView = VIEWS[active] || DashboardView;

  return (
    <MunifyContext.Provider value={store}>
      <div style={{
        position: "fixed", inset: 0, display: "flex", flexDirection: "column",
        background: MU.page, fontFamily: "'Segoe UI',system-ui,sans-serif",
        color: MU.ink, overflow: "hidden",
      }}>
        <AppBar product="Munify" user="Vice Mkansi" initials="VM" />
        <ModuleBar items={MODULES} active={active} onSelect={setActive} />

        <div id="munify-scroll" style={{ flex: 1, overflow: "auto", minHeight: 0, display: "flex", flexDirection: "column" }}>
          <ActiveView setActive={setActive} />
        </div>

        <StatusBar
          left={STATUS[active] || "Ready"}
          right={
            `${MUNICIPALITY.name} · ${MUNICIPALITY.demarcation}   |   ` +
            `${ENGAGEMENT.name}   |   mSCOA v${CHART_VERSION.version}   |   ` +
            `${store.stagesDone} of ${store.stages.length} stages`
          }
        />
      </div>
    </MunifyContext.Provider>
  );
}

export default function MunifyApp() {
  return (
    <>
      <GlobalStyles />
      <ToastProvider>
        <ShellInner />
      </ToastProvider>
    </>
  );
}
