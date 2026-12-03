# Ezra360 Financials — what was built

**Purpose of this document:** a description of the delivered module in domain terms, laid
out so it can be compared concept-for-concept against another accounting system —
specifically ERPNext's Accounting module. It is deliberately written in the vocabulary of
double-entry bookkeeping rather than in the vocabulary of this codebase, so that the
comparison is about *accounting* rather than about React.

**Status:** merged to `main` as PR #16, plus PR #17 (open) splitting the period-end runs.
A guided-walkthrough feature is built but paused and uncommitted; it is out of scope here.

**Scale:** ~9,650 lines under `src/finance/`, 464 seeded journals, 91 integrity assertions.
No backend, no database — everything is computed in the browser from an in-memory ledger.

---

## 1. The one architectural claim

> There is one ledger, and nothing else holds a number.

Every figure the system displays — an asset's net book value, a prepaid balance, a line of
the balance sheet, a drill-down level, a trial balance — is computed on demand from the
array of posted journal lines. Nothing is stored as a running total and nothing is rolled
forward by a process.

This is the main thing to test the comparison against, because it is a design choice with
consequences rather than a feature. It is why:

- opening balance + movement = closing balance is arithmetic, not a reconciliation;
- the asset register total and the balance sheet PPE line cannot disagree;
- the cash flow statement cannot drift from the bank balances;
- a drill-down always lands on real journals.

**For the comparison:** ERPNext stores GL Entries and also maintains derived state in
several places (`Account.balance` is computed, but Asset carries `value_after_depreciation`,
and there are Period Closing Vouchers that write balances forward). Worth establishing
where ERPNext materialises and where it computes, and what it costs it.

---

## 2. Domain model — the nouns

### 2.1 Account

31 accounts. Each carries:

| Attribute | Values | Used for |
|---|---|---|
| Code | 4 digits, blocked by type | Identity and ordering |
| Type | asset (12), liability (3), equity (2), income (3), cost of sales (1), expense (10) | Which statement it appears on; whether it carries forward across financial years |
| Normal side | derived from type, overridable | Presentation (Dr/Cr), not posting |
| Contra flag | accumulated depreciation only | So a credit balance on an asset account reads as a credit rather than a negative asset |
| Cash-flow classification | cash · operating · investing · financing | **The cash flow statement is derived from this**, not hand-built |
| Group | revenue, opex, ppe-cost, ppe-accum, prepayments, intercompany, … | Statement grouping |

The cash-flow classification is the unusual one: every non-cash account belongs to exactly
one line of the cash flow statement, which is asserted in the integrity script. Because all
account movements sum to zero, the movement on cash is then the arithmetic opposite of
everything else, and the statement ties by construction.

**For the comparison:** ERPNext's `Account` has `root_type` (Asset/Liability/Equity/
Income/Expense) and `account_type` (Bank, Cash, Receivable, Payable, Fixed Asset,
Depreciation, Stock, …), plus `is_group` for a true tree. We have a flat list with a group
*field*; ERPNext has a real nested-set hierarchy. **Likely a genuine gap on our side.**

### 2.2 Company and branch

Three companies, five branches. Branch is a **dimension on every journal line**, not a
separate ledger. Every journal must balance within a single company *and* branch, which is
what allows a balance sheet to be produced at branch level rather than only at company
level. A transaction crossing companies is posted as two journals joined through
intercompany receivable/payable accounts.

**For the comparison:** ERPNext has `Company` (a tree, with consolidated financial
statements) and `Cost Center` plus user-defined `Accounting Dimension`s. Our "branch" is
closest to a Cost Center or a dimension. The interesting question is whether ERPNext
*enforces* per-dimension balancing — I believe it does not, which would mean it cannot
produce a balanced balance sheet per cost centre without a balancing dimension setup.
**Worth verifying; it is our strongest differentiator if true.**

### 2.3 Journal and journal line

```
Journal   { id, ref, date, memo, source{type,id,period?}, batch?, mappingId, lines[] }
Line      { account, debit, credit, company, branch, counterparty?, fx?, rule }
```

- Amounts are **integers** in base-currency minor units. No floats anywhere in money.
- `source` points at the document that caused the journal (asset, invoice, payment,
  deferral) — this is what makes drill-down terminate somewhere real.
- `counterparty` tags an intercompany line; the Eliminations column is derived from it.
- `fx` carries the foreign currency, amount and rate on the line.
- `mappingId` and `rule` record *which configuration* posted the journal and each line.

**For the comparison:** ERPNext splits this into `Journal Entry` (manual) and `GL Entry`
(the actual ledger, written by every submittable document). We have one journal type for
both. ERPNext's GL Entry has `against_voucher` / `voucher_type` / `voucher_no`, which is
the same idea as our `source`.

