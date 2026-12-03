// Content template registry and WhatsApp sender registration.
//
// Modelled on how Twilio actually runs WhatsApp, because that is the provider
// the province would buy through and the vocabulary its administrators will
// read in the console:
//
//   · A *message template* is a Content resource created in the Content
//     Template Builder. It has a Content SID (HX…), a friendly name in
//     snake_case, a language, a content type, and positional variables {{1}}.
//   · Content is authored freely. It cannot be *sent* on WhatsApp until it has
//     been submitted to Meta for approval in a category, and Meta has approved
//     it. Twilio holds the submission; Meta decides.
//   · Approved content is attached to a Messaging Service, which is bound to a
//     registered WhatsApp sender — the number plus its Meta Business Account.
//   · A sender carries a quality rating and a messaging limit tier, both set by
//     Meta from how recipients react. Low quality pauses templates.
//
// Everything below is demo data. No Twilio or Meta account is contacted.

// ─── Content types ────────────────────────────────────────────────────────────
// Twilio's content types, in the order the Builder lists them.
export const CONTENT_TYPES = [
  { id: "twilio/text", name: "Text", blurb: "Body text only, with variables.", supports: [] },
  { id: "twilio/media", name: "Media", blurb: "Body text plus a document, image or video header.", supports: ["media"] },
  { id: "twilio/call-to-action", name: "Call to action", blurb: "Body text plus URL or phone-number buttons.", supports: ["cta"] },
  { id: "twilio/quick-reply", name: "Quick reply", blurb: "Body text plus up to three reply buttons.", supports: ["buttons"] },
  { id: "twilio/list-picker", name: "List picker", blurb: "Body text plus a menu of up to ten options.", supports: ["list"] },
];

export const contentTypeById = (id) => CONTENT_TYPES.find((c) => c.id === id) || CONTENT_TYPES[0];

// ─── WhatsApp template categories ─────────────────────────────────────────────
// Meta's three categories. The category decides what the template may say and
// what it is charged at; getting it wrong is the single most common rejection.
export const CATEGORIES = [
  {
    id: "UTILITY",
    name: "Utility",
    blurb: "Follows up on something the employee already did, or is a transaction they expect — a payslip, a closure notice, a schedule change.",
    examples: "Payslip ready · Office closed today · Leave approved",
  },
  {
    id: "MARKETING",
    name: "Marketing",
    blurb: "Anything promotional, informational or newsletter-like. Must carry an opt-out line, and is the first category paused when quality drops.",
    examples: "Monthly newsletter · Wellness week invite · Bursary window open",
  },
  {
    id: "AUTHENTICATION",
    name: "Authentication",
    blurb: "One-time passcodes only. The body is fixed by Meta — you supply the code as a variable and nothing else.",
    examples: "ESS portal login code",
  },
];

export const categoryById = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];

// ─── Status vocabulary ────────────────────────────────────────────────────────
// Twilio shows the approval status Meta returned, per template per language.
export const TEMPLATE_STATUS = {
  draft:    { label: "Draft",        tone: "muted",   blurb: "Created in the Builder. Not submitted to Meta, so it cannot be sent on WhatsApp." },
  pending:  { label: "In review",    tone: "warning", blurb: "Submitted to Meta. Review usually returns within minutes, and may take up to 24 hours." },
  approved: { label: "Approved",     tone: "success", blurb: "Approved by Meta. May be sent to any opted-in employee at any time." },
  rejected: { label: "Rejected",     tone: "danger",  blurb: "Meta declined it. Edit the content and resubmit — rejections do not count against the sender." },
  paused:   { label: "Paused",       tone: "warning", blurb: "Meta paused the template after negative feedback. It resumes automatically, or after an appeal." },
  disabled: { label: "Disabled",     tone: "danger",  blurb: "Meta disabled the template permanently. It must be recreated under a new name." },
};

// Quality rating Meta assigns from recipient feedback over the last 7 days.
export const QUALITY = {
  high:   { label: "High",      tone: "success" },
  medium: { label: "Medium",    tone: "warning" },
  low:    { label: "Low",       tone: "danger" },
  none:   { label: "Not rated", tone: "muted" },
};

// ─── Identifiers ──────────────────────────────────────────────────────────────
// Twilio SIDs are a two-letter prefix plus 32 hex characters. Derived from the
// resource name so the same template always carries the same SID in the demo.
export function twilioSid(prefix, seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h ^ seed.charCodeAt(i)) >>> 0;
    h = (h * 16777619) >>> 0;
  }
  let hex = "";
  for (let i = 0; i < 4; i += 1) {
    h = (h * 1103515245 + 12345) >>> 0;
    hex += h.toString(16).padStart(8, "0");
  }
  return `${prefix}${hex.slice(0, 32)}`;
}

