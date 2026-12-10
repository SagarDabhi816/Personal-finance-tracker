# Database Design

## Personal Finance Management and Planning System — Semester 3

| Item                | Detail                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Document            | `raw/03-technical-design/Database-Design.md`                                                                       |
| Version / status    | 1.1 — Finalized; implementation notes reflect DEC-24–DEC-27                                                         |
| Date                | 20 November 2026                                                                                                   |
| Governing decisions | [Project-Decisions.md](../04-decisions-and-research/Project-Decisions.md) — `DEC-nn` identifiers below refer to it |
| Requirements        | [SRS.md](../02-requirements/SRS.md), [Semester-3-Features.md](../02-requirements/Semester-3-Features.md)           |
| Future scope        | [Semester-4-Roadmap.md](../02-requirements/Semester-4-Roadmap.md)                                                  |

This document defines the Semester 3 data model: collections, fields, relationships, validation rules, transaction types, balance calculations, indexes, and deletion/deactivation behaviour. Implementation-specific details that affect the approved data integrity rules are noted below; API shapes and UI are defined in other documents.

**Manual-entry-only reminder.** Every record is entered by the user. Nothing here connects to a bank, UPI service, card network or payment gateway.

---

## 1. Design Principles

| #   | Principle                                                                                                                                                   | Decision            |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 1   | **Balances are derived, never stored.** Current balances, credit-card dues and borrowing outstanding are calculated from opening balances and transactions. | DEC-01              |
| 2   | **One unified `transactions` collection** with a `type` field, not one collection per type.                                                                 | DEC-02              |
| 3   | **Money is stored as integer paise**; conversion to and from rupees happens at the API/frontend boundary.                                                   | DEC-03              |
| 4   | **Every financial event is exactly one document.** Cross-record validation and writes are serialized and committed transactionally. | DEC-02, DEC-09, DEC-27 |
| 5   | **Every document belongs to a user**; every query filters by the authenticated user.                                                                        | SRS FR-007, SEC-003 |
| 6   | **Transactions are hard-deleted; accounts and payment methods are deactivated, never deleted.**                                                             | DEC-06              |
| 7   | **No balance can change outside a valid transaction.** There is no "set balance" or "adjust balance" operation.                                             | DEC-01, DEC-12      |

---

## 2. Collections and Relationships

| Collection       | Purpose                                                                                     | New in Semester 3?                |
| ---------------- | ------------------------------------------------------------------------------------------- | --------------------------------- |
| `users`          | Identity and ownership.                                                                     | No — existing, **unchanged** (§3) |
| `accounts`       | Parent accounts: bank accounts, cash accounts, other accounts.                              | Yes                               |
| `paymentmethods` | Payment methods (UPI, debit card, credit card, bank transfer, cash) under a parent account. | Yes                               |
| `transactions`   | All money events, distinguished by `type`.                                                  | Yes                               |

Categories are constants in code (§8.1), not a collection.

```
users  1 ──< accounts  1 ──< paymentmethods
  │             │                  │
  │             │ accountId        │ paymentMethodId / creditCardId
  └────────────< transactions >────┘
                    │  toAccountId  → accounts          (transfer)
                    │  fromAccountId → accounts         (Cash-to-Bank deposit)
                    └  borrowingId  → transactions      (repayment → its borrowing)
```

| Relationship                  | Cardinality | Rule                                                                          |
| ----------------------------- | ----------- | ----------------------------------------------------------------------------- |
| user → accounts               | 1 : many    | All accounts belong to one user.                                              |
| account → payment methods     | 1 : many    | A method belongs to exactly one parent account for its whole life.            |
| account → transactions        | 1 : many    | Through `accountId`, `toAccountId` (transfers), and `fromAccountId` (Cash-to-Bank deposits). |
| payment method → transactions | 1 : many    | Through `paymentMethodId` (income, expense) or `creditCardId` (card payment). |
| borrowing → repayments        | 1 : many    | A repayment references its borrowing through `borrowingId`.                   |

