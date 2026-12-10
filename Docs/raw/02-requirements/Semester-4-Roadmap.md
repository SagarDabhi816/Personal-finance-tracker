# Semester 4 Roadmap

# Semester 4 Roadmap — Proposed Future Enhancements

## Personal Finance Management and Planning System

| Item                             | Detail                                                                        |
| -------------------------------- | ----------------------------------------------------------------------------- |
| Document                         | `raw/02-requirements/Semester-4-Roadmap.md`                                   |
| Version / status                 | 1.1 — Aligned with approved decisions DEC-01 to DEC-15 (still proposals only) |
| Date                             | 20 November 2026                                                              |
| Related documents                | [SRS.md](./SRS.md), [Semester-3-Features.md](./Semester-3-Features.md)        |
| Foundation documents (read-only) | Annexure I ¶4, Project Overview v1.0 §§7.2, 14                                |

---

## 1. Status of This Document

> **Every item in this document is a _proposed future enhancement_. None is a confirmed commitment, none is implemented, and none is part of the Semester 3 scope.**

The final Semester 4 scope will be chosen after Semester 3 is stable, taking into account academic requirements, available time, technical feasibility and user value (Overview §14.7). Priorities and sequences below are suggestions for discussion only. No item is guaranteed to be built.

Annexure I ¶4 states that the project "establishes a foundation for future financial planning capabilities", including affordability evaluation based on income, existing expenses, loan repayments, estimated maintenance costs and recurring commitments. This roadmap is consistent with that sentence and does not widen Semester 3.

**Manual-entry-only principle.** All proposals preserve the manual-entry nature of the system. Nothing here assumes a real bank, UPI, card or payment-gateway connection. Even the proposed bank-statement import (S4-D3) would be a user-uploaded file, never an automatic bank connection. Planning outputs are estimates from user-provided data, not financial advice.

**Identifiers and terms.** Items use `S4-xx` identifiers. `SRS`, `UD`, `OOS` and `FR` references point to [SRS.md](./SRS.md). Terminology matches the other two documents: Parent Account, Linked Payment Method, Credit Card Outstanding Due, Borrowing, Recorded Balance.

---

## 2. Semester 3 Foundation That This Roadmap Builds On

| Semester 3 capability                                                                                                                | Why it matters for Semester 4                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parent Accounts and Linked Payment Methods (FR-008–FR-023)                                                                           | Enables per-account and per-method reporting and planning; keeps payment method separate from account so reports don't double-count.                     |
| Credit Card Outstanding Dues and bill payments (FR-024–FR-028)                                                                       | Existing liabilities that planning features must account for; basis for enhanced credit-card tracking.                                                   |
| Income and expense transactions with date, time, category, account and method (FR-029–FR-039)                                        | Core dataset for search, analytics, budgets, recurring detection and affordability estimates.                                                            |
| Borrowings and repayments (FR-047–FR-055)                                                                                            | Existing repayment commitments for planning; basis for lending (the mirror-image feature).                                                               |
| Transfers (FR-040–FR-046)                                                                                                            | Must stay excluded from income/expense analytics.                                                                                                        |
| Deposits (FR-068–FR-071)                                                                                                             | Must stay excluded from income/expense analytics; their source (Friend, Cash deposit to bank, Unknown) is available for reporting.                       |
| Unified transaction record and calculated balances (DEC-01, DEC-02; [Database-Design.md](../03-technical-design/Database-Design.md)) | New transaction types (for example lending) and new fields (for example credit-card billing details) extend the existing design instead of replacing it. |
| Monthly summaries (FR-059)                                                                                                           | Starting point for cycle-based and trend reporting.                                                                                                      |
| Per-user data isolation (FR-007, SEC-003)                                                                                            | Applies to every new feature.                                                                                                                            |

**Semester 3 design points that make later work easier.** None of these adds scope; they only guide design:

- Keep financial calculation rules in one place (NFR-009, FIN-012) so new reports reuse them.
- Store date and time consistently in UTC (DEC-14) so custom cycles can be added later.
- Keep transaction types distinct (FR-061) so analytics can include or exclude them correctly.
- Keep liabilities (Borrowings and Credit Card dues) queryable by user so planning can read them.

---

## 3. Roadmap Overview

