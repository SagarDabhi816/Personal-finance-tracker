# Project Decisions

## Personal Finance Management and Planning System

| Item              | Detail                                                                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Document          | `raw/04-decisions-and-research/Project-Decisions.md`                                                                                                                      |
| Version / status  | 1.1                                                                                                                                                                       |
| Date              | 9 December 2026                                                                                                                                                           |
| Decision owner    | Project owner (student). DEC-01 to DEC-27 are approved; DEC-24 to DEC-27 were finalized before M4/M5 implementation.                                                         |
| Related documents | [Database-Design.md](../03-technical-design/Database-Design.md), [SRS.md](../02-requirements/SRS.md), [Semester-3-Features.md](../02-requirements/Semester-3-Features.md) |

---

## 1. How to Use This Document

This is the record of **why** the project is designed the way it is. Each decision has an identifier that other documents cite.

| Label       | Meaning                                                                                                                                                                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **DEC-nn**  | An **approved decision**, authoritative.                                                                                                                                                                                                         |
| **CL-nn**   | A **clarification** I had to make in the documentation to make approved decisions implementable. These are derived from the approved decisions, but they are not themselves approved. They are listed in §3 so they can be confirmed or changed. |
| **OPEN-nn** | A decision that **genuinely requires the project owner's input**. No rule has been invented for it (§5).                                                                                                                                         |

**Precedence.** Annexure I and the Project Overview describe the project and remain unchanged. Where an approved decision here answers a question the Overview or SRS left open, the decision governs, and the SRS has been updated to say so (§4, §7). Approved decisions do not change the Semester 3 module structure.

---

## 2. Approved Decisions

### DEC-01 — Account balances are calculated, never stored

**Decision.** Current balances are calculated dynamically from opening balances and financial transactions. The `accounts` document has no stored current-balance field. The backend returns calculated balances for account lists, account details and dashboards. No operation exists to set or adjust a balance directly: every balance change is a valid transaction.

**Reasoning.**

- A single source of truth cannot drift. A stored balance that has to be reversed and reapplied on every edit or delete can silently become wrong.
- Edits and deletes need no manual reversal logic. The next calculation reflects them.
- Single-document events (§DEC-02) remove the need for multi-document database transactions.
- Personal-scale data volumes make on-demand calculation cheap.

**Consequences.** Calculation lives in one backend service used by every screen (FIN-012). The earlier expectation of a "current balance" field on accounts is met as a **computed value in API responses**, not as a stored field.

### DEC-02 — One unified `transactions` collection

**Decision.** All money events are stored in one `transactions` collection with a `type` field. Supported types: `income`, `expense`, `transfer`, `borrowing`, `repayment`, `card_payment`, `deposit`.

**Reasoning.**

- History, recent transactions and per-account balances become single queries rather than merges across several collections.
- Each event is one document, so a transfer or card payment is atomic by itself.
- A borrowing is the money-in transaction itself, and repayments reference it, so the borrowed amount exists in exactly one place.
- New types (for example lending in Semester 4) can be added without a new collection.

**Consequences.** Fields that apply to only some types are validated per type (Database-Design §6.3). A transaction's `type` cannot be changed after creation.

### DEC-03 — Money is stored as integer paise

**Decision.** Amounts are stored as integer paise. Conversion to and from rupees happens at the API/frontend boundary. Floating-point arithmetic is never used for money.

**Reasoning.** Floating-point values cause rounding errors in sums and balances (FIN-011). Integers are exact and need no special library.

**Consequences.** Stored fields are named `...Paise`. The API contract documents the conversion.

### DEC-04 — Payment methods are separate records under a parent account

**Decision.**

- Payment methods are stored separately from accounts, each belonging to one parent account.
- The original multiplicity wording is superseded by DEC-16A: a bank account has at most one method per type.
- A cash account automatically gets a Cash payment method.
- `bank_transfer` is a supported method type where required.
- Inactive accounts and methods keep their history but cannot be used for new transactions.
- Reactivation is permitted.

