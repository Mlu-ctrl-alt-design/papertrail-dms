// How WhatsApp opt-in is collected, and what the record of it looks like.
//
// Meta's rule is short and absolute: a business may not send a WhatsApp message
// to anyone who has not opted in. It does not say *where* the opt-in has to be
// collected — it may be on any channel — but it does say what the business must
// be able to show:
//
//   · the person's own action, not an assumption from employment;
//   · that the opt-in named WhatsApp specifically;
//   · that it named the business by the name they will see on the message;
//   · what they agreed to receive;
//   · when, and through which channel, it was given;
//   · and that opting out is as easy as opting in.
//
// So the console records six fields against every employee: status, source,
// timestamp, the wording version they saw, the channel it came in on, and the
// operator or system that captured it. That record is the defence if Meta or
// the Information Regulator asks — which is also what POPIA s.69 wants for
// direct marketing.
//
// Demo data. Nothing here contacts Meta or Twilio.

export const CONSENT_POLICY = {
  version: "NWPG-WA-OPTIN-2.1",
  effective: "01 March 2026",
  wording:
    "I agree that the North West Provincial Government may send me staff " +
    "communications on WhatsApp — payslips, operational notices and the monthly " +
    "newsletter — on the number I have given. I may reply STOP at any time to " +
    "stop receiving them.",
  retention: "Consent records are kept for the duration of employment plus five years.",
  lawfulBasis: "POPIA s.11(1)(a) — consent · s.69 for direct marketing",
};

// ─── Where an opt-in can come from ────────────────────────────────────────────
// Ordered by how much of the register each one actually moves. The first two
// are the ones that scale; the rest close the gap.
export const OPTIN_METHODS = [
  {
    id: "keyword",
    name: "WhatsApp keyword",
    tagline: "Employee sends JOIN to the provincial number",
    how:
      "The employee messages *JOIN* to +27 82 000 4812 from their own handset. " +
      "The console answers with the opt-in confirmation template and records the " +
      "consent the moment they tap *Yes, sign me up*.",
    why:
      "The strongest record there is: the opt-in arrives on WhatsApp itself, from " +
      "the number being opted in, so the number is verified by the act of sending.",
    collected: 2841,
    channel: "WhatsApp",
    effort: "No admin",
    live: true,
  },
  {
    id: "qr",
    name: "QR code and short link",
    tagline: "Poster, payslip footer, email signature",
    how:
      "A wa.me link behind a QR code opens WhatsApp with JOIN pre-typed. Printed on " +
      "the Garona Building noticeboards, the back of the September payslip and in the " +
      "Provincial Communications email signature.",
    why:
      "Reaches the staff who never open internal email. The payslip footer alone " +
      "brought in 612 opt-ins in one pay cycle.",
    collected: 1104,
    channel: "WhatsApp",
    effort: "Print once",
    live: true,
  },
  {
    id: "hr",
    name: "HR onboarding form",
    tagline: "Captured at appointment, with the signed pack",
    how:
      "A tick box and signature line on the appointment pack, naming WhatsApp and " +
      "the province. HR captures it on PERSAL and Ezra360 syncs it nightly.",
    why:
      "Every new appointment is covered from day one. It does not help with the " +
      "existing register, which is what the other methods are for.",
    collected: 548,
    channel: "Paper · HR",
    effort: "Per appointment",
    live: true,
  },
  {
    id: "ess",
    name: "ESS self-service portal",
    tagline: "Tick box on the employee profile",
    how:
      "A consent panel on the Ezra360 ESS profile page, with the same wording and a " +
      "visible opt-out switch. Changing it writes straight to the consent ledger.",
    why:
      "The only route that lets an employee change their mind without messaging " +
      "anyone — and the one the Information Regulator asks to see.",
    collected: 171,
    channel: "Web",
    effort: "No admin",
    live: true,
  },
  {
    id: "assisted",
    name: "Line-manager assisted",
    tagline: "For staff without a smartphone at work",
    how:
      "A manager reads the wording aloud, the employee signs the register, and the " +
      "manager captures it with their own PERSAL number against the record.",
    why:
      "Covers depot, clinic and roads staff who do not sit at a desk. Captured by a " +
      "named person, so it can be audited back to them.",
    collected: 96,
    channel: "Paper · manager",
    effort: "Per employee",
    live: true,
  },
  {
    id: "ussd",
    name: "USSD short code",
    tagline: "*134*4812# from any handset",
    how:
      "A zero-rated USSD string that records the opt-in without data or a smartphone. " +
      "Confirmed by SMS, then by WhatsApp once the employee next opens it.",
    why:
      "Specified but not yet commissioned — it needs a network agreement. Listed " +
      "here because it is the honest answer to “what about staff with no data?”.",
    collected: 0,
    channel: "USSD",
    effort: "Network agreement",
    live: false,
  },
];