---

## 3. `users` (authentication fields unchanged)

Authentication fields and behavior are unchanged (DEC-15). The user model also
contains a private `financialRevision` counter used only as a write-conflict
guard for per-user financial transaction serialization (DEC-27). It is not a
balance, liability, or user-editable value and is excluded from normal reads.
All records remain owned by the user's `_id`.

| Field                      | Type                                | Notes                                                                                                                               |
| -------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `_id`                      | ObjectId                            | Owner reference used by every other collection.                                                                                     |
| `name`                     | String, required                    |                                                                                                                                     |
| `email`                    | String, required, unique, lowercase |                                                                                                                                     |
| `password`                 | String, required                    | Stored as a bcrypt hash by the existing pre-save hook.                                                                              |
| `financialRevision`        | Number, internal                    | Incremented within each financial transaction to serialize concurrent writes; not used in financial calculations (DEC-27).          |
| `monthlyBudget`, `budgets` | Number / Object                     | Present in the existing model but **not used** by Semester 3. Budgets are a Semester 4 candidate and will get their own collection. |
| `createdAt`, `updatedAt`   | Date                                |                                                                                                                                     |

Authentication session revocation and password reset are implemented in the
authentication module. Real email delivery remains deployment-configured and
is intentionally untested locally.

---

## 4. `accounts`

**Purpose.** A manually created virtual parent account that owns a balance. It is not connected to any real bank account.

| Field                    | Type                                 | Required                               | Rules                                                                                                            |
| ------------------------ | ------------------------------------ | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `userId`                 | ObjectId → `users`                   | Yes                                    | Owner. Immutable.                                                                                                |
| `type`                   | String enum: `bank`, `cash`, `other` | Yes                                    | Immutable (the allowed payment methods depend on it).                                                            |
| `name`                   | String                               | Cash/Other: Yes; Bank: No              | Display name or nickname for Cash/Other accounts. Bank accounts are identified by bank name and last four digits. |
| `bankName`               | String                               | Yes if `type = bank`; absent otherwise | Trimmed, non-empty. Free text.                                                                                   |
| `accountLast4`           | String, exactly 4 digits             | Yes if `type = bank`; absent otherwise | **Only the last four digits are ever stored** (DEC-05).                                                          |
| `ownerName`              | String                               | Optional for `bank`; absent otherwise  | Free text.                                                                                                       |
| `openingBalancePaise`    | Integer                              | Yes                                    | **Non-negative and immutable after creation** (DEC-12, DEC-21).                                                  |
| `isActive`               | Boolean                              | Yes, default `true`                    | See §11.                                                                                                         |
| `createdAt`, `updatedAt` | Date                                 | Auto                                   |                                                                                                                  |

**Not stored:** `currentBalance`. It is computed (§9) and returned by the backend for every account list, account detail and dashboard use (DEC-01).

**Editable after creation:** `name`, `ownerName`, `bankName`, `accountLast4` (the uniqueness rule below is re-checked), and `isActive` through the deactivate/reactivate operations. **Never editable:** `userId`, `type`, `openingBalancePaise`.

**Uniqueness (DEC-05).** The pair `bankName` + `accountLast4` must be unique **per user, among bank accounts**. Bank-name comparison ignores letter case and surrounding spaces. Deactivated accounts still count, because they can be reactivated.

| Example                                       | Valid?                                     |
| --------------------------------------------- | ------------------------------------------ |
| SBI — 8293 and SBI — 5820 (same user)         | Yes — different last four digits           |
| SBI — 8293 twice (same user)                  | No — duplicate                             |
| SBI — 8293 for user A and for user B          | Yes — uniqueness is per user               |
| Two accounts both named "Savings"             | Yes — names may repeat                     |
| Cash account and Other account without digits | Yes — digits not required (and not stored) |

**Cash accounts.** On creating an account of type `cash`, the backend also creates exactly one `cash` payment method for it (DEC-04).