**Reasoning.** A separate collection gives simple CRUD, and Semester 4 credit-card details can grow without enlarging the account document. The automatic cash method means every income or expense has a payment method, with no empty special case. Keeping method and account distinct prevents the same money being counted twice.

**Consequences.** See Database-Design §5 and §11. Accounts of type `other` have no linked payment methods (DEC-16). The older multiple-method rule is superseded by DEC-16A.

### DEC-05 — Account identity: bank name plus last four digits

**Decision.**

- Duplicate bank account _names_ are allowed; a user may have several SBI or BOB accounts.
- Bank accounts require the **last four digits** of the account number.
- Bank name + last four digits must be **unique per user**.
- The same bank name with different last four digits is allowed.
- Owner name is optional.
- Only the last four digits are stored, never the full number.
- Non-bank account types do not require digits.

Example: SBI — 8293 and SBI — 5820 are valid separate accounts of one user.

**Reasoning.** Real users hold several accounts at one bank. The last four digits identify them without storing sensitive data (SEC-005).

**Consequences.** Bank-name comparison and editing rules are in CL-01 to CL-03.

### DEC-06 — Deletion, deactivation and validation

**Decision.**

- Transactions are **hard-deleted**. Accounts and methods are **deactivated**, not deleted.
- Negative balances are permitted; the UI warns the user.
- Transfers may be edited or deleted.
- Edits and deletes correctly recalculate balances, because balances are derived.
- Ownership of accounts and methods is validated on the backend.
- A borrowing cannot be deleted or reduced below the amount already repaid.
- A repayment cannot exceed the outstanding borrowing.
- Credit-card expense edits or deletes that would cause an invalid outstanding balance are prevented.
- Financial integrity is preserved when related records exist.

**Reasoning.** Soft deletion would require every balance calculation to remember to exclude deleted rows, an easy bug that would corrupt totals. Blocking negative balances cannot be done reliably when old records can be edited or deleted, and users' records may be incomplete, so a warning is used instead.

**Consequences.** Edit/delete rules are in Database-Design §10. Soft delete or audit history is not part of Semester 3.

### DEC-07 — Borrowing and repayment

**Decision.**

- A borrowing increases the selected receiving account's balance, creates a liability, and is **not income**.
- A repayment reduces the selected paying account's balance and the outstanding liability, and is **not an expense** in expense totals.
- Borrowing requires a receiving account; repayment requires a paying account.
- Overpayment is rejected.
- Repayments stay linked to their original borrowing.

**Reasoning.** Treating a loan as income, or a repayment as spending, would distort income and expense totals. Linking each repayment to its borrowing keeps the outstanding amount correct.

### DEC-08 — Credit-card accounting

**Decision.**

- Credit-card purchases count as **expenses at purchase time** and increase the card's outstanding due.
- They do **not** immediately reduce the parent bank account's balance.
- A card payment reduces the paying account's balance and the card's outstanding due, and creates **no second expense**.
- A card payment may not exceed the outstanding due.
- Semester 3 excludes interest, billing cycles, credit limits, late fees and advanced credit-card features.

**Reasoning.** Counting at purchase and treating the later payment as settlement of a liability avoids counting the same spending twice (FIN-006).

### DEC-09 — Transfers

**Decision.** A transfer is **one** transaction with a source and a destination account. It decreases the source and increases the destination. It is neither income nor expense. It can be edited and deleted, and both balances stay correct after any change.

**Reasoning.** One document means both balance changes always happen together or not at all.

### DEC-10 — Deposits (newly approved transaction type)

**Decision.** A dedicated `deposit` type. A deposit:

- increases the selected account's balance;
- is **not income**;
- appears in transaction history;
- contains amount, target account, date/time, source and optional notes;
- can be edited and deleted, subject to financial validation;
- never modifies the opening balance.

Approved sources: **Friend**, **Cash deposit to bank**, **Unknown**.