// ─── The registered WhatsApp sender ───────────────────────────────────────────
// What Twilio calls a WhatsApp sender: a phone number bound to a Meta WhatsApp
// Business Account, with a display name Meta has reviewed.
export const SENDER = {
  sid: twilioSid("XE", "nwpg-sender"),
  number: "+27 82 000 4812",
  displayName: "NW Provincial Government",
  about: "Official staff communications · North West Provincial Government",
  status: "online",
  registeredOn: "11 Mar 2026",
  quality: "high",
  tier: 100000,
  tierLabel: "Tier 3 · 100,000 business-initiated conversations per 24 hours",
  waba: { id: "1029384756102938", name: "North West Provincial Government" },
  business: { id: "884123098765432", name: "NWPG · Office of the Premier", verification: "verified" },
  messagingService: { sid: twilioSid("MG", "nwpg-messaging-service"), name: "NWPG Employee Connect" },
  profile: { category: "Public Service", email: "comms@nwpg.gov.za", website: "nwpg.gov.za" },
  twoStepPin: "set",
};

// The registration Twilio walks an administrator through, once per number.
// Shown as a record of what was done rather than as a wizard to re-run: the
// province registered this number in March and will not register it again.
export const SENDER_STEPS = [
  {
    id: "business",
    name: "Verify the business with Meta",
    detail: "Meta Business Manager verifies the legal entity against public records — for the province, the registered government entity and its domain.",
    done: "Verified 06 Mar 2026",
    owner: "Office of the Premier",
  },
  {
    id: "waba",
    name: "Create the WhatsApp Business Account",
    detail: "Twilio's Embedded Signup opens Meta in a window; the administrator signs in with the province's Business Manager and authorises Twilio against a new WABA.",
    done: `WABA ${SENDER.waba.id}`,
    owner: "Provincial Communications",
  },
  {
    id: "number",
    name: "Add and verify the number",
    detail: "The number must not be on consumer WhatsApp. Meta sends a one-time code by SMS or voice; a two-step verification PIN is set at the same time and is needed again to move the number.",
    done: `${SENDER.number} · PIN set`,
    owner: "Provincial Communications",
  },
  {
    id: "display",
    name: "Submit the display name",
    detail: "The name recipients see. Meta reviews it against the verified business name — an abbreviation or a department name is the usual rejection.",
    done: `“${SENDER.displayName}” approved 10 Mar 2026`,
    owner: "Provincial Communications",
  },
  {
    id: "service",
    name: "Attach to a Messaging Service",
    detail: "The sender joins a Twilio Messaging Service, which is what Employee Connect actually sends through. Fallback SMS sits on the same service, which is why a failed WhatsApp message can drop to SMS without a second integration.",
    done: SENDER.messagingService.name,
    owner: "Xiquel Group",
  },
  {
    id: "live",
    name: "Sender online",
    detail: "Meta assigns a messaging limit tier, raised automatically as volume and quality hold. The province started at 1,000 per day and reached 100,000 in six weeks.",
    done: SENDER.tierLabel,
    owner: "Meta",
  },
];

// ─── Registered content templates ─────────────────────────────────────────────
// `variables` are Twilio's positional {{1}}, {{2}} — the Builder takes a sample
// value for each, which is what Meta reviews the template against.
//
// `linksTo` ties a registry entry back to the broadcast composer's template, so
// the two screens are describing one object rather than two lists that happen
// to agree.
function tpl(t) {
  return { ...t, sid: twilioSid("HX", t.friendlyName), language: t.language || "en_ZA" };
}