---

## 5. `paymentmethods`

**Purpose.** A manually created record of _how_ a transaction was made, organised under a parent account. Payment methods **do not hold balances** (DEC-04).

| Field                    | Type                                                                     | Required             | Rules                                                                     |
| ------------------------ | ------------------------------------------------------------------------ | -------------------- | ------------------------------------------------------------------------- |
| `userId`                 | ObjectId → `users`                                                       | Yes                  | Must equal the parent account's `userId`.                                 |
| `accountId`              | ObjectId → `accounts`                                                    | Yes                  | Parent account. Immutable.                                                |
| `type`                   | String enum: `cash`, `upi`, `debit_card`, `credit_card`, `bank_transfer`, `netbanking` | Yes                  | Immutable. See allowed types below.                                       |
| `label`                  | String                                                                   | Optional; UPI/cards | UPI and Credit Card labels are optional. Debit Card and Netbanking do not require a user label. |
| `last4`                  | String, exactly 4 digits                                                 | Optional; cards only | Never a full card number.                                                 |
| `isActive`               | Boolean                                                                  | Yes, default `true`  | See §11.                                                                  |
| `createdAt`, `updatedAt` | Date                                                                     | Auto                 |                                                                           |

`openingDuePaise` is an additional optional field used only for credit-card methods:

| Field | Type | Required | Rules |
|---|---|---|---|
| `openingDuePaise` | Integer paise | No; default `0` for credit cards | Non-negative integer. Set once when the credit-card method is created. Immutable afterwards. Absent for every non-credit-card method. |

**Behaviour by type (single lookup table in code; not stored per record)**

| Type                                         | Effect of an expense                                                | Effect of income                       |
| -------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------- |
| `cash`, `upi`, `debit_card`, `bank_transfer` | Reduces the parent account's balance                                | Increases the parent account's balance |
| `credit_card`                                | **Increases that card's outstanding due**; parent balance unchanged | Not allowed (clarification CL-09)      |

**Allowed types per account type**

| Account type | Allowed method types                                           | Status                                             |
| ------------ | -------------------------------------------------------------- | -------------------------------------------------- |
| `cash`       | `cash` only, created automatically; cannot be created manually | Approved (DEC-04)                                  |
| `bank`       | `upi`, `debit_card`, `credit_card`, `bank_transfer`, `netbanking` | One instrument per supported type; Netbanking is automatic |
| `other`      | No linked payment methods                                      | **Resolved — DEC-16 / CL-15**                      |

**Uniqueness (DEC-16A; supersedes the older conflicting DEC-04 text).** A bank account has at most one payment method of each supported type. Cash and Netbanking methods are created automatically for their respective account types.

---

## 6. `transactions`

**Purpose.** The single ledger of all money events. Each document is one complete event.

### 6.1 Transaction types

| Type           | Meaning                                                     | Affects an account balance?                                    | Affects a due / outstanding?           | Counts as income? | Counts as expense?                 |
| -------------- | ----------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------- | ----------------- | ---------------------------------- |
| `income`       | Money earned                                                | Yes — increases `accountId`                                    | –                                      | **Yes**           | –                                  |
| `expense`      | Money spent                                                 | Yes — decreases `accountId` unless the method is a credit card | Credit card: increases that card's due | –                 | **Yes** (all methods, at purchase) |
| `transfer`     | Move between the user's own accounts                        | Yes — decreases `accountId`, increases `toAccountId`           | –                                      | No                | No                                 |
| `borrowing`    | Money received as a loan                                    | Yes — increases the receiving `accountId`                      | Creates outstanding liability          | **No**            | –                                  |
| `repayment`    | Payment against a borrowing                                 | Yes — decreases the paying `accountId`                         | Reduces that borrowing's outstanding   | –                 | **No**                             |
| `card_payment` | Payment of a credit-card due                                | Yes — decreases the paying `accountId`                         | Reduces that card's due                | –                 | **No** (no second expense)         |
| `deposit`      | Money added to an account that is not income and not a loan | Yes — increases the target `accountId`                         | –                                      | **No**            | –                                  |