**Reasoning.** The user needs a way to add money to an account that is neither earned income nor a loan, without editing a balance directly (DEC-01).

**Consequences.** Deposits are included in balance calculations and history, and excluded from income and expense totals. Deposit is documented as **supporting functionality** alongside transfers (CL-10). A deposit from a friend creates **no liability**; if the money must be repaid, it should be recorded as a borrowing. The cash-to-bank source now requires a user's Cash source account and Bank target account and decreases/increases both respectively (DEC-19).

### DEC-11 — Account deactivation (closure)

**Decision.** An account cannot be deactivated until its current balance is exactly ₹0, its credit-card dues are ₹0, related financial obligations are settled, and its payment methods are clear or settled as applicable. If blocked, the backend and frontend explain the reason. Historical records stay accessible.

**Reasoning.** An account left with money, dues or obligations would disappear from active use while still affecting the user's position.

**Consequences.** Exact rules in Database-Design §11. Outstanding borrowings received into the account block closure until settled; a settled historical borrowing does not block closure (DEC-20).

### DEC-12 — Opening balance

**Decision.** The opening balance is entered when the account is created, must be a non-negative integer number of paise, **cannot be edited afterwards**, and is never overwritten by deposits or transactions. All later changes happen through transactions.

**Reasoning.** An immutable starting point keeps every later balance explainable.

**Supersedes** the earlier SRS proposal that the opening balance might be editable (UD-001).

**Minimum value.** ₹0; negative opening balances are rejected (DEC-21).

### DEC-13 — Categories

**Decision.** Predefined constants for Semester 3; custom categories are future scope.
Income: Salary, Business, Interest, Gift, Other.
Expense: Food, Groceries, Transport, Fuel, Rent, Utilities, Shopping, Health, Education, Entertainment, Travel, Other.

### DEC-14 — Transaction dates

**Decision.** Dates are stored in UTC and displayed in the user's local time zone. Backdated transactions are allowed. Monthly summaries use calendar months, 1st to last day.

**Consequences.** Month boundaries are interpreted in the user's local time zone (CL-12).

### DEC-15 — Authentication

**Decision.** Password reset is part of Module 1. The system provides forgot-password and reset-password flows using secure, expiring reset tokens.

**Reasoning.** Authentication is already complete enough for Semester 3 and the next module should not depend on rework of it.

**Consequences.** Reset tokens are stored only as SHA-256 digests and expire after 15 minutes. Forgot-password responses remain generic to avoid email enumeration.

### DEC-16A — Single instrument per bank payment-method type

**Decision.** A bank account may have at most one UPI, Debit Card, Credit Card or Netbanking payment method.

- UPI labels are optional.
- Debit Card labels are not used; exactly four digits are required.
- Credit Card labels are optional; exactly four digits are required.
- Netbanking is created automatically for bank accounts and cannot be manually added.
- Existing duplicate records are reconciled by deactivating duplicates while preserving record IDs and transaction history.

**Consequences.** Payment-method uniqueness is enforced by the backend and by the `{ accountId, type }` unique index for supported instrument types.

### DEC-16 — Payment methods for `other` accounts

**Decision.** Accounts of type `other` have no linked payment methods or submethods. They are used directly wherever transaction rules support an `other` account. Bank accounts support the approved bank payment methods, and cash accounts automatically have exactly one Cash payment method.

**Reasoning.** An `other` account is a virtual account without a separate payment channel of the bank/cash/card kinds. This keeps account and payment-method usage explicit and avoids inventing unsupported method categories.

**Consequences.** OPEN-04 is resolved. Creating, listing or editing payment methods for an `other` account is not supported.

### DEC-17 — Credit-card opening due

**Decision.** A credit-card Payment Method may be created with an `openingDuePaise` value. This value is the card's existing outstanding amount at creation time. It initializes the current outstanding due and is not income or expense.