| Category                                   | Items                                                                                                                                         | Core idea                                                      |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| **A. Financial Planning**                  | S4-A1 Purchase Affordability Planner; S4-A2 Loan and EMI Planner; S4-A3 Financial Projections and Forecasting                                 | Move from record-keeping to forward-looking estimates.         |
| **B. Budgeting and Recurring Commitments** | S4-B1 Budget Management and Alerts; S4-B2 Recurring Transactions and Bill Management                                                          | Plan and anticipate regular money flows.                       |
| **C. Search, Statements and Analytics**    | S4-C1 Advanced Search and Filtering; S4-C2 Daily Statements and Timelines; S4-C3 Advanced Charts and Analytics; S4-C4 Custom Financial Cycles | Make history easier to explore and understand.                 |
| **D. Data Portability**                    | S4-D1 CSV Export; S4-D2 Backup and Restore; S4-D3 Bank Statement CSV Import                                                                   | Move data in and out safely, without any live bank connection. |
| **E. Liabilities and Receivables**         | S4-E1 Money Lending and Recovery Tracking; S4-E2 Enhanced Liability and Credit-Card Tracking                                                  | Round out the picture of what the user owes and is owed.       |

---

## 4. Proposed Enhancements in Detail

Priority is a **potential** rating (High / Medium / Low) reflecting value and fit with Annexure I, and complexity is an effort estimate. Both are for discussion only.

### Category A — Financial Planning

#### S4-A1 Purchase Affordability Planner _(proposed)_

| Aspect                                     | Description                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**                            | The user enters a planned purchase and sees an estimated impact on monthly finances. Example: a vehicle or appliance purchase.                                                                                                                                                                                                                                                   |
| **Possible inputs**                        | Purchase price; down payment; proposed loan amount; interest rate and tenure; estimated monthly running or maintenance costs; monthly income and existing commitments, which can be drawn from recorded data and edited by the user.                                                                                                                                             |
| **Possible outputs**                       | Estimated EMI; estimated monthly cost of ownership; estimated remaining monthly amount after existing commitments and the planned purchase; a simple affordability indication under clearly stated assumptions.                                                                                                                                                                  |
| **Expected benefit**                       | Directly realises the planning direction in Annexure I ¶4; helps users judge a major purchase before committing.                                                                                                                                                                                                                                                                 |
| **Dependencies on Semester 3**             | Income and expense history (FR-029–FR-038); Borrowing outstanding and repayments (FR-047–FR-055); Credit Card Outstanding Dues (FR-024–FR-025); Recorded Balances (FR-011).                                                                                                                                                                                                      |
| **Dependencies on other Semester 4 items** | S4-A2 (EMI calculation) — strong; S4-B2 (recurring commitments) — helpful; S4-C4 (financial cycles) — helpful.                                                                                                                                                                                                                                                                   |
| **Potential priority**                     | High                                                                                                                                                                                                                                                                                                                                                                             |
| **Complexity**                             | Medium–High                                                                                                                                                                                                                                                                                                                                                                      |
| **Risks / considerations**                 | Results are estimates, not financial advice or a loan-approval guarantee, and the planner must say so. The affordability rule and its assumptions need careful definition. Existing commitments detected from recorded data may be incomplete. Whether credit-card dues and borrowings count as commitments needs a decision (builds on the deferred dashboard question UD-012). |

#### S4-A2 Loan and EMI Planner _(proposed)_

| Aspect                          | Description                                                                                                                                                                                         |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**                 | The user enters principal, interest rate and tenure to see an estimated EMI, total interest and total repayment, and can compare scenarios. A manually entered repayment commitment can be tracked. |
| **Expected benefit**            | Useful on its own, and the calculation foundation for S4-A1.                                                                                                                                        |
| **Dependencies on Semester 3**  | Minimal for the calculator; tracking commitments uses the existing liability concepts.                                                                                                              |
| **Dependencies on other items** | None for the calculator; feeds S4-A1 and S4-A3.                                                                                                                                                     |
| **Potential priority**          | High                                                                                                                                                                                                |
| **Complexity**                  | Low–Medium                                                                                                                                                                                          |
| **Risks / considerations**      | Rounding and compounding conventions must be defined and tested. Distinguish this planner from Semester 3 Borrowings, which are money borrowed from a person, not an interest-bearing loan.         |

#### S4-A3 Financial Projections and Forecasting _(proposed)_

| Aspect                          | Description                                                                                                            |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Description**                 | Estimates of future balances or expenses based on recorded history and known commitments.                              |
| **Expected benefit**            | Helps users anticipate shortfalls.                                                                                     |
| **Dependencies on Semester 3**  | A meaningful volume of accurate history.                                                                               |
| **Dependencies on other items** | S4-B2 (recurring items), S4-C4 (cycles), S4-A2 (loan schedules).                                                       |
| **Potential priority**          | Low                                                                                                                    |
| **Complexity**                  | High                                                                                                                   |
| **Risks / considerations**      | Forecasts can mislead if history is sparse or incomplete. Must be presented as estimates with their assumptions shown. |