### 6.2 Fields

| Field                    | Type                                                  | Notes                                                                                          |
| ------------------------ | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `userId`                 | ObjectId → `users`                                    | Required. Immutable.                                                                           |
| `type`                   | String enum (table above)                             | Required. **Immutable** — to change a type, delete and recreate.                               |
| `amountPaise`            | Integer ≥ 1                                           | Required. Positive; the type determines the direction.                                         |
| `occurredAt`             | Date                                                  | Required. Date and time together, **stored in UTC** (DEC-14).                                  |
| `accountId`              | ObjectId → `accounts`                                 | Required for every type (see matrix for its role).                                             |
| `toAccountId`            | ObjectId → `accounts`                                 | `transfer` only. Must differ from `accountId`.                                                 |
| `fromAccountId`          | ObjectId → `accounts`                                 | `deposit` only when `depositSource = cash_deposit`; must be an active Cash account.             |
| `paymentMethodId`        | ObjectId → `paymentmethods`                           | `income` and `expense` only.                                                                   |
| `creditCardId`           | ObjectId → `paymentmethods`                           | `card_payment` only. Must be a `credit_card` method.                                           |
| `borrowingId`            | ObjectId → `transactions`                             | `repayment` only. Must reference a `borrowing` of the same user.                               |
| `category`               | String                                                | `income` and `expense` only. Value from the predefined constants (§8.1).                       |
| `counterparty`           | String                                                | `borrowing`: lender name (**required**). `income`: optional source. `expense`: optional payee. |
| `depositSource`          | String enum: `friend`, `cash_deposit`, `unknown`      | `deposit` only. **Required** (§8.2).                                                           |
| `notes`                  | String, max length 500                                | Optional.                                                                                     |
| `createdAt`, `updatedAt` | Date                                                  | Auto.                                                                                          |

### 6.3 Which fields each type uses

R = required, O = optional, — = must be absent.

| Field             | income       | expense               | transfer        | borrowing    | repayment | card_payment | deposit    |
| ----------------- | ------------ | --------------------- | --------------- | ------------ | --------- | ------------ | ---------- |
| `accountId`       | R (receives) | R (pays / associated) | R (source)      | R (receives) | R (pays)  | R (pays)     | R (target) |
| `toAccountId`     | —            | —                     | R (destination) | —            | —         | —            | —          |
| `fromAccountId`  | —            | —                     | —               | —            | —         | —            | R only when source is Cash |
| `paymentMethodId` | R            | R                     | —               | —            | —         | —            | —          |
| `creditCardId`    | —            | —                     | —               | —            | —         | R            | —          |
| `borrowingId`     | —            | —                     | —               | —            | R         | —            | —          |
| `category`        | R            | R                     | —               | —            | —         | —            | —          |
| `counterparty`    | O            | O                     | —               | R            | —         | —            | —          |
| `depositSource`   | —            | —                     | —               | —            | —         | —            | R          |
| `notes`           | O            | O                     | O               | O            | O         | O            | O          |

A credit-card expense keeps `accountId` set to the card's parent account (the "associated account"), but that account's balance does **not** change at purchase (DEC-08).

A repayment shows its lender by looking up its borrowing; the lender name is not copied onto the repayment, so it cannot become inconsistent.

---

## 7. Validation Rules

### 7.1 Ownership and relationships (enforced by the backend, never only by the UI — DEC-06)

| #    | Rule                                                                                            |
| ---- | ----------------------------------------------------------------------------------------------- |
| V-01 | Every referenced account, payment method and borrowing must belong to the authenticated user.   |
| V-02 | `paymentMethodId` must belong to the same `accountId`.                                          |
| V-03 | `creditCardId` must be an active `credit_card` method of the user.                              |
| V-04 | `borrowingId` must reference a `borrowing` of the same user.                                    |
| V-05 | A transfer's source and destination must differ and both belong to the user.                    |
| V-06 | `type` and the fields in §6.3 must match: fields that do not apply to the type are rejected.    |
| V-07 | `income` may not use a `credit_card` method (clarification CL-09).                              |
| V-08 | Category must belong to the income list for `income` and the expense list for `expense` (§8.1). |
| V-09 | New transactions may use only an account and method that are **both active** (DEC-04).          |