### 2.4 Ledger Entry Mapping — the configuration layer

Modelled directly on the Ezra360 ERP record (Module · Post To · Entity (Transaction Type) ·
Transaction Type · Sale Type · Condition · Ezra QL), over a **GL Mapping Rule** grid:

| Column | Meaning |
|---|---|
| Name | The rule, recorded on every line it posts |
| MappingLocationId | Where on the document the line comes from |
| Entry Type | Debit / Credit, or *signed* — posts either way depending on the sign |
| Account Id | A fixed account |
| Account Field Id | A **field on the document** that names the account, resolved at posting time |
| Data Field | The field the amount is read from |

15 mappings across 10 modules. **Every journal in the system is built from these rules** by
`applyMapping()`; nothing in the code decides on its own what to debit. Three behaviours the
grid carries:

- **A condition selecting between two mappings.** `AP-INV-STD` and `AP-INV-DEF` are the same
  document and the same two-line grid; `IsDeferred` and one account field are the entire
  difference between an expense and a prepayment.
- **A signed rule.** The realised exchange difference posts as a debit on a loss, a credit
  on a gain, and is omitted entirely when nil — one rule, three outcomes.
- **An open-ended mapping.** Opening balances take their lines from the opening trial
  balance, so that mapping has no grid.

**For the comparison — this is the most interesting axis.** ERPNext does *not* have a
configurable posting-rules doctype. Each submittable document implements `get_gl_entries()`
in Python, and the accounts come from a mixture of Company defaults, Item Defaults, Account
Settings and per-document fields. Changing what a Purchase Invoice posts to means either
changing those defaults or writing a custom app. **If that is right, Ezra360's mapping layer
is a structural difference, not a feature difference** — and it is the thing most worth
establishing with certainty before any claim is made to a client.

### 2.5 Fixed asset and asset category

```
Asset     { id, tag, name, categoryId, company, branch, cost, residual,
            lifeMonths, method, inService, fundedBy }
Category  { method, lifeMonths, residual, costAccount, accumAccount, expenseAccount }
```

The category supplies the method, the life and all three accounts — so capitalising an asset
asks for a description, a cost, a date and a category, and works the rest out. Accumulated
depreciation and NBV are read back from the journals the asset produced, filtered by
`source.id`, not stored on the record.

Depreciation is straight line, monthly, starting in the month of entry into service, with
the final period absorbing rounding so the schedule sums exactly to cost less residual.

**For the comparison:** ERPNext's `Asset` + `Asset Category` is a close analogue, and
ERPNext is richer — multiple depreciation methods (Straight Line, Double Declining, Written
Down Value, Manual), `Asset Depreciation Schedule` as a stored child table, asset movement,
asset repair, capitalisation from Purchase Receipt, disposal with gain/loss, and Finance
Books for parallel tax vs accounting depreciation. **We have one method and no disposal.
This is a real gap and should be stated as one.**

### 2.6 Deferred expense

```
Deferral  { id, invoiceId, supplier, description, company, branch, total,
            invoiceDate, coverStart, coverEnd, prepaidAccount, expenseAccount }
```

A supplier invoice with a deferral flag and two dates. On capture, the cost debits the
prepaid account rather than the expense account — nothing reaches the income statement.
The schedule is straight line by month across the cover period inclusive, last period
absorbing rounding. Remaining prepaid balance is read back from the ledger.

**For the comparison:** ERPNext handles this on the Purchase Invoice *item* —
`enable_deferred_expense`, `deferred_expense_account`, `service_start_date`,
`service_end_date` — and a scheduled background job (`process_deferred_accounting`) posts
the periodic journals. Conceptually very close. Differences to check: ERPNext defers
per *item line*, we defer per *invoice*; ERPNext's job is time-triggered, ours is a
user-invoked run.

### 2.7 Supplier invoice, payment and exchange rate

- Invoices carry a currency, an invoice-date rate and a base amount. Outstanding is derived
  from the ledger, in both the foreign currency and base.
- A payment relieves payables at the **invoice** rate, moves cash at the **payment** rate,
  and posts the difference to realised FX gain/loss. Partial payments work; the rate is
  pre-filled from a rate table by date and is editable.
- A rate table (date · pair · rate · source) is the single source of rates.

**For the comparison:** ERPNext has `Purchase Invoice`, `Payment Entry` (with its own
exchange-rate handling and "Exchange Gain/Loss" accounts) and `Currency Exchange`.
Behaviourally equivalent for the realised case. ERPNext additionally has the
**Exchange Rate Revaluation** doctype for unrealised revaluation of open foreign balances,
which **we do not have**.

### 2.8 Period