### Category B — Budgeting and Recurring Commitments

#### S4-B1 Budget Management and Budget Alerts _(proposed)_

| Aspect                          | Description                                                                                                                                                                                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Description**                 | Monthly budgets and category-wise spending limits, comparison of actual recorded expenses with budgets, utilisation display, and warnings when a threshold is approached or exceeded.                                                                        |
| **Expected benefit**            | Lets users control spending, not just review it.                                                                                                                                                                                                             |
| **Dependencies on Semester 3**  | Categories (FR-039); expense totals (FIN-013); monthly summaries (FR-059).                                                                                                                                                                                   |
| **Dependencies on other items** | S4-C4 (budgets may follow custom cycles); custom categories would add value but are not essential.                                                                                                                                                           |
| **Potential priority**          | Medium–High                                                                                                                                                                                                                                                  |
| **Complexity**                  | Medium                                                                                                                                                                                                                                                       |
| **Risks / considerations**      | Depends on the predefined category list (DEC-13), which custom categories would extend. Credit-card expenses count at purchase (DEC-08), so budgets see them when they are made. Alert delivery method (in-app only versus other channels) needs a decision. |

#### S4-B2 Recurring Transactions and Bill Management _(proposed)_

| Aspect                          | Description                                                                                                                                                                                                                                                    |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**                 | Recurring income or expense definitions with frequency and next due date, upcoming-bill display, and reminders subject to the notification approach chosen.                                                                                                    |
| **Expected benefit**            | Reduces repeated entry; supplies the "recurring commitments" mentioned in Annexure I ¶4 for planning.                                                                                                                                                          |
| **Dependencies on Semester 3**  | Transaction model, accounts and payment methods (FR-016, FR-029–FR-038).                                                                                                                                                                                       |
| **Dependencies on other items** | Enables S4-A1, S4-A3 and S4-B1 forecasting; credit-card bill due dates link to S4-E2.                                                                                                                                                                          |
| **Potential priority**          | Medium–High                                                                                                                                                                                                                                                    |
| **Complexity**                  | Medium–High                                                                                                                                                                                                                                                    |
| **Risks / considerations**      | Scheduling and missed-occurrence handling are complex. Without payments being made by the application, recurring entries remain records the user confirms or the system creates on a schedule; this needs a decision. Reminders need a notification mechanism. |

### Category C — Search, Statements and Analytics

#### S4-C1 Advanced Transaction Search and Filtering _(proposed)_

| Aspect                          | Description                                                                                                                                    |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**                 | Search by description, category, account, payee or payment method; filters by date range, type, account and category; combinations of filters. |
| **Expected benefit**            | Makes a growing history usable.                                                                                                                |
| **Dependencies on Semester 3**  | Basic history (FR-060–FR-064); consistent fields on every transaction (DR-004).                                                                |
| **Dependencies on other items** | Foundation for S4-D1 (filtered export) and S4-C2.                                                                                              |
| **Potential priority**          | High                                                                                                                                           |
| **Complexity**                  | Low–Medium                                                                                                                                     |
| **Risks / considerations**      | Performance with larger histories; indexing is a database-design matter.                                                                       |

#### S4-C2 Daily Financial Statements and Detailed Timelines _(proposed)_

| Aspect                          | Description                                                                                                                                                                                                                                         |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**                 | A day-by-day statement and timeline showing transactions and running balances.                                                                                                                                                                      |
| **Expected benefit**            | Closer to a bank-statement view, easier to reconcile by eye against a real statement.                                                                                                                                                               |
| **Dependencies on Semester 3**  | Chronological history and per-account balances (FR-011, FR-060).                                                                                                                                                                                    |
| **Dependencies on other items** | S4-C1 (helpful).                                                                                                                                                                                                                                    |
| **Potential priority**          | Medium                                                                                                                                                                                                                                              |
| **Complexity**                  | Medium                                                                                                                                                                                                                                              |
| **Risks / considerations**      | Running balances must remain correct after back-dated entries, edits and deletions (FIN-010). Relies on hard deletion (DEC-06) and UTC dates (DEC-14); because balances are derived (DEC-01), running balances can be recomputed from transactions. |