### 7.2 Amounts and dates

| #    | Rule                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------ |
| V-10 | `amountPaise` is an integer ≥ 1; fractional paise are rejected.                                        |
| V-11 | Floating-point arithmetic is never used on money.                                                      |
| V-12 | `occurredAt` is stored in UTC and backdating is allowed. Income is rejected when its calendar date in the explicit request offset is after today (DEC-23). Other transaction date behavior is unchanged. |

### 7.3 Type-specific financial rules

| #    | Rule                                                                                                      | Source |
| ---- | --------------------------------------------------------------------------------------------------------- | ------ |
| V-13 | A `repayment` amount must not exceed the borrowing's remaining outstanding (**overpayment is rejected**). | DEC-07 |
| V-14 | A `card_payment` amount must not exceed the card's outstanding due. Partial payments are allowed.         | DEC-08 |
| V-15 | A `borrowing` requires a receiving account; a `repayment` requires a paying account.                      | DEC-07 |
| V-16 | A `card_payment` may be paid from any of the user's own active accounts (clarification CL-08).            | DEC-08 |
| V-17 | A `deposit` requires amount, target account, date/time and `depositSource`; `cash_deposit` also requires a distinct active Cash source account and a Bank target. | DEC-10, DEC-19 |
| V-22 | A repayment date must be on or after the linked borrowing date. The rule applies on create and edit. | DEC-24 |

### 7.4 Account and method lifecycle

| #    | Rule                                                                                                | Source |
| ---- | --------------------------------------------------------------------------------------------------- | ------ |
| V-18 | Bank accounts require `bankName` and exactly four `accountLast4` digits; `ownerName` is optional. Other types must not store bank-only fields. | DEC-05, DEC-22 |
| V-19 | `bankName` + `accountLast4` is unique per user among bank accounts (case-insensitive on bank name). | DEC-05 |
| V-20 | `openingBalancePaise` cannot be changed after creation.                                             | DEC-12 |
| V-21 | No operation sets or adjusts a balance directly.                                                    | DEC-01 |

---

## 8. Constants

### 8.1 Categories (DEC-13)

Predefined constants for Semester 3. Custom categories are future scope. Categories are stored as plain strings and validated against these lists.

| Income                                  | Expense                                                                                                      |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Salary, Business, Interest, Gift, Other | Food, Groceries, Transport, Fuel, Rent, Utilities, Shopping, Health, Education, Entertainment, Travel, Other |

Only `income` and `expense` transactions carry a category.

### 8.2 Deposit sources (DEC-10)

`friend` ("Friend"), `cash_deposit` ("Cash deposit to bank"), `unknown` ("Unknown").

---

## 9. Balance and Liability Calculations

All values are integer paise. **Nothing here is stored** (DEC-01). The backend returns the calculated values for account lists, account details and the dashboard, so the frontend can display them directly.

### 9.1 Formulas