**Reasoning.** Users may begin tracking an already-used credit card. Recording the existing amount avoids hiding the starting liability or pretending that the opening amount was a new purchase.

**Consequences.** The card's outstanding due is `openingDuePaise + credit-card expenses - credit-card bill payments`. The opening due is set once at card creation and cannot be adjusted directly later. No interest, fees, billing cycles or credit limits are added. OPEN-05 is resolved.

### DEC-18 — Transfers between owned accounts

The owner reconfirmed DEC-09: a transfer is one unified transaction, moving the same integer-paise amount from one owned account to another. Source and destination must differ and both be active and owned by the user. Transfers remain excluded from income and expense totals; edits and deletions update both derived balances.

### DEC-19 — Cash-to-Bank deposits

For `depositSource = cash_deposit`, the user must select an active Cash source account and an active Bank target account. The same deposit transaction decreases the Cash balance and increases the Bank balance by the same amount. It is movement of the user's own money, not income or expense. Existing `friend` and `unknown` deposit sources remain non-income external inflows and do not require a Cash account.

### DEC-20 — Account closure and inactive history

An account may be deactivated only when its calculated balance is exactly zero, its credit-card dues are zero, and outstanding borrowings received into that account are zero. Settled historical borrowing records do not block closure and remain accessible. Editing or deleting transactions involving an inactive account or method remains blocked until reactivation (owner confirmation resolving OPEN-03).

### DEC-21 — Non-negative immutable opening balances

Opening balances must be integer paise greater than or equal to zero. Backend model/API and frontend validation enforce this; opening balance remains immutable after creation.

### DEC-22 — Bank identity and payment-method multiplicity

Bank Name and exactly four account-number digits are required. Owner Name is optional. The normalized Bank Name plus last four digits uniquely identifies a user's bank account; no bank display-name field is required. Only one payment method per type is allowed under a bank account, as specified by DEC-16A. This supersedes the older conflicting SRS/DEC-04 wording and required-owner-name wording.

### DEC-23 — Future-dated income

Income dates may be today or earlier in the calendar date represented by the request's explicit UTC offset; future calendar dates are rejected on both create and edit. The timestamp is normalized to UTC for storage. Backdated income remains allowed. Other transaction date behavior is unchanged by this M2/M3 decision.

### DEC-24 — Repayment chronology

A repayment date must be on or after the linked borrowing date. This is enforced on create and edit by the backend and mirrored in the frontend. Historical backdating remains allowed when the repayment is not earlier than its borrowing.

### DEC-25 — Borrowing receiving-account reassignment

A borrowing's receiving account may be changed after repayments exist. The borrowing remains linked to its existing repayments, while the derived balance effect moves to the newly selected receiving account. The edit must preserve ownership, active-account and repayment-total validation.

### DEC-26 — Repayments after borrowing-account closure

After the account that received a borrowing becomes inactive, its linked repayments cannot be edited or deleted until that account is reactivated. Settled borrowing and repayment history remains readable and preserved.

### DEC-27 — Concurrency-safe financial invariants

Cross-record financial invariants must remain valid under concurrent requests, including card due and borrowing repayment totals. Financial writes use MongoDB transactions with per-user serialization; deployment must support replica-set or sharded-cluster transactions. When transaction support is unavailable, the API fails explicitly rather than falling back to non-atomic writes.

---

## 3. Clarifications Made While Documenting (to confirm or change)

These follow from the approved decisions but were not stated by them. Each is written into the design documents. If you disagree with any, tell me and I will change the documents.