#### S4-C3 Advanced Charts and Financial Analytics _(proposed)_

| Aspect                          | Description                                                                                                           |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **Description**                 | Category-wise and account-wise breakdowns, trends, comparisons and spending by payment method or by Parent Account.   |
| **Expected benefit**            | Greater insight into spending patterns.                                                                               |
| **Dependencies on Semester 3**  | Clean categorised data; correct exclusion of transfers (FIN-013); separation of payment method and account (FIN-016). |
| **Dependencies on other items** | S4-C1, S4-C4.                                                                                                         |
| **Potential priority**          | Medium                                                                                                                |
| **Complexity**                  | Medium                                                                                                                |
| **Risks / considerations**      | Charts built on inconsistent calculation logic would contradict the dashboard (FIN-012).                              |

#### S4-C4 Custom Financial Cycles _(proposed)_

| Aspect                          | Description                                                                                                                                               |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**                 | Let users define a financial month that does not follow the calendar, for example the 7th of one month to the 6th of the next, for summaries and budgets. |
| **Expected benefit**            | Matches real salary and bill cycles.                                                                                                                      |
| **Dependencies on Semester 3**  | Monthly summaries (FR-059) and date/time handling (DEC-14: UTC storage, calendar months).                                                                 |
| **Dependencies on other items** | Supports S4-B1, S4-C3, S4-A1.                                                                                                                             |
| **Potential priority**          | Medium                                                                                                                                                    |
| **Complexity**                  | Medium                                                                                                                                                    |
| **Risks / considerations**      | Every period-based calculation must be reviewed for the new definition; time-zone handling must be correct.                                               |

### Category D — Data Portability

#### S4-D1 CSV Export _(proposed)_

| Aspect                          | Description                                                                                                                                   |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**                 | Export transaction records, and optionally balances and summaries, as CSV.                                                                    |
| **Expected benefit**            | Data ownership and use in spreadsheets.                                                                                                       |
| **Dependencies on Semester 3**  | Stable transaction model.                                                                                                                     |
| **Dependencies on other items** | S4-C1 (export filtered results).                                                                                                              |
| **Potential priority**          | Medium–High                                                                                                                                   |
| **Complexity**                  | Low                                                                                                                                           |
| **Risks / considerations**      | Exports must contain only the requesting user's data (SEC-003). The export format should include the account and payment method for each row. |

#### S4-D2 Backup and Restore _(proposed)_

| Aspect                          | Description                                                                                                                                                                                               |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**                 | The user downloads a full backup of their data and can restore it.                                                                                                                                        |
| **Expected benefit**            | Protects against data loss and supports moving between environments.                                                                                                                                      |
| **Dependencies on Semester 3**  | Stable data model; hard-deletion model (DEC-06); a restore must recreate accounts, payment methods and transactions with their links intact.                                                              |
| **Dependencies on other items** | Related to S4-D1.                                                                                                                                                                                         |
| **Potential priority**          | Medium                                                                                                                                                                                                    |
| **Complexity**                  | Medium–High                                                                                                                                                                                               |
| **Risks / considerations**      | Restoring must preserve links between Parent Accounts, Linked Payment Methods, transactions, Borrowings and dues, and must not create duplicates. Restore into an account with existing data needs rules. |

#### S4-D3 Bank Statement CSV Import _(proposed)_

| Aspect                          | Description                                                                                                                                                                                                                                                 |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**                 | The user uploads a statement CSV file they obtained themselves, and the system maps rows into transactions after review. **No automatic bank connection or credentials are involved.**                                                                      |
| **Expected benefit**            | Saves manual entry.                                                                                                                                                                                                                                         |
| **Dependencies on Semester 3**  | Parent Accounts, categories, payment methods, duplicate-aware transaction model.                                                                                                                                                                            |
| **Dependencies on other items** | S4-C1 (helpful for review).                                                                                                                                                                                                                                 |
| **Potential priority**          | Low–Medium                                                                                                                                                                                                                                                  |
| **Complexity**                  | High                                                                                                                                                                                                                                                        |
| **Risks / considerations**      | Statement formats differ by bank; duplicate detection; wrongly categorised imports; mapping rows to the correct Parent Account and payment method; credit-card statements differ from bank statements. Feasibility is uncertain, as noted in Overview §7.2. |

### Category E — Liabilities and Receivables

#### S4-E1 Money Lending and Recovery Tracking _(proposed)_