| Value                                     | Calculation                                                                                                                                                                                                                                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Account balance** (account A)           | `openingBalancePaise(A)` + Σ `income` into A + Σ `deposit` targeting A + Σ `transfer` where `toAccountId` = A + Σ `borrowing` into A − Σ `expense` from A whose method is **not** a credit card − Σ `transfer` where `accountId` = A − Σ `cash_deposit` where `fromAccountId` = A − Σ `repayment` paid from A − Σ `card_payment` paid from A |
| **Credit-card due** (card C)              | `openingDuePaise(C)` + Σ `expense` where `paymentMethodId` = C − Σ `card_payment` where `creditCardId` = C                                                                                                                                                                               |
| **Account's credit-card dues**            | Sum of the dues of the credit-card methods under that account                                                                                                                                                                                                                              |
| **Borrowing outstanding** (borrowing B)   | `amountPaise(B)` − Σ `repayment` where `borrowingId` = B                                                                                                                                                                                                                                   |
| **Total borrowed / repaid / outstanding** | Sums over `borrowing` and `repayment` transactions of the user                                                                                                                                                                                                                             |
| **Income total** (period)                 | Σ `income` in the period                                                                                                                                                                                                                                                                   |
| **Expense total** (period)                | Σ `expense` in the period (all payment methods, recognised at purchase)                                                                                                                                                                                                                    |
| **Monthly summary**                       | Income and expense totals for a calendar month, 1st to last day in the user's local time, converted to a UTC range (DEC-14)                                                                                                                                                                |

The opening balance is only the starting point of the account balance. Deposits and all other transactions never modify it (DEC-12).

The opening due is only the starting point of a credit-card due. It is set at credit-card creation and is never overwritten by expenses or bill payments. It counts no income or expense (DEC-17).

### 9.2 What each transaction touches

✔ = changes the value; — = no effect. This table is the check against double counting.

| Transaction                            | Account balance             | Card due | Borrowing outstanding | Income total | Expense total |
| -------------------------------------- | --------------------------- | -------- | --------------------- | ------------ | ------------- |
| income                                 | ✔ (+ `accountId`)           | —        | —                     | ✔            | —             |
| expense — cash/UPI/debit/bank transfer | ✔ (− `accountId`)           | —        | —                     | —            | ✔             |
| expense — credit card                  | —                           | ✔ (+)    | —                     | —            | ✔             |
| transfer                               | ✔ (− source, + destination) | —        | —                     | —            | —             |
| borrowing                              | ✔ (+ `accountId`)           | —        | ✔ (creates)           | —            | —             |
| repayment                              | ✔ (− `accountId`)           | —        | ✔ (−)                 | —            | —             |
| card_payment                           | ✔ (− `accountId`)           | ✔ (−)    | —                     | —            | —             |
| deposit                                | ✔ (+ `accountId`)           | —        | —                     | —            | —             |

### 9.3 Worked example

Bank of Baroda opening ₹50,000; Cash Wallet opening ₹1,000; one credit card under Bank of Baroda.

| #   | Transaction                                      | Bank of Baroda | Cash Wallet | Card due | Borrowing outstanding | Income total | Expense total |
| --- | ------------------------------------------------ | -------------- | ----------- | -------- | --------------------- | ------------ | ------------- |
| 0   | Opening                                          | 50,000         | 1,000       | 0        | 0                     | 0            | 0             |
| 1   | Income ₹10,000 (Salary, UPI)                     | 60,000         | 1,000       | 0        | 0                     | 10,000       | 0             |
| 2   | Expense ₹378 (UPI)                               | 59,622         | 1,000       | 0        | 0                     | 10,000       | 378           |
| 3   | Deposit ₹3,000 (Friend)                          | 62,622         | 1,000       | 0        | 0                     | 10,000       | 378           |
| 4   | Borrowing ₹10,000 from Ravi, into Bank of Baroda | 72,622         | 1,000       | 0        | 10,000                | 10,000       | 378           |
| 5   | Repayment ₹4,000 from Bank of Baroda             | 68,622         | 1,000       | 0        | 6,000                 | 10,000       | 378           |
| 6   | Transfer ₹5,000 Bank of Baroda → Cash Wallet     | 63,622         | 6,000       | 0        | 6,000                 | 10,000       | 378           |
| 7   | Expense ₹2,000 (credit card)                     | 63,622         | 6,000       | 2,000    | 6,000                 | 10,000       | 2,378         |
| 8   | Card payment ₹2,000 from Bank of Baroda          | 61,622         | 6,000       | 0        | 6,000                 | 10,000       | 2,378         |