| ID    | Clarification                                                                                                                                                                       | Derived from   |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| CL-01 | Bank-name uniqueness comparison ignores letter case and surrounding spaces; deactivated accounts still count toward uniqueness.                                                     | DEC-05, DEC-04 |
| CL-02 | Editable after creation: account name, owner name, bank name, last four digits (uniqueness re-checked). Never editable: owner (`userId`), account `type`, opening balance.          | DEC-05, DEC-12 |
| CL-03 | Bank name and last four digits must be absent for non-bank accounts.                                                                                                                | DEC-05         |
| CL-04 | **Superseded by DEC-16A.** Older label-based uniqueness allowed several methods of one type; the current rule permits only one method per type, so labels do not establish additional identities. | DEC-16A |
| CL-05 | The automatic `cash` method cannot be created manually and is not deactivated independently of its account.                                                                         | DEC-04         |
| CL-06 | A credit-card method cannot be deactivated while its due is above ₹0.                                                                                                               | DEC-11         |
| CL-07 | A method is usable only when both it and its parent account are active. Deactivating an account leaves its methods' own flags unchanged, so reactivating the account restores them. | DEC-04, DEC-11 |
| CL-08 | A card payment may be made from any of the user's own active accounts.                                                                                                              | DEC-08         |
| CL-09 | Income cannot use a credit-card method. Refunds, cashback, fees and interest are outside Semester 3.                                                                                | DEC-08         |
| CL-10 | Deposit is documented as supporting functionality (like transfers), not a seventh module. Deposits and transfers record no payment method.                                          | DEC-09, DEC-10 |
| CL-11 | **Superseded by DEC-24.** Repayment dates must not precede their borrowing dates. Other dues and outstanding amounts are validated on totals. | DEC-06, DEC-24 |
| CL-12 | Calendar-month boundaries are interpreted in the user's local time zone; the client supplies the range.                                                                             | DEC-14         |
| CL-13 | Allowed method types for **bank** accounts: UPI, debit card, credit card, bank transfer. A `cash` method exists only on cash accounts.                                              | DEC-04         |
| CL-14 | A transaction's `type`, a method's `type` and a method's parent account cannot change after creation.                                                                               | DEC-02, DEC-04 |
| CL-15 | Accounts of type `other` cannot have linked payment methods.                                                                                                                        | DEC-16         |
| CL-16 | A credit card's opening due is set only through `openingDuePaise` at creation. Later due changes come only through credit-card expenses and bill payments.                       | DEC-17         |

---

## 4. Earlier Open Decisions Resolved by This Document

The SRS (§13) listed open design decisions. Status after the approved decisions:

| UD     | Topic                                             | Status                                                                                                                             | Resolved by     |
| ------ | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| UD-001 | Opening-balance editing                           | **Resolved** — immutable                                                                                                           | DEC-12          |
| UD-002 | Permanent vs soft deletion                        | **Resolved** — hard delete                                                                                                         | DEC-06          |
| UD-003 | Negative balances                                 | **Resolved** — allowed with UI warning                                                                                             | DEC-06          |
| UD-004 | Cash representation                               | **Resolved** — `cash` account type with an automatic Cash method                                                                   | DEC-04          |
| UD-005 | Bank Transfer method                              | **Resolved** — supported method type (`bank_transfer`)                                                                             | DEC-04, CL-13   |
| UD-006 | Several methods of one type                       | **Resolved** — one per type under a bank account; older multiple-method wording superseded                                           | DEC-16A, DEC-22 |
| UD-007 | Credit-card expense timing                        | **Resolved** — at purchase                                                                                                         | DEC-08          |
| UD-008 | Credit-card opening due                           | **Resolved** — stored once as `openingDuePaise` when the card method is created                                                     | DEC-17, OPEN-05 |
| UD-009 | Bill-payment rules                                | **Resolved** — paying account selected; may not exceed due; no second expense; edit/delete validated (paying-account scope: CL-08) | DEC-06, DEC-08  |
| UD-010 | Credit limit                                      | **Resolved** — excluded from Semester 3                                                                                            | DEC-08          |
| UD-011 | Refunds, fees, interest                           | **Resolved** — excluded from Semester 3 (income via card: CL-09)                                                                   | DEC-08          |
| UD-012 | Dashboard aggregate / net position                | **Deferred** to UI design; not schema-blocking (§5.2)                                                                              | —               |
| UD-013 | Borrowing account effect                          | **Resolved** — receiving account required                                                                                          | DEC-07          |
| UD-014 | Repayment source                                  | **Resolved** — paying account required                                                                                             | DEC-07          |
| UD-015 | Repayment linking, overpayment, expense treatment | **Resolved**                                                                                                                       | DEC-07          |
| UD-016 | Editing/deleting borrowings and repayments        | **Resolved**                                                                                                                       | DEC-06, DEC-07  |
| UD-017 | Transfer edit/delete                              | **Resolved** — allowed (no payment method: CL-10)                                                                                  | DEC-06, DEC-09  |
| UD-018 | Deactivation effects                              | **Resolved** — account-linked outstanding borrowings block closure; settled history remains; inactive transactions are read-only   | DEC-20          |
| UD-019 | Moving a method to another parent                 | **Resolved** — not allowed                                                                                                         | CL-14           |
| UD-020 | Predefined category list                          | **Resolved**                                                                                                                       | DEC-13          |
| UD-021 | Authentication details                            | **Resolved** — 1-hour JWTs, strict per-token logout revocation, `/me`, and 15-minute password-reset tokens                           | DEC-15          |
| UD-022 | Date/time conventions                             | **Resolved for income** — reject future calendar dates; other transaction date behavior unchanged                                  | DEC-14, DEC-23  |
| UD-024 | Account owner name purpose                        | **Resolved** — optional free text for bank accounts                                                                                | DEC-22          |
| UD-026 | Meaning of "month"                                | **Resolved** — calendar month                                                                                                      | DEC-14          |