Books are closed to a month end; the next month is the open period. Closing is its own act
that posts nothing and refuses while either period-end run still has something outstanding.

**For the comparison:** ERPNext has `Fiscal Year`, `Accounting Period` (which can block
specific document types) and `Period Closing Voucher` (which *does* post — it closes P&L
balances to retained earnings). We never post a closing entry: the balance sheet computes
"profit for the year to date" from the P&L accounts directly, and retained earnings carries
only the prior-year brought-forward balance. **A real difference in approach worth
understanding — ours avoids a year-end process but means P&L accounts are never zeroed.**

---

## 3. Processes — the verbs

| Process | Trigger | Produces | Idempotent? |
|---|---|---|---|
| Capitalise an asset | User, from Fixed Assets | 1 journal (Dr cost / Cr bank or payables) + a generated schedule | n/a |
| Capture a supplier invoice | User, from Payables or Deferred Expenses | 1 journal; a deferral record if the flag is set | n/a |
| Pay an invoice | User, from the invoice | 1 journal of 2–3 lines, with live FX preview before posting | n/a |
| **Depreciation run** | User, from Fixed Assets or Period Close | 1 journal **per asset**, so each balances in its own branch | Yes — an asset already posted for the period is not due |
| **Amortisation run** | User, from Deferred Expenses or Period Close | 1 journal **per deferral** | Yes |
| Close the period | User, from Period Close | **Nothing.** Advances the open period | Refuses if either run is outstanding |

The three period-end acts are deliberately separate: the runs belong to their modules, and
closing only locks. "Run all and close" does the three in order for convenience.

Every run shows a **review step** listing every line it will post — the subject, which
charge of how many, the amount, the total, the date and the mapping behind it — before
anything is posted.

**For the comparison:** ERPNext's depreciation is a scheduled background job
(`post_depreciation_entries`) rather than a user-invoked run with a review step, and its
deferred accounting likewise. Ours is explicitly presenter/user-driven. Which is better is a
real product question, not a capability one — ERPNext's is more "set and forget", ours is
more auditable at the moment of posting.

---

## 4. Reporting

| Report | Scope | Period | Notes |
|---|---|---|---|
| Profit & loss | Group / company / branch | Month, YTD, custom range | Comparative column |
| Balance sheet | same | As at any month end | **Balanced indicator is a live difference of the two totals**, not a label |
| Cash flow (indirect) | same | Month, YTD, custom | Derived from the per-account cash-flow classification; closing cash = balance sheet cash |
| Consolidated P&L / BS / CF | Column per company + **Eliminations** + Group | same | Eliminations derived from counterparty tags |
| Branch view | Column per branch + company total | same | Branches sum to the company |
| General ledger | any scope | any period | Opening · debits · credits · closing per account |
| Account listing | any scope | any period | Running balance, plus the **rule** that posted each line |
| Trial balance | any scope | as at | Live difference |
| Journal register | any scope | — | Searchable, filterable by source and mapping |

Statements are defined as **row specifications** — label, accounts, direction — run against
the ledger for a scope and period, with subtotals as *expressions over other rows*. A
consolidation column is the same specification run against a different scope. Because every
expression is linear, `Group = Σ companies + Eliminations` holds on subtotal rows for free.

**Drill-down:** any figure → by company → by branch → by account → ledger lines → journal →
source document, with a breadcrumb, each level summing to the one above, and a source
document at the end of every path.

**For the comparison:** ERPNext has General Ledger, Trial Balance, Balance Sheet, Profit and
Loss, Cash Flow and Consolidated Financial Statement reports. The structural questions are
(a) whether ERPNext's consolidated statement derives eliminations or requires manual
elimination entries, and (b) how deep its drill-down goes from a statement line.

---

## 5. Correctness — how the claims are backed

`npm run check:finance` builds the seed, replays the whole demo script and asserts after
**every** step. 91 assertions, no test framework, no dependency. The invariants:

1. Every journal balances — and balances within each company and branch.
2. Trial balance nets to nil for the group, each company and each branch.
3. Assets = liabilities + equity, for every scope and date.
4. Cash flow net movement = change in bank balances; closing cash = balance sheet cash.
5. Group = companies + eliminations on every report row; branches sum to the company.
6. Asset register NBV = balance sheet PPE; deferrals remaining = Prepayments.
7. Every figure in the scripted dataset, exactly.
8. Each drill level sums to the level below, sampled across 20+ cells.
9. The seed is deterministic — two builds produce byte-identical ledgers.
10. Every journal names the mapping that posted it; every line names a rule that exists in
    that mapping; and the account and side in the ledger are the ones the rule asked for.
11. Opening + movement = closing for every account and scope.
12. The period-end runs are idempotent and order-independent, and a period with outstanding
    charges refuses to close.