Cross-check for Bank of Baroda: 50,000 + 10,000 − 378 + 3,000 + 10,000 − 4,000 − 5,000 − 2,000 = **61,622**. Income and expense totals ignore the deposit, borrowing, repayment, transfer and card payment.

---

## 10. Edit and Delete Behaviour

Because balances are derived, **editing or deleting never needs a manual reversal**: the next calculation reflects the change. The backend only checks that the **resulting state is valid** before saving (DEC-06). Hard deletion removes the document; deletion is blocked only where the rules below say so.

| Operation                                                                    | Allowed?                               | Check                                                                                                                         |
| ---------------------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Edit/delete `income`, `expense` (non-credit), `deposit`, `transfer`          | Yes                                    | Standard ownership and field rules. A resulting negative balance is **permitted**; the UI warns (DEC-06).                     |
| Edit/delete credit-card `expense`                                            | Yes, if valid                          | The card's due after the change (Σ purchases − Σ payments) must not become negative. Otherwise rejected with an explanation.  |
| Change an `expense` between credit-card and other methods                    | Yes                                    | Re-validate ownership; the due check applies to any card losing purchases.                                                    |
| Edit/delete `card_payment`                                                   | Yes, if valid                          | Edited amount must not exceed the card's due calculated without this payment. Deleting increases the due and is always valid. |
| Edit `borrowing`                                                             | Yes, if valid                          | The new amount must not be less than the amount already repaid.                                                               |
| Delete `borrowing`                                                           | **Blocked while any repayment exists** | Reducing it below the repaid amount is not allowed.                                                                           |
| Edit `repayment`                                                             | Yes, if valid                          | Sum of the borrowing's repayments must not exceed its amount.                                                                 |
| Delete `repayment`                                                           | Yes                                    | Outstanding increases.                                                                                                        |
| Change a transaction's `type`                                                | **No**                                 | Delete and recreate.                                                                                                          |
| Edit or delete a transaction that involves an **inactive** account or method | **Blocked until reactivation**          | Confirmed by owner; historical records remain readable.                                                                      |
| Any operation that sets/adjusts a balance directly                           | **Does not exist**                     | DEC-01                                                                                                                        |

The receiving account on a borrowing may be changed after repayments exist;
repayments remain linked to the borrowing and calculated balances follow the
edited receiving account (DEC-25). Repayment edits/deletes are blocked while
the borrowing's receiving account is inactive (DEC-26). CL-11's earlier
statement that repayment chronology is not enforced is superseded by DEC-24.

Cross-record invariants (including credit-card due limits and repayment
overpayment limits) are checked and written in MongoDB transactions. A
per-user `financialRevision` write guard serializes concurrent financial
mutations. The deployment must support replica-set or sharded-cluster
transactions; unsupported deployments fail closed with HTTP 503 rather than
performing unprotected writes (DEC-27). This guard does not store a balance.

---

## 11. Deactivation and Reactivation

Accounts and payment methods are **never deleted** (DEC-04, DEC-06). Their transactions remain in history and stay accessible.

### 11.1 Accounts (DEC-11)

An account **can be deactivated only when all of these hold**:

1. Its current calculated balance is exactly **₹0**.
2. The dues of every credit-card method under it are **₹0**.
3. Outstanding borrowing obligations received into this account are settled. Settled historical borrowing records do not block closure.
4. Its payment methods are clear/settled (for credit cards, due ₹0; the other types carry no obligation).

If any condition fails, deactivation is rejected, and the backend must return a message naming the reason (for example "Balance is ₹6,000; it must be ₹0"). The frontend displays this message. A negative balance also blocks deactivation.

### 11.2 Payment methods

- A credit-card method cannot be deactivated while its due is above ₹0 (clarification CL-06).
- Other method types can be deactivated freely. The automatically created `cash` method follows its account and is not managed separately (clarification CL-05).

### 11.3 Effects and reactivation