export const totalCollected = OPTIN_METHODS.reduce((n, m) => n + m.collected, 0);

export const methodById = (id) => OPTIN_METHODS.find((m) => m.id === id) || OPTIN_METHODS[0];

// ─── What an employee is opting in to ─────────────────────────────────────────
// Consent is per purpose, not blanket. Opting out of the newsletter does not
// stop a payslip arriving, which is what employees actually want.
export const CONSENT_PURPOSES = [
  { id: "payroll", name: "Payslips and payroll notices", category: "UTILITY", separable: false, note: "Cannot be opted out of separately — it is a term of employment, delivered on the channel the employee chose." },
  { id: "notice", name: "Operational and emergency notices", category: "UTILITY", separable: false, note: "Closures, safety and service interruptions. Always sent." },
  { id: "newsletter", name: "Monthly newsletter", category: "MARKETING", separable: true, note: "Reply STOP, or untick on the ESS portal." },
  { id: "programme", name: "Staff programmes and invitations", category: "MARKETING", separable: true, note: "Reply STOP, or untick on the ESS portal." },
];

// ─── The opt-in conversation, beat by beat ────────────────────────────────────
// What actually happens on the handset when an employee sends JOIN. Each step
// is one message, with the rule it satisfies named against it.
export const OPTIN_SCRIPT = [
  {
    id: "join",
    from: "employee",
    body: "JOIN",
    caption: "The employee messages the provincial number",
    rule: "Their own action, from the number being opted in. This also opens a 24-hour service window, which is what lets the next message be sent at all.",
  },
  {
    id: "confirm",
    from: "business",
    template: "nwpg_optin_confirmation",
    body:
      "Dumelang {{name}}\n\n" +
      "You asked to receive North West Provincial Government staff messages on WhatsApp — payslips, operational notices and the monthly newsletter.\n\n" +
      "Tap *Yes, sign me up* to confirm. You can reply *STOP* at any time to opt out.",
    buttons: ["Yes, sign me up", "No thanks"],
    caption: "The console answers with the opt-in confirmation template",
    rule: "Names the business as it appears on the message, names WhatsApp, lists what they will receive, and states the opt-out in the same breath.",
  },
  {
    id: "yes",
    from: "employee",
    body: "Yes, sign me up",
    caption: "The employee taps the confirm button",
    rule: "The affirmative act. This tap — not the JOIN, and not the employment contract — is what the consent record is built on.",
  },
  {
    id: "recorded",
    from: "business",
    body:
      "Thank you {{name}} — you're signed up ✅\n\n" +
      "You'll receive your payslip, operational notices and the monthly newsletter on this number.\n\n" +
      "Reply *STOP* at any time to opt out of the newsletter, or update your preferences on the ESS portal.",
    caption: "Consent is written to the register and confirmed back",
    rule: "The record now carries status, source, timestamp, policy version, channel and captor. The employee has it in writing on their own handset too.",
  },
];

// ─── Opt-out ──────────────────────────────────────────────────────────────────
export const OPTOUT = {
  keywords: ["STOP", "UNSUBSCRIBE", "CANCEL", "END", "QUIT"],
  how:
    "Twilio intercepts the keyword before it reaches the console and stops every " +
    "further message on that number within seconds. Employee Connect writes the " +
    "opt-out back to the employee register in the same beat, so the next broadcast " +
    "never builds them into its audience.",
  resubscribe: "Replying START re-opts in, and is recorded as a fresh consent with its own timestamp.",
  honoured: "Within seconds, by the provider — not on the next sync.",
};

// Source label shown on a consent record.
export const SOURCE_LABEL = {
  keyword: "WhatsApp · JOIN keyword",
  qr: "WhatsApp · QR code",
  hr: "HR onboarding pack",
  ess: "ESS self-service portal",
  assisted: "Line manager, assisted",
  ussd: "USSD short code",
};