export const CONTENT = [
  tpl({
    id: "ct-newsletter",
    friendlyName: "nwpg_newsletter_monthly",
    title: "Provincial Newsletter",
    type: "twilio/media",
    category: "MARKETING",
    status: "approved",
    quality: "high",
    linksTo: "tpl-newsletter",
    createdOn: "11 Aug 2026",
    submittedOn: "12 Aug 2026",
    decidedOn: "14 Aug 2026",
    sent30d: 4664,
    body:
      "Dumelang {{1}} 👋\n\n" +
      "The {{2}} edition of *Kgotla ya Rona*, the North West Provincial Government newsletter, is now available.\n\n" +
      "Tap the attachment below to read it. Reply *STOP* to opt out of newsletters.",
    variables: [
      { n: 1, label: "First name", sample: "Boitshepo", field: "first" },
      { n: 2, label: "Edition", sample: "September 2026", field: "—" },
    ],
    media: "NWPG-Newsletter-Sept-2026.pdf",
    buttons: [],
    note: "Carries the opt-out line Meta requires on every MARKETING template.",
  }),
  tpl({
    id: "ct-notice",
    friendlyName: "nwpg_operational_notice",
    title: "Office Closure Notice",
    type: "twilio/text",
    category: "UTILITY",
    status: "approved",
    quality: "high",
    linksTo: "tpl-closure",
    createdOn: "28 Jun 2026",
    submittedOn: "01 Jul 2026",
    decidedOn: "02 Jul 2026",
    sent30d: 942,
    body:
      "*OFFICE CLOSURE NOTICE*\n\n" +
      "Dumela {{1}}\n\n" +
      "{{2}} is *closed on {{3}}*, due to {{4}}.\n\n" +
      "Issued by the Office of the Premier · Provincial Communications.",
    variables: [
      { n: 1, label: "First name", sample: "Boitshepo", field: "first" },
      { n: 2, label: "Site", sample: "The Garona Building", field: "site" },
      { n: 3, label: "Date", sample: "15 September 2026", field: "—" },
      { n: 4, label: "Reason", sample: "a scheduled municipal water interruption", field: "—" },
    ],
    buttons: [],
    note: "UTILITY, because a closure follows from employment rather than promoting anything. Approved in under a day.",
  }),
  tpl({
    id: "ct-payslip",
    friendlyName: "ezra360_payslip_ready",
    title: "Payslip Distribution",
    type: "twilio/media",
    category: "UTILITY",
    status: "approved",
    quality: "high",
    linksTo: "tpl-payslip",
    createdOn: "17 Mar 2026",
    submittedOn: "18 Mar 2026",
    decidedOn: "19 Mar 2026",
    sent30d: 4651,
    body:
      "Dumelang {{1}}\n\n" +
      "Your payslip for *{{2}}* is ready.\n\n" +
      "PERSAL no: {{3}}\n" +
      "Pay date: {{4}}\n\n" +
      "The document is password protected — use your ID number to open it.",
    variables: [
      { n: 1, label: "First name", sample: "Boitshepo", field: "first" },
      { n: 2, label: "Pay period", sample: "September 2026", field: "—" },
      { n: 3, label: "PERSAL number", sample: "12345678", field: "persal" },
      { n: 4, label: "Pay date", sample: "25 September 2026", field: "—" },
    ],
    media: "Payslip-Sept-2026.pdf",
    buttons: [],
    note: "Already in production on Ezra360 Payroll — the same Content SID, sent by the payroll run rather than by hand.",
  }),
  tpl({
    id: "ct-optin",
    friendlyName: "nwpg_optin_confirmation",
    title: "Opt-in Confirmation",
    type: "twilio/quick-reply",
    category: "UTILITY",
    status: "approved",
    quality: "high",
    linksTo: null,
    createdOn: "02 Mar 2026",
    submittedOn: "02 Mar 2026",
    decidedOn: "03 Mar 2026",
    sent30d: 214,
    body:
      "Dumelang {{1}}\n\n" +
      "You asked to receive North West Provincial Government staff messages on WhatsApp — payslips, operational notices and the monthly newsletter.\n\n" +
      "Tap *Yes, sign me up* to confirm. You can reply *STOP* at any time to opt out.",
    variables: [{ n: 1, label: "First name", sample: "Boitshepo", field: "first" }],
    buttons: [
      { type: "quick-reply", text: "Yes, sign me up" },
      { type: "quick-reply", text: "No thanks" },
    ],
    note: "The template the opt-in flow sends. The employee's reply is what records consent — and it opens a 24-hour window at the same time.",
  }),
  tpl({
    id: "ct-ess",
    friendlyName: "nwpg_ess_login_code",
    title: "ESS Login Code",
    type: "twilio/text",
    category: "AUTHENTICATION",
    status: "approved",
    quality: "medium",
    linksTo: null,
    createdOn: "04 May 2026",
    submittedOn: "04 May 2026",
    decidedOn: "04 May 2026",
    sent30d: 1877,
    body: "{{1}} is your verification code. For your security, do not share this code.",
    variables: [{ n: 1, label: "One-time code", sample: "472 891", field: "—" }],
    buttons: [{ type: "copy-code", text: "Copy code" }],
    note: "AUTHENTICATION bodies are fixed by Meta — you supply the code and nothing else. Quality dipped to Medium in August after a batch went out at 02:00.",
  }),
  tpl({
    id: "ct-wellness",
    friendlyName: "nwpg_staff_programme",
    title: "Staff Programme Invite",
    type: "twilio/call-to-action",
    category: "MARKETING",
    status: "paused",
    quality: "low",
    linksTo: null,
    createdOn: "20 Jul 2026",
    submittedOn: "21 Jul 2026",
    decidedOn: "21 Jul 2026",
    pausedOn: "29 Aug 2026",
    resumesOn: "Resumes automatically after 3 hours of no further blocks",
    sent30d: 126,
    body:
      "Dumelang {{1}}\n\n" +
      "Registration for *{{2}}* is now open. Spaces are limited.\n\n" +
      "Reply *STOP* to opt out of staff programme invitations.",
    variables: [
      { n: 1, label: "First name", sample: "Boitshepo", field: "first" },
      { n: 2, label: "Programme", sample: "Employee Wellness Week", field: "—" },
    ],
    buttons: [{ type: "url", text: "Register", url: "nwpg.gov.za/wellness" }],
    note: "Paused by Meta after block reports from recipients. Marketing templates are always the first to be paused — which is the argument for sending fewer of them.",
  }),
  tpl({
    id: "ct-survey",
    friendlyName: "nwpg_staff_survey",
    title: "Staff Survey Invitation",
    type: "twilio/call-to-action",
    category: "UTILITY",
    status: "rejected",
    quality: "none",
    linksTo: null,
    createdOn: "26 Aug 2026",
    submittedOn: "26 Aug 2026",
    decidedOn: "26 Aug 2026",
    rejection: {
      code: "INCORRECT_CATEGORY",
      text: "Submitted as UTILITY, but the content invites participation rather than following up on an action the recipient took. Resubmit as MARKETING.",
    },
    sent30d: 0,
    body:
      "Dumelang {{1}}\n\n" +
      "Help us shape the 2027 workplace plan — the staff survey takes four minutes and closes on {{2}}.",
    variables: [
      { n: 1, label: "First name", sample: "Boitshepo", field: "first" },
      { n: 2, label: "Closing date", sample: "30 September 2026", field: "—" },
    ],
    buttons: [{ type: "url", text: "Open the survey", url: "nwpg.gov.za/survey" }],
    note: "The most common rejection there is, and the reason the category picker in this console explains itself.",
  }),
  tpl({
    id: "ct-leave",
    friendlyName: "nwpg_leave_approved",
    title: "Leave Approval",
    type: "twilio/text",
    category: "UTILITY",
    status: "draft",
    quality: "none",
    linksTo: null,
    createdOn: "02 Sept 2026",
    sent30d: 0,
    body:
      "Dumelang {{1}}\n\n" +
      "Your leave request for *{{2}} to {{3}}* has been approved by {{4}}.\n\n" +
      "Your remaining balance is {{5}} days.",
    variables: [
      { n: 1, label: "First name", sample: "Boitshepo", field: "first" },
      { n: 2, label: "From", sample: "12 October 2026", field: "—" },
      { n: 3, label: "To", sample: "16 October 2026", field: "—" },
      { n: 4, label: "Line manager", sample: "Mlu Manda", field: "lineManager" },
      { n: 5, label: "Balance", sample: "11", field: "—" },
    ],
    buttons: [],
    note: "Authored but never submitted. Drafts can be sent on SMS and email today — WhatsApp is the channel that needs the approval.",
  }),
];