- An inactive account or method **cannot be used in any new transaction** (V-09).
- A method is usable only when **both** it and its parent account are active. Deactivating an account does not change its methods' own flags, so reactivating the account restores them (clarification CL-07).
- **Reactivation is permitted** for accounts and methods, with no preconditions (DEC-04).

---

## 12. Indexes

Kept deliberately small; revisit with real data.

| Collection       | Index                                                                                                      | Purpose                                      |
| ---------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `accounts`       | `{ userId: 1, isActive: 1 }`                                                                               | Account lists                                |
| `accounts`       | Unique `{ userId, bankName, accountLast4 }`, partial where `type = "bank"`, case-insensitive on `bankName` | DEC-05 uniqueness                            |
| `paymentmethods` | `{ userId: 1, accountId: 1 }`                                                                              | Methods under an account                     |
| `paymentmethods` | Unique `{ accountId, type }`, partial to supported method types                                                | At most one method of each type per account (DEC-16A) |
| `transactions`   | `{ userId: 1, occurredAt: -1, _id: -1 }`                                                                   | History, recent transactions, monthly ranges |
| `transactions`   | `{ userId: 1, accountId: 1, occurredAt: -1 }`                                                              | Per-account activity                         |
| `transactions`   | `{ userId: 1, toAccountId: 1, occurredAt: -1 }`, partial where `toAccountId` exists                        | Incoming transfers                           |
| `transactions`   | `{ userId: 1, fromAccountId: 1, occurredAt: -1 }`, partial where `fromAccountId` exists                    | Cash sources for deposits                    |
| `transactions`   | `{ userId: 1, type: 1, occurredAt: -1 }`                                                                   | Income/expense totals, borrowing list        |
| `transactions`   | `{ userId: 1, borrowingId: 1 }`, partial where `borrowingId` exists                                        | Repayments per borrowing                     |

---

## 13. User Data Isolation

- Every document carries `userId`; every read, update and delete filters by the authenticated user's `_id` from the existing `protect` middleware.
- Relationship checks (V-01 to V-05) prevent a user from referencing another user's account, method or borrowing.
- Error responses must not reveal whether another user's record exists (SEC-009).

---

## 14. Semester 4 Extension Points

No Semester 4 feature is built here. The design leaves room as follows.

| Future item                                              | How the design accommodates it                                                                                |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Lending and recovery                                     | New transaction types in the same collection, mirroring `borrowing`/`repayment`                               |
| Credit limits, billing cycles, interest, fees, refunds   | New fields on `paymentmethods` and new transaction types; the due formula is extended, not replaced           |
| Budgets, recurring transactions, custom categories       | New collections; categories move from constants to data                                                       |
| Advanced search, analytics, CSV export, statement import | Existing indexes and fields; `type`, `category`, `occurredAt` and account links already present               |
| Custom financial cycles                                  | Change the date range used by summaries; `occurredAt` is already UTC                                          |
| Soft delete or audit history                             | Would require adding a deletion marker and filtering it in every calculation; not done in Semester 3 (DEC-06) |

---

## 15. Open Items

Finalized decisions for transfers, deposits, closure, opening balances,
account identity, income dates and M4/M5 chronology/concurrency are recorded in
[Project-Decisions.md](../04-decisions-and-research/Project-Decisions.md).
Future-dated income is rejected based on the request's explicit calendar-date
offset; expense-date behavior remains timestamp-based.

## 16. Traceability

| Design element   | Requirements                                                           |
| ---------------- | ---------------------------------------------------------------------- |
| `accounts`       | FR-008–FR-015, FR-074, FR-075, DR-002                                  |
| `paymentmethods` | FR-016–FR-023, DR-003                                                  |
| `transactions`   | FR-029–FR-064, FR-068–FR-071, DR-004                                   |
| §9 calculations  | FIN-001–FIN-019                                                        |
| §10–§11          | FR-014, FR-028, FR-033, FR-038, FR-046, FR-053, FR-055, FR-072, FR-073 |

_End of document._