| Aspect                          | Description                                                                                                                                                      |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**                 | Record money lent to other people, record repayments received, show outstanding receivables and keep history. This is the mirror image of Semester 3 Borrowings. |
| **Expected benefit**            | Completes the picture of money owed to and by the user.                                                                                                          |
| **Dependencies on Semester 3**  | The Borrowing and Repayment model (FR-047–FR-055), whose balance-effect decisions (DEC-07) should be mirrored consistently.                                      |
| **Dependencies on other items** | None essential.                                                                                                                                                  |
| **Potential priority**          | Medium                                                                                                                                                           |
| **Complexity**                  | Medium                                                                                                                                                           |
| **Risks / considerations**      | Receivables are assets, not income; they must be kept out of income totals. Should be built on the same rules as Borrowings.                                     |

#### S4-E2 Enhanced Liability and Credit-Card Tracking _(proposed)_

| Aspect                          | Description                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Description**                 | Builds on Semester 3's basic Credit Card Outstanding Dues and bill payments. Candidates: credit limit and available credit (excluded from Semester 3 by DEC-08); billing cycle and statement dates; payment due dates and minimum due; interest and fees; refunds and reversals (excluded from Semester 3 by DEC-08); cashback; EMI conversion; a combined view of all liabilities (UD-012, deferred). |
| **Expected benefit**            | A fuller, more realistic credit-card picture.                                                                                                                                                                                                                                                                                                                                                          |
| **Dependencies on Semester 3**  | F2.8 and F2.9 (credit dues and bill payments); the settled rules DEC-06 and DEC-08, and the deferred dashboard question UD-012.                                                                                                                                                                                                                                                                        |
| **Dependencies on other items** | S4-B2 (due-date reminders); S4-A1 (planning with liabilities).                                                                                                                                                                                                                                                                                                                                         |
| **Potential priority**          | Medium                                                                                                                                                                                                                                                                                                                                                                                                 |
| **Complexity**                  | High                                                                                                                                                                                                                                                                                                                                                                                                   |
| **Risks / considerations**      | Credit-card accounting is easy to get wrong. Each added rule must be documented before it is built. Any real card-issuer behaviour (interest calculation, grace periods) is bank-specific, so the application should record user-entered figures instead of assuming issuer rules.                                                                                                                     |

---

## 5. Summary Matrix

| ID    | Enhancement                                 | Category    | Potential priority | Complexity  | Main Semester 3 dependency     | Main other dependency |
| ----- | ------------------------------------------- | ----------- | ------------------ | ----------- | ------------------------------ | --------------------- |
| S4-A1 | Purchase Affordability Planner              | Planning    | High               | Medium–High | History, liabilities, balances | S4-A2                 |
| S4-A2 | Loan and EMI Planner                        | Planning    | High               | Low–Medium  | Minimal                        | –                     |
| S4-A3 | Projections and Forecasting                 | Planning    | Low                | High        | Accurate history               | S4-B2, S4-C4, S4-A2   |
| S4-B1 | Budgets and Alerts                          | Budgeting   | Medium–High        | Medium      | Categories, monthly totals     | S4-C4                 |
| S4-B2 | Recurring Transactions and Bills            | Recurring   | Medium–High        | Medium–High | Transaction model              | –                     |
| S4-C1 | Advanced Search and Filtering               | Search      | High               | Low–Medium  | Basic history                  | –                     |
| S4-C2 | Daily Statements and Timelines              | Statements  | Medium             | Medium      | History, balances              | S4-C1                 |
| S4-C3 | Advanced Charts and Analytics               | Analytics   | Medium             | Medium      | Clean data                     | S4-C1, S4-C4          |
| S4-C4 | Custom Financial Cycles                     | Cycles      | Medium             | Medium      | Monthly summaries, dates       | –                     |
| S4-D1 | CSV Export                                  | Portability | Medium–High        | Low         | Stable model                   | S4-C1                 |
| S4-D2 | Backup and Restore                          | Portability | Medium             | Medium–High | Stable model, DEC-06           | S4-D1                 |
| S4-D3 | Bank Statement CSV Import                   | Portability | Low–Medium         | High        | Accounts, categories           | S4-C1                 |
| S4-E1 | Lending and Recovery Tracking               | Liabilities | Medium             | Medium      | Borrowing model                | –                     |
| S4-E2 | Enhanced Liability and Credit-Card Tracking | Liabilities | Medium             | High        | F2.8, F2.9, DEC-08             | S4-B2                 |

---

## 6. Dependency Overview