**For the comparison:** this is a prototype-scale substitute for ERPNext's test suite. Not
comparable in coverage; possibly comparable in *what it chooses to assert*.

---

## 6. Concept map — Ezra360 Financials ↔ ERPNext

> ⚠️ **The ERPNext column is written from memory and has not been verified against the
> source or the documentation.** Treat it as a starting hypothesis for your analysis, not as
> a finding. The items marked **verify** are the ones where being wrong would change a
> conclusion.

| This module | Likely ERPNext equivalent | Confidence |
|---|---|---|
| Account (flat, typed, cash-flow classified) | `Account` (nested set, `root_type` + `account_type`) | High |
| Account type | `root_type`, plus `account_type` for behaviour | High |
| Company | `Company` (tree) | High |
| Branch (dimension, enforced balancing) | `Cost Center` / `Accounting Dimension` — **but balancing enforcement is the open question** | **Verify** |
| Journal + lines | `Journal Entry` (manual) and `GL Entry` (all documents) | High |
| `source` on a journal | `voucher_type` / `voucher_no` / `against_voucher` | High |
| **Ledger Entry Mapping + GL Mapping Rule** | **No direct equivalent — posting logic is in each doctype's `get_gl_entries()`** | **Verify — this is the key claim** |
| Asset, Asset Category | `Asset`, `Asset Category` | High |
| Depreciation schedule | `Asset Depreciation Schedule` (stored child table) | Medium |
| Depreciation run | Scheduled job `post_depreciation_entries` | Medium |
| Deferred expense | Purchase Invoice item flags + `process_deferred_accounting` job | Medium |
| Supplier invoice | `Purchase Invoice` | High |
| Payment with realised FX | `Payment Entry` + exchange gain/loss account | High |
| Exchange rate table | `Currency Exchange` | High |
| — (we have none) | `Exchange Rate Revaluation` (unrealised) | Medium |
| Period close (posts nothing) | `Accounting Period` + `Period Closing Voucher` (**posts**) | **Verify** |
| Consolidated statements with derived eliminations | `Consolidated Financial Statement` — **elimination mechanism unknown** | **Verify** |
| Fiscal year | `Fiscal Year` | High |
| — (we have none) | `Finance Book` (parallel books) | Medium |

---

## 7. Deliberately absent

Stated plainly so the comparison does not have to discover them:

- No account hierarchy (flat list with a grouping field).
- One depreciation method (straight line). No reducing balance, no disposal, no revaluation,
  no asset movement or repair.
- No unrealised FX revaluation of open foreign balances.
- No VAT or any tax treatment — removed from the demo dataset on purpose so every worked
  number is clean.
- No receivables-side multi-currency (the mirror of the payables case).
- No budgets, no inventory, no payroll posting beyond a single salaries journal, no bank
  reconciliation.
- No year-end closing entry; P&L accounts are never zeroed.
- No persistence, no users, no permissions, no audit log beyond the journals themselves.
- Mapping rules are read-only in the UI (they are live configuration, but not editable).

---

## 8. What the comparison should try to answer

1. **Is the mapping layer genuinely differentiated?** If ERPNext really does hardcode posting
   logic per doctype, then a configurable mapping grid is an architectural advantage worth
   leading with. If it has an equivalent we have missed, the claim must be dropped.
2. **Does ERPNext enforce balancing per dimension?** If not, our per-branch balanced balance
   sheet is a real capability difference.
3. **How does ERPNext consolidate and eliminate?** Derived from party/counterparty tagging,
   or manual elimination journals?
4. **How deep is ERPNext's drill-down from a statement line?** Ours is report → company →
   branch → account → line → journal → document, in four clicks.
5. **Where does ERPNext materialise balances, and what does it buy?** Ours computes
   everything; at real volumes that trade reverses, and knowing where ERPNext draws the line
   is useful.
6. **Which of section 7's absences actually matter** for the opportunities in front of us,
   and which are fine to leave out of a prototype.

---

## 9. Source

| Thing | Where |
|---|---|
| Engine (pure, no React) | `src/finance/engine/` — `ledger`, `coa`, `mapping`, `assets`, `deferrals`, `fx`, `reports`, `drill`, `actions` |
| Ledger entry mappings | `src/finance/engine/mapping.js` |
| Chart of accounts | `src/finance/engine/coa.js` |
| Seed data | `src/finance/seed/` — `scripted.js` (hand-written figures), `generate.js` (seeded background) |
| Integrity script | `src/finance/check.mjs` — `npm run check:finance` |
| Screens | `src/finance/views/` |
| Original demo brief | `docs/PRD-ezra360-finance-demo-hugamara.md` |
| Presenter script | `docs/DEMO-SCRIPT-hugamara.md` |