---

## 5. Unresolved Decisions Requiring Approval

The owner finalized M2/M3 decisions DEC-18–DEC-23 and M4/M5 decisions DEC-24–DEC-27. No decision from the M4/M5 pre-implementation audit remains open.

| Audit decision | Status | Approved rule |
|---|---|---|
| AUD-M5-01 — Repayment chronology | **Closed (DEC-24)** | Repayment date must be on or after the borrowing date. |
| AUD-M5-02 — Receiving-account reassignment | **Closed (DEC-25)** | Borrowing receiving account can change after repayments; repayment links are preserved and balances remain derived. |
| AUD-M5-03 — Repayments after account closure | **Closed (DEC-26)** | Repayment edits/deletes are blocked while the borrowing's receiving account is inactive. |
| AUD-SH-01 — Concurrent financial invariants | **Closed (DEC-27)** | Require transaction-backed per-user serialization and fail closed without MongoDB transaction support. |

| Former open item | Status | Decision |
|---|---|---|
| OPEN-01 — Cash-to-Bank source relationship | **Closed** — require a Cash source and Bank target; move equal paise amounts | DEC-19 |
| OPEN-02 — Borrowings as account-closure obligations | **Closed** — outstanding borrowings received into the account block closure; settled history does not | DEC-20 |
| OPEN-03 — Edit/delete involving inactive records | **Closed** — block until reactivation; history remains readable | DEC-20 |
| OPEN-06 — Negative opening balances | **Closed** — zero or positive integer paise only | DEC-21 |
| OPEN-07 — Future-dated transactions | **Closed for M3 income** — reject future calendar dates; retain existing behavior for other transaction types | DEC-23 |

No separate future-date decision for expenses was approved in this task; their existing backend rejection behavior is unchanged.

The four M4/M5 audit decisions are closed: repayment chronology (DEC-24), borrowing receiving-account reassignment after repayments (DEC-25), repayment edits/deletes after closure of the receiving account (DEC-26), and concurrency-safe financial invariants with transaction-capable MongoDB deployment (DEC-27). The original audit report records the selected options and evidence.

### 5.2 Deferred, not blocking the first module