// Only approved content may be sent on WhatsApp outside the 24-hour window.
export const isSendable = (c) => c.status === "approved";

export const contentById = (id) => CONTENT.find((c) => c.id === id) || null;
export const contentFor = (templateId) => CONTENT.find((c) => c.linksTo === templateId) || null;

// Rejections Meta actually returns, offered as the outcome when a submission is
// reviewed in the demo. Keyed by the mistake they catch.
export const REJECTION_RULES = [
  {
    id: "INCORRECT_CATEGORY",
    test: (d) => d.category === "UTILITY" && /newsletter|invit|survey|register|join us|promotion/i.test(d.body),
    text: "Submitted as UTILITY, but the content promotes or invites rather than following up on an action the recipient took. Resubmit as MARKETING.",
  },
  {
    id: "MISSING_OPT_OUT",
    test: (d) => d.category === "MARKETING" && !/stop/i.test(d.body),
    text: "MARKETING templates must tell the recipient how to opt out. Add an opt-out line, such as “Reply STOP to opt out”.",
  },
  {
    id: "INVALID_FORMAT",
    test: (d) => /\{\{\s*\d+\s*\}\}\s*$/.test(d.body.trim()) || /^\s*\{\{\s*\d+\s*\}\}/.test(d.body),
    text: "A template may not begin or end with a variable — Meta cannot review content it cannot see. Put wording around it.",
  },
  {
    id: "AUTHENTICATION_CONTENT",
    test: (d) => d.category === "AUTHENTICATION" && !/code/i.test(d.body),
    text: "AUTHENTICATION templates may only deliver a one-time code. Move this content to UTILITY or MARKETING.",
  },
];

// What Meta would return for a submission. Returns null when it would approve.
export const reviewSubmission = (draft) =>
  REJECTION_RULES.find((r) => r.test(draft)) || null;