```
Semester 3 foundation
 (accounts, payment methods, transactions, borrowings, credit dues, monthly summaries)
        │
        ├── S4-C1 Advanced search ───────► S4-D1 CSV export ───► S4-D2 Backup/restore
        │         └──────────────────────► S4-C2 Daily statements
        │
        ├── S4-C4 Custom financial cycles ─► S4-B1 Budgets ─► S4-C3 Analytics
        │
        ├── S4-A2 Loan/EMI planner ────────┐
        ├── S4-B2 Recurring transactions ──┼─► S4-A1 Purchase Affordability Planner
        ├── S4-E2 Credit-card tracking ────┘          └──► S4-A3 Forecasting
        │
        └── S4-E1 Lending tracker (mirrors Borrowings)
              S4-D3 Statement CSV import (independent; needs S4-C1 for review)
```

---

## 7. Suggested Development Sequence

This is a suggestion, not a plan. It should be revisited when Semester 3 ends.

| Stage | Theme                            | Items                                                                                 | Reasoning                                                                                                              |
| ----- | -------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **0** | Stabilise Semester 3             | Fix defects; resolve open design decisions (UD list); confirm calculation correctness | Everything depends on correct balances and dues.                                                                       |
| **1** | Make existing data easier to use | S4-C1, S4-D1                                                                          | Low complexity, high value, and low risk to financial rules.                                                           |
| **2** | Planning calculators             | S4-A2, then S4-A1 (initial version using manual inputs)                               | Fulfils the planning direction in Annexure I ¶4. EMI work comes first because the affordability planner depends on it. |
| **3** | Time-based structure             | S4-C4, S4-B1, S4-B2                                                                   | Cycles, budgets and recurring items share date logic and give planning richer inputs.                                  |
| **4** | Deeper liabilities               | S4-E1, S4-E2                                                                          | Needs the Semester 3 liability rules to have proven stable.                                                            |
| **5** | Reporting depth                  | S4-C2, S4-C3                                                                          | Benefits from cycles and consistent data.                                                                              |
| **6** | Optional and higher-risk         | S4-D2, S4-D3, S4-A3                                                                   | Complex or uncertain feasibility; attempt only if time permits.                                                        |

A reasonable minimum Semester 4 set, if time is limited, would be S4-C1, S4-D1, S4-A2 and a first version of S4-A1. This is only an illustration.

---

## 8. Cross-Cutting Risks and Considerations

| Risk                                      | Why it matters                                                                                                                      | Mitigation                                                                                     |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Semester 3 rules left unresolved          | Reports, planners and budgets all depend on settled answers (DEC-06, DEC-08, DEC-14, UD-012 and the open items OPEN-01 to OPEN-07). | Resolve and record them before Semester 3 implementation, not later.                           |
| Inconsistent calculations across features | New screens could disagree with the dashboard.                                                                                      | Keep one shared calculation layer (FIN-012, NFR-009).                                          |
| Scope growth                              | The roadmap is longer than one semester can deliver.                                                                                | Select a small set; keep the rest as future work.                                              |
| Estimates mistaken for advice             | Planning outputs rely on user-provided data and simple assumptions.                                                                 | Show assumptions and disclaimers on every planning screen.                                     |
| Privacy                                   | Imports, exports and backups move financial data.                                                                                   | Enforce ownership checks (SEC-003); do not store credentials or card details (SEC-005).        |
| Misreading the manual-entry principle     | Features such as import or recurring entries could be mistaken for real banking functions.                                          | State clearly in the UI and documentation that nothing connects to a bank, UPI or card system. |
| Documentation drift                       | Future features may silently change Semester 3 rules.                                                                               | Update the SRS and feature specification for any rule change, and record the decision.         |

---

## 9. Consistency With Other Documents

- Items S4-A1 to S4-E2 correspond to the exclusions in SRS §11 (OOS-003 to OOS-010, OOS-013). Nothing proposed here is required by any Semester 3 requirement.
- The credit-card enhancements in S4-E2 continue what DEC-08 excludes from Semester 3 (credit limits, interest, fees, refunds) and the deferred dashboard question UD-012, and match the boundary set in [Semester-3-Features.md](./Semester-3-Features.md) (basic dues and bill payment in Semester 3; enhanced tracking in Semester 4).
- Lending (S4-E1) is described in Overview §7.2 and §14.6 and is excluded from Semester 3 by OOS-009.
- The roadmap contains a few candidates that the Overview does not list explicitly (daily statements and timelines, backup/restore, custom financial cycles, enhanced credit-card tracking). They are included as proposals only; see SRS CF-008.

---

_End of document._