| Item                                                      | Note                                                                                                           |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| UD-012 Dashboard presentation of card dues and borrowings | Settled in UI design. Working default: show balances, card dues and borrowing outstanding as separate figures. |
| UD-024 Owner-name purpose                                 | Free text, optional for bank accounts (DEC-22).                                                                 |
| Validation limits                                         | Text lengths, amount ceilings and password rules belong to the validation document.                            |
| Hosting                                                   | Deferred; JWT expiry and revocation mechanism are implemented in the local application.                            |

---

## 6. Known Issues in Existing Code (Deferred)

Under DEC-15 the authentication code was **not modified**. These observations from inspecting the code are recorded so they are not lost. They are not Semester 3 requirements.

| #   | Observation                                                                                                                                  | Notes                                                                                                                                                                                                                                                                                                                                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 | Password reset fields are implemented in the `User` schema and reset routes are active.                                                  | Reset tokens are digested before storage and expire after 15 minutes. Real email delivery remains intentionally unconfigured. |
| 2 | `password` is declared with `select: false`.                                                                                                | The hash is excluded from normal queries and authentication explicitly selects it only for login/password operations. |
| 3   | The frontend `Dashboard` calls `/transactions` and `/budgets` endpoints that do not exist, shows `$`, and contains Semester 4 budget alerts. | It will be replaced during the dashboard module.                                                                                                                                                                                                                                                                                                         |
| 4 | JWT expiry is restored and verified by `/api/auth/me` on application load.                                                                  | Backend rejects expired/revoked tokens; frontend clears invalid saved auth state. |
| 5   | `User.monthlyBudget` and `User.budgets` are unused in Semester 3.                                                                            | Budgets are a Semester 4 candidate.                                                                                                                                                                                                                                                                                                                      |

---

## 7. Document Precedence and Superseded Statements

The Annexures and Project Overview are **not modified**. Where they or earlier requirements drafts say something the decisions above change or settle, this table records it.

| Earlier statement                                                                  | Where                                       | Status now                                                                                                             |
| ---------------------------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| The opening balance may be editable (proposed default)                             | SRS UD-001, FR-013                          | Superseded by DEC-12                                                                                                   |
| Soft deletion (proposed default)                                                   | SRS UD-002                                  | Superseded by DEC-06                                                                                                   |
| Reject transfers and bill payments exceeding the source balance (proposed default) | SRS UD-003                                  | Superseded by DEC-06: negative balances permitted with a UI warning                                                    |
| Overview §7.1 lists seven modules (Account Transfers as module 5)                  | Project Overview                            | The six-module structure in the SRS stands; no functionality lost (SRS CF-002)                                         |
| Overview §19 open decisions 1–8                                                    | Project Overview                            | Settled by the decisions above; Overview left as written                                                               |
| Deposits                                                                           | Not mentioned in Annexure I or the Overview | Added by DEC-10 as supporting functionality; Annexure I is unchanged because it describes the project in general terms |
| "Repository files not available"                                                   | SRS CF-001                                  | Closed; the repository files were reviewed on 20 November 2026                                                         |
| Several same-type payment methods allowed                                          | SRS FR-016, earlier DEC-04 wording          | Superseded by DEC-16A and DEC-22: one method per type under a bank account                                             |
| Bank account owner name required                                                   | SRS FR-008, Semester-3 Features F2.1        | Superseded by DEC-22: owner name is optional                                                                           |
| Repayment may predate its borrowing (CL-11)                                        | Database Design §10, CL-11                  | Superseded by DEC-24: repayment date cannot precede borrowing date                                                      |
| Cash deposit to bank increases only the target account                             | Earlier DEC-10 interpretation / OPEN-01    | Superseded by DEC-19: require a Cash source and Bank target; move the same money                                        |
| Account closure ignores outstanding borrowings                                    | Earlier OPEN-02 default                    | Superseded by DEC-20: an outstanding borrowing received into the account blocks closure                                |
| Future income date unspecified                                                    | SRS FR-030 / OPEN-07                       | Resolved by DEC-23: reject future calendar dates for income                                                            |

_End of document._
