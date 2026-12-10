# Semester 3 Features

# Semester 3 Feature Specification

## Personal Finance Management and Planning System

| Item                             | Detail                                                                                                                                                                    |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Document                         | `raw/02-requirements/Semester-3-Features.md`                                                                                                                              |
| Version / status                 | 1.1 — Updated for approved decisions DEC-01 to DEC-17 (first issued 1.0, 13 November 2026)                                                                                |
| Date                             | 20 November 2026                                                                                                                                                          |
| Parent document                  | [SRS.md](./SRS.md) — every `FR-`, `FIN-`, `SEC-`, `NFR-`, `DR-` and `UD-` identifier below is defined there                                                               |
| Data model and decisions         | [Database-Design.md](../03-technical-design/Database-Design.md), [Project-Decisions.md](../04-decisions-and-research/Project-Decisions.md) (`DEC-nn`, `CL-nn`, `OPEN-nn`) |
| Roadmap                          | [Semester-4-Roadmap.md](./Semester-4-Roadmap.md)                                                                                                                          |
| Foundation documents (read-only) | Annexure I, Annexure II, Project Overview v1.0                                                                                                                            |

---

## 1. How to Read This Document

This document describes the behaviour of each Semester 3 feature in implementable detail. It does **not** define database schemas, API endpoints, exact validation limits or technology choices; those belong to later design documents.

Each feature has the same structure: description, purpose, user actions, system behaviour, input fields, expected output, validation rules, business rules, acceptance criteria, dependencies, and open decisions.

**Status labels**

| Label          | Meaning                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------- |
| **Confirmed**  | Required by Annexure I, the approved Project Overview or the approved scope clarifications. |
| **Unresolved** | A decision is pending; tracked as `OPEN-nn` in SRS §13 and Project-Decisions §5.            |
| **Proposed**   | A default suggested for approval; not binding.                                              |

Where a feature depends on an open decision, the confirmed behaviour is written as a requirement and the open part is listed separately under **Unresolved implementation decisions**. M2/M3 decisions finalized on 9 December 2026 are reflected below and in DEC-18–DEC-23. Approved decisions are cited as **DEC-nn**.

**Manual-entry-only reminder.** Everything in this document concerns virtual records created manually by the user. No feature contacts a bank, UPI service, card network or payment gateway, and none initiates or verifies a payment.

---

## 2. Core Concepts Used by All Features

### 2.1 Account structure (Confirmed)

| Concept                         | Description                                                                                                                                                                                                                                                                                     | Holds a balance?                                                                                                                     |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Parent Account**              | A manually created account of type **bank**, **cash** or **other**. Fields: name, opening balance (immutable) and, for bank accounts, bank name, the last four digits of the account number and account owner name (DEC-05). Names may repeat; bank name + last four digits is unique per user. | **Yes** — a **calculated** Recorded Balance (DEC-01); never stored                                                                   |
| **Linked Payment Method**       | UPI, Debit Card, Credit Card or Bank Transfer under exactly one Parent Account. A cash account automatically gets a Cash method (DEC-04). A bank account has at most one method per type (DEC-16A); the older several-methods-per-type wording is superseded. | **No** for UPI, Debit Card, Bank Transfer and Cash (they act on the parent's balance). A Credit Card has an Outstanding Due instead. |
| **Credit Card Outstanding Due** | A liability accumulated by credit-card expenses and reduced by bill payments.                                                                                                                                                                                                                   | It is a liability, not a balance.                                                                                                    |

```
SBI — 8293 (Parent Account, bank; calculated balance ₹X)
 ├── UPI           → acts on the SBI — 8293 balance
 ├── Debit Card    → acts on the SBI — 8293 balance
 └── Credit Card   → has its own Outstanding Due; SBI — 8293 balance not reduced at purchase
SBI — 5820 (a separate Parent Account of the same user)
 └── UPI           → acts on the SBI — 5820 balance
Cash Wallet (Parent Account, cash)
 └── Cash          → created automatically; acts on the Cash Wallet balance
```

### 2.2 Effect of each transaction type

| Transaction                                         | Account balance                         | Credit Card Outstanding Due             | Income total                  | Expense total                   |
| --------------------------------------------------- | --------------------------------------- | --------------------------------------- | ----------------------------- | ------------------------------- |
| Income (Cash / UPI / Debit Card / Bank Transfer)    | Increases the account                   | –                                       | Increases                     | –                               |
| Expense via Cash / UPI / Debit Card / Bank Transfer | Decreases the account                   | –                                       | –                             | Increases                       |
| Expense via Credit Card                             | **Unchanged**                           | **Increases**                           | –                             | Increases (at purchase, DEC-08) |
| Credit-Card Bill Payment                            | Decreases the paying account            | Decreases                               | –                             | **No change** (FIN-006)         |
| Transfer                                            | Source decreases, destination increases | –                                       | –                             | –                               |
| Borrowing                                           | Receiving account increases             | – (creates the borrowing's outstanding) | – (a liability, never income) | –                               |
| Borrowing Repayment                                 | Paying account decreases                | – (reduces the borrowing's outstanding) | –                             | **No change** (DEC-07)          |
| Deposit                                             | Target account increases                | –                                       | **No change** (not income)    | –                               |

### 2.3 Worked example (illustrative)

Bank of Baroda opening balance ₹50,000, with UPI and Credit Card linked.

1. Expense ₹378 at "ABC Store" via **UPI** → Bank of Baroda ₹49,622. No real payment occurs; a record is created.
2. Deposit ₹3,000 (source: Friend) → Bank of Baroda ₹52,622. Income total unchanged; opening balance still ₹50,000.
3. Expense ₹2,000 via **Credit Card** → Bank of Baroda stays ₹52,622; Credit Card Outstanding Due ₹2,000.
4. Credit-Card Bill Payment ₹2,000 from Bank of Baroda → Bank of Baroda ₹50,622; Outstanding Due ₹0; the expense total is not increased again.
5. SBI is unaffected by any of these steps.

A longer example that also covers borrowing, repayment and transfers is in [Database-Design.md §9.3](../03-technical-design/Database-Design.md).

### 2.4 Transaction history labels

History must distinguish: **Income, Expense, Transfer, Borrowing, Borrowing Repayment, Credit-Card Bill Payment, Deposit** (FR-061).

### 2.5 Rules that apply to every feature

| Rule                                                                                                                        | Source         |
| --------------------------------------------------------------------------------------------------------------------------- | -------------- |
| Balances, credit-card dues and borrowing outstanding are **calculated**, never stored; the backend returns them for the UI. | DEC-01, FR-075 |
| The opening balance is set at creation and **cannot be edited**. No operation sets or adjusts a balance directly.           | DEC-12, FR-073 |
| Transactions are **permanently deleted**; accounts and payment methods are **deactivated**, never deleted.                  | DEC-06         |
| A negative balance is permitted; the UI **warns** the user.                                                                 | DEC-06         |
| The user enters rupees; amounts are stored as integer paise.                                                                | DEC-03         |
| Dates are stored in UTC and shown in the user's local time. Backdating is allowed.                                          | DEC-14         |
| Inactive accounts and methods cannot be used for new transactions.                                                          | DEC-04         |

---

# MODULE 1 — User Authentication

Module purpose: let each person use the system privately, with their data isolated from other users. Traceability: Overview §8.1; FR-001–FR-007; SEC-001–SEC-004.

## F1.1 User Registration

| Aspect               | Specification                                                                                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | A visitor creates a user account.                                                                                                                                               |
| **Purpose**          | Establish an identity that owns all financial records.                                                                                                                          |
| **User actions**     | Opens the registration page, enters details, submits.                                                                                                                           |
| **System behaviour** | Validates input; rejects a duplicate email; stores the password only as a secure hash; creates the account. Authentication is already implemented and is not modified (DEC-15). |
| **Required inputs**  | Name, email and password, as in the existing implementation.                                                                                                                    |
| **Expected output**  | Confirmation of successful registration, or field-level error messages.                                                                                                         |
| **Validation rules** | Required fields present; identifier format valid; password meets a minimum-strength rule defined in the validation document; duplicate identities refused.                      |
| **Business rules**   | Passwords are never stored or returned in plain text (FR-004, SEC-001, SEC-004).                                                                                                |

**Acceptance criteria**

- AC-F1.1-1: Given valid details, when the visitor registers, then an account is created and no password or hash appears in any response.
- AC-F1.1-2: Given an identity that is already registered, when registration is attempted, then it is refused with a clear message and no second account is created.
- AC-F1.1-3: Given a missing or invalid field, when the form is submitted, then the field error is displayed and nothing is stored.

**Dependencies:** none.
**Deferred:** password reset and email verification (DEC-15). Known issues in the existing code are recorded in Project-Decisions §6.

## F1.2 User Login

| Aspect               | Specification                                                                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Description**      | A registered user signs in.                                                                                                                                                                                        |
| **Purpose**          | Gain access to their own records.                                                                                                                                                                                  |
| **User actions**     | Enters credentials and submits.                                                                                                                                                                                    |
| **System behaviour** | Verifies credentials against the stored hash; establishes an authenticated, time-limited session; opens the user's dashboard. On failure, shows a generic message that does not reveal which credential was wrong. |
| **Required inputs**  | Identifier and password.                                                                                                                                                                                           |
| **Expected output**  | Access to the application, or an authentication error.                                                                                                                                                             |
| **Validation rules** | Both fields required.                                                                                                                                                                                              |
| **Business rules**   | FR-002, SEC-002, SEC-008, SEC-009.                                                                                                                                                                                 |

**Acceptance criteria**

- AC-F1.2-1: Given correct credentials, when the user logs in, then the dashboard is shown with only that user's data.
- AC-F1.2-2: Given incorrect credentials, when the user logs in, then access is denied with a message that does not say which field was wrong.

**Dependencies:** F1.1. **Deferred:** session-expiry handling (Project-Decisions §6).

## F1.3 Logout

| Aspect               | Specification                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------- |
| **Description**      | A signed-in user ends their session.                                                      |
| **User actions**     | Selects Logout.                                                                           |
| **System behaviour** | Ends the session and returns to login. Protected pages and data are no longer accessible. |
| **Expected output**  | Login page shown.                                                                         |

**Acceptance criteria**

- AC-F1.3-1: Given a logged-in user, when they log out, then navigating to a protected page redirects to login.
- AC-F1.3-2: Given a logged-out browser, when a protected API request is made, then it is refused.

**Dependencies:** F1.2.

## F1.4 Protected Routes and User-Specific Data Access

| Aspect               | Specification                                                                                                                                                                                                                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | All application pages and operations other than registration and login require authentication, and all data is private to its owner.                                                                                                                                                           |
| **Purpose**          | Keep each user's finances isolated.                                                                                                                                                                                                                                                            |
| **System behaviour** | The frontend redirects visitors to login (FR-005). The backend independently authenticates every request (FR-006) and verifies ownership of every referenced record, including a payment method's parent account (SEC-003). It does not reveal whether another user's record exists (SEC-009). |
| **Business rules**   | FR-007, SEC-002, SEC-003.                                                                                                                                                                                                                                                                      |

**Acceptance criteria**

- AC-F1.4-1: Given user A and user B, when A requests any record owned by B, then access is denied.
- AC-F1.4-2: Given a request that bypasses the frontend, when it has no valid authentication, then the backend rejects it.
- AC-F1.4-3: Given user A creates a transaction that references one of user B's accounts or payment methods, then the request is rejected.

**Dependencies:** F1.2. Applies to every other feature.

---

# MODULE 2 — Account Management

Module purpose: let the user keep a virtual copy of their own accounts and payment methods, and see their calculated balances and credit dues. Traceability: Annexure I ¶2–¶3; Overview §8.2; FR-008–FR-028, FR-072–FR-075.

## F2.1 Create Parent Account

| Aspect               | Specification                                                                                                                                                                                |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user creates a Parent Account such as "SBI — 8293" or "Cash Wallet". This is a virtual record; no real bank account is contacted.                                                        |
| **Purpose**          | Provide the balance-holding account to which transactions belong.                                                                                                                            |
| **User actions**     | Opens "Add account", chooses the account type, fills the form, submits.                                                                                                                      |
| **System behaviour** | Validates, stores the account for the current user and shows it with a calculated balance equal to the opening balance. For a cash account it also creates the Cash payment method (DEC-04). |

**Input fields**

| Field                                  | Required              | Notes                                                                                                          |
| -------------------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------- |
| Account type                           | Yes                   | `bank`, `cash` or `other`. Cannot be changed later.                                                            |
| Account name                           | Cash/Other only       | Display name. May repeat across accounts. Bank accounts are identified by Bank Name + last four digits.        |
| Bank name                              | Yes for bank accounts | Free text; not connected to any bank.                                                                          |
| Last four digits of the account number | Yes for bank accounts | Exactly four digits. **Only these digits are stored** (DEC-05). Not used for other account types.              |
| Account owner name                     | Optional for banks    | Free text.                                                                                                     |
| Opening balance                        | Yes                   | Non-negative; entered once in rupees. **Cannot be edited after creation** (DEC-12, DEC-21).                    |

| Aspect              | Specification                                                                                                                                                                                                                                                                     |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Expected output** | The new account with its calculated balance.                                                                                                                                                                                                                                      |
| **Business rules**  | FR-008–FR-010, FR-013, FR-074. Bank name + last four digits is unique per user (bank-name comparison ignores case and spaces, CL-01). The same bank with different last four digits is allowed. No full account number, card number, CVV or PIN is requested or stored (SEC-005). |

**Acceptance criteria**

- AC-F2.1-1: Given valid details, when the user creates "Bank of Baroda — 1234" with opening balance ₹50,000, then its calculated balance is ₹50,000.
- AC-F2.1-2: Given the user has "SBI — 8293", when they create "SBI — 5820", then both accounts exist with separate balances.
- AC-F2.1-3: Given the user has "SBI — 8293", when they create another bank account with bank name "SBI" and last four digits 8293, then it is rejected with a clear message.
- AC-F2.1-4: Given a bank account without its last four digits, then creation is rejected.
- AC-F2.1-5: Given two accounts with the same display name but different identities, then both are accepted.
- AC-F2.1-6: Given a cash account is created, then it needs no bank details and a Cash payment method exists automatically.
- AC-F2.1-7: Given any account form, then no field asks for a full account number, card number, CVV or PIN.

**Dependencies:** F1.4. Bank Name + exactly four digits are required and uniquely identify a bank account; owner name is optional. Opening balance must be non-negative. One method per type follows DEC-16A; older conflicting wording is superseded (DEC-21, DEC-22).

## F2.2 View Accounts and Calculated Balances

| Aspect               | Specification                                                                                                                                                                                                                                                                                                                                                                                                     |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | A list of the user's Parent Accounts, each with its calculated balance and its Linked Payment Methods, plus an account detail view.                                                                                                                                                                                                                                                                               |
| **Purpose**          | Answer "how much do I have in each account?"                                                                                                                                                                                                                                                                                                                                                                      |
| **System behaviour** | The **backend calculates** each balance from the opening balance and the affecting transactions (FIN-001) and returns it, so the frontend can show it in account lists, account details and dashboards (FR-075). The same logic serves every screen (FIN-012). Each credit-card due is shown separately (FIN-014). Inactive accounts are visibly marked. A negative balance is shown with a **warning** (DEC-06). |
| **Business rules**   | FR-011, FR-015, FR-018, FR-057, FR-075.                                                                                                                                                                                                                                                                                                                                                                           |

**Acceptance criteria**

- AC-F2.2-1: Given Bank of Baroda ₹50,000 and a ₹378 UPI expense, then the account shows ₹49,622.
- AC-F2.2-2: Given Bank of Baroda and SBI each have a UPI method, when an expense is recorded through Bank of Baroda's UPI, then SBI's balance does not change.
- AC-F2.2-3: Given a ₹2,000 credit-card expense on a card under Bank of Baroda, then Bank of Baroda's balance is unchanged and the card's Outstanding Due is ₹2,000.
- AC-F2.2-4: The balance shown on the Accounts screen equals the balance shown on the dashboard.
- AC-F2.2-5: Given an account's calculated balance is below ₹0, then the UI shows a warning and the account is still usable.

**Dependencies:** F2.1, F2.5. **Unresolved:** UD-012 (dashboard presentation of liabilities, deferred to UI design).

## F2.3 Edit Parent Account

| Aspect               | Specification                                                                                                                                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user changes the details of an existing Parent Account.                                                                                                                                                                                 |
| **System behaviour** | Editable: account name, owner name and, for bank accounts, bank name and last four digits (uniqueness re-checked). **Not editable:** account type and **opening balance** (DEC-12, CL-02). Changing display details never changes balances. |
| **Business rules**   | FR-012, FR-013, FR-074, FR-073.                                                                                                                                                                                                             |

**Acceptance criteria**

- AC-F2.3-1: Given an account's name is edited, then balances and historical transactions are unchanged.
- AC-F2.3-2: Given a request to change an account's opening balance, then it is rejected and the opening balance stays as created.
- AC-F2.3-3: Given an edit that makes two bank accounts share the same bank name and last four digits, then it is rejected.
- AC-F2.3-4: Given another user's account, then the edit is refused (AC-F1.4-1).

**Dependencies:** F2.1.

## F2.4 Deactivate and Reactivate Parent Account

| Aspect               | Specification                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user retires an account, or brings a retired account back.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **Purpose**          | Close an account without destroying its history, and only when nothing is left owing or held in it.                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **System behaviour** | **Deactivation is allowed only when** (DEC-11, FR-072): the calculated balance is exactly **₹0**; the dues of its credit-card methods are **₹0**; and outstanding borrowings received into it are settled (DEC-20). Settled historical borrowing records do not block closure. If any condition fails, the backend rejects the request with a reason and the frontend displays it. Historical records stay accessible. An inactive account cannot be used for new transactions. **Reactivation is permitted** with no preconditions. |
| **Business rules**   | FR-014, FR-072, DR-009.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

**Acceptance criteria**

- AC-F2.4-1: Given an account with balance ₹0 and no card dues, when deactivated, then it becomes inactive and its past transactions remain visible.
- AC-F2.4-2: Given an account with balance ₹6,000, when deactivation is attempted, then it is blocked and the message states the balance.
- AC-F2.4-3: Given a credit card under the account with a due of ₹2,000, then deactivation is blocked and the message names the card due.
- AC-F2.4-4: Given an account with a negative balance, then deactivation is blocked.
- AC-F2.4-5: Given an inactive account, then it cannot be chosen for a new transaction.
- AC-F2.4-6: Given an inactive account, when reactivated, then it can be used again.
- AC-F2.4-7: Editing or deleting a transaction involving an inactive account is blocked until reactivation; history remains readable (DEC-20).
- AC-F2.4-8: A zero-balance account with an outstanding borrowing received into it cannot be deactivated; after repayment settles the borrowing, the account can be deactivated and the historical borrowing remains accessible (DEC-20).

**Dependencies:** F2.1, F2.8.

## F2.5 Create Linked Payment Method

| Aspect               | Specification                                                                                                                                                                                                                                                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | Under a Parent Account, the user adds a UPI, Debit Card, Credit Card or Bank Transfer record. This is a virtual record only; no real UPI ID, card or payment system is involved.                                                                                                                                             |
| **Purpose**          | Let the user say how each transaction was made, while keeping the money in one place (the parent).                                                                                                                                                                                                                           |
| **User actions**     | Opens an account, selects "Add payment method", chooses a type, enters a label, saves.                                                                                                                                                                                                                                       |
| **System behaviour** | Creates the method and attaches it to exactly one Parent Account for its whole life (FR-017). UPI, Debit Card and Bank Transfer get no balance (FR-020). A Credit Card gets an Outstanding Due (FR-024). The Cash method of a cash account is created automatically with the account and cannot be created manually (CL-05). |

**Input fields**

| Field               | Required             | Notes                                                                                            |
| ------------------- | -------------------- | ------------------------------------------------------------------------------------------------ |
| Parent Account      | Yes                  | Must belong to the user and be active.                                                           |
| Payment method type | Yes                  | UPI, Debit Card, Credit Card or Bank Transfer. Cannot be changed later.                          |
| Label               | Yes                  | Non-sensitive and distinct within the account and type, for example "SBI UPI — Phone 1" (CL-04). |
| Last four digits    | Optional, cards only | Never a full card number.                                                                        |
| Opening due         | Optional, credit cards only | Integer paise, non-negative, default `0`; set once at card creation and immutable afterwards (DEC-17). |

| Aspect             | Specification                                                                                                                                                     |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Business rules** | FR-016, FR-017, FR-020–FR-022, FIN-003, FIN-016. No CVV, PIN or full card number (SEC-005). A credit card may initialize its due with `openingDuePaise`; the amount is neither income nor expense (DEC-17). |

**Acceptance criteria**

- AC-F2.5-1: Given "SBI — 8293", when UPI, Debit Card and Credit Card are added, then all three appear under that account only.
- AC-F2.5-2: Given a UPI method is created, then no separate balance exists for it.
- AC-F2.5-3: Given two UPI methods with different labels under one account, then both are accepted; two with the same type and label are rejected.
- AC-F2.5-4: Given SBI — 5820 also has a UPI method, then it is distinct from SBI — 8293's UPI and neither interferes with the other.
- AC-F2.5-5: Given a payment-method form, then no field asks for a CVV, PIN or full card number.
- AC-F2.5-6: Given a cash account, then a Cash method already exists and the user cannot add a second one.
- AC-F2.5-7: Given an `other` account, no linked payment methods or submethods are available.

**Dependencies:** F2.1.

## F2.6 View, Edit, Deactivate and Reactivate Linked Payment Methods

| Aspect               | Specification                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user reviews the methods under each Parent Account and can rename, deactivate or reactivate them.                                                                                                                                                                                                                                                                                                                                        |
| **System behaviour** | Editing a label changes only the label (uniqueness re-checked). Deactivating a method preserves its history. An inactive method cannot be used for new transactions; a method is usable only when it **and** its parent account are active (CL-07). A credit-card method cannot be deactivated while its due is above ₹0 (CL-06). The automatic Cash method follows its account (CL-05). A method cannot be moved to another parent (CL-14). |
| **Business rules**   | FR-018, FR-019, FR-021.                                                                                                                                                                                                                                                                                                                                                                                                                      |

**Acceptance criteria**

- AC-F2.6-1: Given a method's label is edited, then past transactions show the new label and their effects are unchanged.
- AC-F2.6-2: Given a method is deactivated, then past transactions that used it are unchanged and new transactions cannot use it.
- AC-F2.6-3: Given a credit card with a due above ₹0, then deactivating it is blocked with an explanation.
- AC-F2.6-4: Given a deactivated method, when reactivated, then it can be used again.
- AC-F2.6-5: Given an account is deactivated and later reactivated, then its methods' own active flags are as they were before.

**Dependencies:** F2.5.

## F2.7 Payment Method and Account Selection in Transactions

| Aspect               | Specification                                                                                                                                                                                                                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | Wherever a transaction records a payment method, the user first selects a Parent Account and then a payment method belonging to it.                                                                                                                                                                |
| **Purpose**          | Preserve the association between each parent and its methods, and show which method was used.                                                                                                                                                                                                      |
| **System behaviour** | The method selector lists only active methods under the selected active parent. If the account is changed, the method must be re-selected. The backend independently rejects a mismatched pair (FR-023). The method is stored with the transaction and shown in history and detail views (FR-064). |

**Acceptance criteria**

- AC-F2.7-1: Given the user selects SBI — 5820, then SBI — 8293's methods are not offered.
- AC-F2.7-2: Given a request that pairs SBI — 5820 with a method belonging to SBI — 8293, then the backend rejects it.
- AC-F2.7-3: Given a saved transaction, then its detail view shows the payment method used.
- AC-F2.7-4: Given an inactive method, then it is not offered and a request using it is rejected.

**Dependencies:** F2.1, F2.5. Used by F3.1, F4.1 and their edit features.

## F2.8 Credit Card Outstanding Due

| Aspect               | Specification                                                                                                                                                                                            |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | For each Credit Card the system calculates and displays an Outstanding Due that grows with credit-card expenses and shrinks with bill payments.                                                          |
| **Purpose**          | Show what the user owes on each card without pretending the money has left the bank account.                                                                                                             |
| **System behaviour** | Outstanding Due = opening due + credit-card expenses − bill payments (FIN-002). The opening due is entered when the card is created. It is shown separately from the parent's balance and is neither income nor expense (DEC-17, FIN-014). Semester 3 has no interest, billing cycles, credit limits or late fees (DEC-08). |

**Acceptance criteria**

- AC-F2.8-1: Given a ₹2,000 expense via Credit Card, then that card's due increases by ₹2,000 and the parent's balance is unchanged.
- AC-F2.8-2: Given two Credit Cards under different parents, then each shows its own due.
- AC-F2.8-3: Given a credit-card expense is deleted, then the due decreases accordingly, unless that would make the due negative, in which case the deletion is rejected (FR-028).

**Dependencies:** F2.5, F4.1. **Unresolved:** UD-012 (aggregate presentation).

## F2.9 Credit-Card Bill Payment (Supporting)

| Aspect               | Specification                                                                                                                                                                                                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user records that they paid some or all of a Credit Card's Outstanding Due from one of their own accounts. This is a record only; no payment is made.                                                                                                                        |
| **Purpose**          | Keep dues from growing indefinitely and keep the paying account's balance correct.                                                                                                                                                                                               |
| **User actions**     | Selects a Credit Card, enters the amount, date/time and paying account, and saves. Can later edit or delete the payment.                                                                                                                                                         |
| **System behaviour** | Decreases the card's Outstanding Due and decreases the paying account's calculated balance by the same amount, as one transaction (FIN-005). The payment is not income and creates **no second expense** (FR-027, FIN-006). It appears in history as a Credit-Card Bill Payment. |

**Input fields**

| Field          | Required | Notes                                                                                                |
| -------------- | -------- | ---------------------------------------------------------------------------------------------------- |
| Credit Card    | Yes      | Must belong to the user and be active.                                                               |
| Amount         | Yes      | Valid positive amount; **must not exceed the card's outstanding due**. Partial payments are allowed. |
| Date and time  | Yes      | Backdating allowed; current backend rejects future timestamps.                                        |
| Paying account | Yes      | Any of the user's own active accounts (CL-08).                                                       |
| Notes          | Optional |                                                                                                      |

**Acceptance criteria**

- AC-F2.9-1: Given a card due of ₹2,000, when a ₹2,000 bill payment is recorded from Bank of Baroda, then the due is ₹0 and Bank of Baroda's balance falls by ₹2,000.
- AC-F2.9-2: Given the payment above, then neither income nor expense totals change because of it.
- AC-F2.9-3: Given a ₹1,000 payment against a ₹2,000 due, then the due becomes ₹1,000.
- AC-F2.9-4: Given a payment above the outstanding due, then it is rejected.
- AC-F2.9-5: Given a payment is edited to an amount above the due calculated without it, then the edit is rejected; deleting a payment increases the due.
- AC-F2.9-6: Given a failure while saving, then neither the due nor the balance changes.

**Dependencies:** F2.5, F2.8.

---

# MODULE 3 — Income Management

Module purpose: record money received. Traceability: Annexure I ¶2; Overview §8.3; FR-029–FR-033.

## F3.1 Add Income

| Aspect               | Specification                                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user records money received and classified as income.                                                                                   |
| **Purpose**          | Build an accurate income history and keep account balances current.                                                                         |
| **User actions**     | Opens "Add income", fills the form, saves.                                                                                                  |
| **System behaviour** | Validates, stores the transaction, increases the Recorded Balance of the selected Parent Account, and includes the amount in income totals. |

**Input fields**

| Field                | Required | Notes                                                                                               |
| -------------------- | -------- | --------------------------------------------------------------------------------------------------- |
| Amount               | Yes      | A valid positive monetary value.                                                                    |
| Date                 | Yes      | Backdating allowed; calendar date must be today or earlier in the request's explicit UTC offset (DEC-23). |
| Time                 | Yes      | Captured with the date.                                                                             |
| Category             | Yes      | From the predefined income list: Salary, Business, Interest, Gift, Other (DEC-13).                  |
| Parent Account       | Yes      | The account that receives the money.                                                                |
| Payment method       | Yes      | Cash, UPI or Debit Card belonging to the parent. A Credit Card is not available for income (CL-09). |
| Description / source | Optional | The source or payer.                                                                                |

| Aspect              | Specification                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| **Expected output** | The saved income and the updated Recorded Balance.                                                   |
| **Business rules**  | FR-029–FR-031, FR-039, FR-023, FIN-001, FIN-013. Borrowed money is never entered as income (FR-048). |

**Acceptance criteria**

- AC-F3.1-1: Given Bank of Baroda ₹50,000, when ₹10,000 income is recorded via UPI, then the balance is ₹60,000 and the income total increases by ₹10,000.
- AC-F3.1-2: Given a missing amount, account or category, then the form is rejected with field errors and nothing is stored.
- AC-F3.1-3: Given a payment method that does not belong to the selected parent, then the transaction is rejected.
- AC-F3.1-4: Given the income was received via UPI, then SBI's balance is unaffected.
- AC-F3.1-5: Given today's date, including a time later today, then the income is accepted.
- AC-F3.1-6: Given a past date, then the income is accepted.
- AC-F3.1-7: Given a future calendar date, then the backend rejects the request even when submitted directly to the API.

**Dependencies:** F2.1, F2.5, F2.7.

## F3.2 Edit Income

| Aspect               | Specification                                                                                                                                                                            |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user corrects an existing income transaction.                                                                                                                                        |
| **System behaviour** | The original effect is reversed and the corrected effect applied (FIN-010), so balances and totals stay consistent. This includes a change of amount, account, method, category or date. |

**Acceptance criteria**

- AC-F3.2-1: Given a ₹10,000 income is edited to ₹8,000, then the account balance and income total each decrease by ₹2,000.
- AC-F3.2-2: Given an income's account is changed from Bank of Baroda to SBI, then Bank of Baroda decreases and SBI increases by the amount, and the payment method must be re-selected under SBI.
- AC-F3.2-3: Given another user's transaction, then the edit is refused.
- AC-F3.2-4: Given a future calendar date, then editing the income is rejected and its existing amount and balance effect remain unchanged.

**Dependencies:** F3.1.

## F3.3 Delete Income

| Aspect               | Specification                                                                                                                                                                                                                                         |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user removes an income transaction.                                                                                                                                                                                                               |
| **System behaviour** | The transaction is **permanently deleted** (hard delete, DEC-06). Balances and totals no longer include it, because they are calculated (FIN-010). If the deletion leaves an account balance negative, it is still allowed and the UI warns the user. |

**Acceptance criteria**

- AC-F3.3-1: Given a ₹10,000 income is deleted, then the account balance decreases by ₹10,000 and the income total decreases by ₹10,000.
- AC-F3.3-2: Given a confirmation step exists, then deletion happens only after it.
- AC-F3.3-3: Given the deleted income, then it no longer appears in history or detail views.
- AC-F3.3-4: Given the deletion leaves the balance below ₹0, then it is allowed and a warning is shown.
- AC-F3.3-5: Given an income on an inactive account, deletion is blocked until reactivation; the record remains readable (DEC-20).

**Dependencies:** F3.1.

---

# MODULE 4 — Expense Management

Module purpose: record money spent. Traceability: Annexure I ¶2; Overview §8.4; FR-034–FR-038.

## F4.1 Add Expense

| Aspect               | Specification                                                                                                                                                                                                                                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user records money spent.                                                                                                                                                                                                                                                                                                                                       |
| **Purpose**          | Build an accurate spending history and keep balances and dues correct.                                                                                                                                                                                                                                                                                              |
| **User actions**     | Opens "Add expense", fills the form, saves.                                                                                                                                                                                                                                                                                                                         |
| **System behaviour** | Validates and stores the transaction. For **Cash, UPI, Debit Card, Bank Transfer or Netbanking** it decreases the Parent Account's Recorded Balance. For a **Credit Card** it increases that card's Outstanding Due and leaves the parent's balance unchanged (FR-036, FR-024). It contributes to expense totals at the time of purchase (DEC-08). No payment is actually made. Future timestamps are rejected by the backend and frontend; backdating is allowed. |

**Input fields**

| Field               | Required | Notes                                                                                                                                                    |
| ------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Amount              | Yes      | A valid positive monetary value.                                                                                                                         |
| Date and time       | Yes      | Backdating allowed; current backend rejects future timestamps. Income alone uses DEC-23 calendar-date validation.                                     |
| Category            | Yes      | From the predefined expense list: Food, Groceries, Transport, Fuel, Rent, Utilities, Shopping, Health, Education, Entertainment, Travel, Other (DEC-13). |
| Parent Account      | Yes      |                                                                                                                                                          |
| Payment method      | Yes      | Cash, UPI, Debit Card, Credit Card, Bank Transfer or Netbanking, belonging to the selected parent. |
| Description / payee | Optional | For example "ABC Store".                                                                                                                                 |

| Aspect               | Specification                                                                                                                                            |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Expected output**  | The saved expense; the updated parent balance, or the updated credit due.                                                                                |
| **Validation rules** | Required fields present; amount valid; method belongs to parent. An expense that leaves a balance negative is permitted; the UI warns the user (DEC-06). |
| **Business rules**   | FR-034–FR-036, FR-023, FR-064, FIN-001–FIN-004, FIN-013.                                                                                                 |

**Acceptance criteria**

- AC-F4.1-1: Given Bank of Baroda ₹50,000, when ₹378 is spent at ABC Store via UPI, then the balance is ₹49,622 and the expense total increases by ₹378.
- AC-F4.1-2: Given a Debit Card expense of ₹500 on Bank of Baroda, then the balance falls by ₹500.
- AC-F4.1-3: Given a ₹2,000 expense via Credit Card, then the card's due increases by ₹2,000 and Bank of Baroda's balance is unchanged.
- AC-F4.1-4: Given an expense recorded against Bank of Baroda, then SBI's balance and methods are unaffected.
- AC-F4.1-5: Given a saved expense, then the payment method used is visible in history and detail.

**Dependencies:** F2.1, F2.5, F2.7, F2.8.

## F4.2 Edit Expense

| Aspect               | Specification                                                                                                                     |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user corrects an existing expense.                                                                                            |
| **System behaviour** | The original effect is reversed and the corrected effect applied (FIN-010), including when the payment method or account changes. |

**Acceptance criteria**

- AC-F4.2-1: Given a ₹378 UPI expense is edited to ₹400, then the parent balance falls by a further ₹22 and the expense total rises by ₹22.
- AC-F4.2-2: Given a UPI expense is changed to Credit Card, then the parent balance is restored by the amount and the card's due increases by the amount.
- AC-F4.2-3: Given a Credit Card expense is changed to UPI, then the card's due decreases by the amount and the parent balance falls by the amount.
- AC-F4.2-4: Given a credit-card expense is reduced or moved to another method so that the card's due would become negative (because payments already exceed the remaining purchases), then the edit is rejected with an explanation (DEC-06).

**Dependencies:** F4.1.

## F4.3 Delete Expense

| Aspect               | Specification                                                                                                                                                                                                                                                              |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user removes an expense.                                                                                                                                                                                                                                               |
| **System behaviour** | The expense is **permanently deleted** (DEC-06). A UPI/Debit/Cash/Bank Transfer expense no longer reduces the parent balance; a credit-card expense no longer adds to the card's due. A credit-card expense whose deletion would make the card's due negative is rejected. |

**Acceptance criteria**

- AC-F4.3-1: Given a ₹378 UPI expense is deleted, then the balance increases by ₹378 and the expense total decreases by ₹378.
- AC-F4.3-2: Given a ₹2,000 credit-card expense is deleted with no payments recorded, then the card's due decreases by ₹2,000 and the parent balance is unchanged.
- AC-F4.3-3: Given a ₹2,000 credit-card expense and a ₹2,000 card payment, when the expense is deleted, then the deletion is rejected with an explanation (the due would become negative).
- AC-F4.3-4: Given an expense on an inactive account, deletion is blocked until reactivation; history remains readable (DEC-20).

**Dependencies:** F4.1.

---

# Shared Capability — Categories

| Aspect                 | Specification                                                                                                    |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Description**        | Every income and expense transaction carries a category selected from predefined constants (FR-039, DEC-13).     |
| **Purpose**            | Organise records for summaries.                                                                                  |
| **Income categories**  | Salary, Business, Interest, Gift, Other                                                                          |
| **Expense categories** | Food, Groceries, Transport, Fuel, Rent, Utilities, Shopping, Health, Education, Entertainment, Travel, Other     |
| **Not covered**        | Custom categories (Semester 4). Transfers, deposits, borrowings, repayments and card payments carry no category. |

**Acceptance criteria**

- AC-CAT-1: Given the income form, then only income categories can be selected; given the expense form, only expense categories.
- AC-CAT-2: Given an income or expense with no category, or with a category from the other list, then it is rejected.

---

# Supporting Functionality — Account Transfers

Transfers are supporting functionality, not a main module. Traceability: Annexure I ¶1; Overview §8.5; FR-040–FR-046; DEC-09.

## SF-1 Record an Internal Transfer

| Aspect               | Specification                                                                                                                                                                                                                                 |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user records moving money between two of their own Parent Accounts, for example withdrawing cash from a bank account. This is a record only.                                                                                              |
| **Purpose**          | Keep balances correct without distorting income and expense figures.                                                                                                                                                                          |
| **User actions**     | Opens "Transfer", selects the source and destination accounts, enters an amount and date/time, saves.                                                                                                                                         |
| **System behaviour** | Creates **one** transaction with a source and a destination (DEC-09). The source balance decreases and the destination balance increases by the same amount. The transfer is neither income nor expense. It appears in history as a Transfer. |

**Input fields**

| Field                      | Required | Notes                                                          |
| -------------------------- | -------- | -------------------------------------------------------------- |
| Source Parent Account      | Yes      | Must belong to the user and be active.                         |
| Destination Parent Account | Yes      | Must belong to the user, be active and differ from the source. |
| Amount                     | Yes      | Valid positive amount.                                         |
| Date and time              | Yes      | Backdating allowed; current backend rejects future timestamps. Expense-date behavior is unchanged by DEC-23. |
| Notes                      | Optional | A transfer records no payment method (CL-10).                  |

| Aspect               | Specification                                                                                                                                                                                         |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Validation rules** | Source and destination must differ; both must belong to the user and be active; the amount must be valid. A transfer that leaves the source negative is permitted and the UI warns the user (DEC-06). |
| **Business rules**   | FR-040–FR-045, FIN-007, FIN-013. Transfers occur between Parent Accounts, not between payment methods.                                                                                                |

**Acceptance criteria**

- AC-SF1-1: Given Bank of Baroda ₹50,000 and Cash Wallet ₹1,000, when ₹5,000 is transferred from Bank of Baroda to Cash Wallet, then Bank of Baroda is ₹45,000 and Cash Wallet is ₹6,000.
- AC-SF1-2: Given the transfer above, then income and expense totals are unchanged.
- AC-SF1-3: Given the same account as source and destination, then the transfer is rejected.
- AC-SF1-4: Given a failure while saving, then neither balance changes (a transfer is one record).
- AC-SF1-5: Given the transfer, then history shows it as a Transfer.
- AC-SF1-6: Given an inactive source or destination, then the transfer is rejected.

**Dependencies:** F2.1.

## SF-2 Edit and Delete a Transfer

| Aspect               | Specification                                                                                                                                                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user corrects or removes a transfer (DEC-06, DEC-09).                                                                                                                                                                        |
| **System behaviour** | Editing may change the amount, accounts, date/time or notes; deleting removes the transfer permanently. Both affected balances are recalculated and remain correct. A resulting negative balance is permitted with a UI warning. |

**Acceptance criteria**

- AC-SF2-1: Given a ₹5,000 transfer from Bank of Baroda to Cash Wallet is edited to ₹3,000, then Bank of Baroda increases by ₹2,000 and Cash Wallet decreases by ₹2,000.
- AC-SF2-2: Given the destination is changed from Cash Wallet to SBI — 8293, then Cash Wallet loses the amount and SBI — 8293 gains it.
- AC-SF2-3: Given the transfer is deleted, then both balances return to their values before the transfer.
- AC-SF2-4: Editing or deleting a transfer involving an inactive account is blocked until reactivation; history remains readable (DEC-20).

**Dependencies:** SF-1.

## SF-3 Record a Deposit

| Aspect               | Specification                                                                                                                                                                                         |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user records money added to an account that is neither income nor a loan (DEC-10). This is a record only.                                                                                         |
| **Purpose**          | Let the account balance rise through a valid transaction, without editing the balance and without inflating income totals.                                                                            |
| **User actions**     | Opens "Deposit", selects the target account, amount, date/time and source, optionally adds notes, saves. Can later edit or delete the deposit.                                                        |
| **System behaviour** | Increases the target account's calculated balance. The deposit is **not income**, creates **no liability** and never changes the opening balance. It appears in history as a Deposit with its source. |

**Input fields**

| Field          | Required | Notes                                                |
| -------------- | -------- | ---------------------------------------------------- |
| Target account | Yes      | Must belong to the user and be active.               |
| Amount         | Yes      | Valid positive amount.                               |
| Date and time  | Yes      | Backdating allowed; current backend rejects future timestamps. |
| Source         | Yes      | **Friend**, **Cash deposit to bank** or **Unknown**. |
| Notes          | Optional |                                                      |

| Aspect             | Specification                                                                                                                                                                                                                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Business rules** | FR-068–FR-071, FIN-001, FIN-013, FIN-019. A deposit from a friend is not a loan; if the money must be repaid, it should be recorded as a **borrowing**. For "Cash deposit to bank", select an owned Cash source and Bank target; decrease Cash and increase Bank by the same amount (DEC-19). |

**Acceptance criteria**

- AC-SF3-1: Given Bank of Baroda with opening balance ₹50,000, when a ₹3,000 deposit (Friend) is recorded, then its balance is ₹53,000, the income total is unchanged and the opening balance is still ₹50,000.
- AC-SF3-2: Given the deposit, then history shows it labelled Deposit with its source.
- AC-SF3-3: Given the deposit is edited to ₹2,000, then the balance is ₹52,000; given it is deleted, the balance is ₹50,000.
- AC-SF3-4: Given a deposit without a source, or with a source other than the three approved ones, then it is rejected.
- AC-SF3-5: Given an inactive target account, then the deposit is rejected.
- AC-SF3-6: Given a deposit is deleted and the balance becomes negative, then the deletion is allowed and the UI warns the user.
- AC-SF3-7: Given the application, then no operation increases or decreases a balance except by recording a valid transaction.
- AC-SF3-8: Given a Cash-to-Bank deposit, then the selected Cash account decreases and the selected Bank account increases by the same amount; income and expense totals remain unchanged.
- AC-SF3-9: Given a Cash-to-Bank deposit with a missing, foreign, inactive or non-Cash source, or non-Bank target, then it is rejected.

**Dependencies:** F2.1. Editing or deleting deposits involving inactive accounts is blocked until reactivation (DEC-20).

---

# MODULE 5 — Borrowed Money Management

Module purpose: track money the user has borrowed and repaid. Borrowed money is a liability, not income. Traceability: Annexure I ¶1–¶2; Overview §8.6; FR-047–FR-055; DEC-07.

## F5.1 Record Borrowing

| Aspect               | Specification                                                                                                                                                                                 |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user records money borrowed from another person.                                                                                                                                          |
| **Purpose**          | Remember what is owed and to whom, and show the money in the receiving account.                                                                                                               |
| **User actions**     | Opens "Add borrowing", fills the form, saves.                                                                                                                                                 |
| **System behaviour** | Stores the borrowing, increases the **receiving account's** balance, and shows an outstanding amount equal to the borrowed amount. A borrowing is a liability and is **not income** (FR-048). |

**Input fields**

| Field                  | Required | Notes                                           |
| ---------------------- | -------- | ----------------------------------------------- |
| Lender (person's name) | Yes      |                                                 |
| Amount                 | Yes      | Valid positive amount.                          |
| Date                   | Yes      | Backdating allowed, but not earlier than the linked borrowing; future timestamps are rejected (DEC-24). |
| Receiving account      | Yes      | Must belong to the user and be active.          |
| Notes                  | Optional |                                                 |

**Acceptance criteria**

- AC-F5.1-1: Given a ₹10,000 borrowing from "Ravi" into Bank of Baroda, then the outstanding amount is ₹10,000 and Bank of Baroda's balance rises by ₹10,000.
- AC-F5.1-2: Given the borrowing, then income totals do not increase.
- AC-F5.1-3: Given a missing lender, amount, date or receiving account, then the entry is rejected.

**Dependencies:** F1.4, F2.1.

## F5.2 Record Repayment

| Aspect               | Specification                                                                                                                                                                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Description**      | The user records paying back part or all of a borrowing.                                                                                                                                                                                                                             |
| **User actions**     | Selects a borrowing, enters amount, date and paying account, saves.                                                                                                                                                                                                                  |
| **System behaviour** | Records the repayment against that borrowing, reducing its outstanding amount and the **paying account's** balance. Partial repayments are supported (FR-050). The repayment stays linked to its borrowing (FR-053), and its date cannot precede the borrowing date (DEC-24). A repayment is **not an expense**. **Overpayment is rejected.** |

**Input fields:** Borrowing (required), amount (required), date (required), paying account (required; the user's own active account), notes (optional).

**Acceptance criteria**

- AC-F5.2-1: Given a ₹10,000 borrowing, when ₹4,000 is repaid from Bank of Baroda, then the outstanding amount is ₹6,000 and Bank of Baroda's balance falls by ₹4,000.
- AC-F5.2-2: Given a further ₹6,000 repayment, then the outstanding amount is ₹0.
- AC-F5.2-3: Given a repayment that references another user's borrowing, then it is rejected.
- AC-F5.2-4: Given a repayment above the outstanding amount, then it is rejected.
- AC-F5.2-5: Given a repayment, then the expense total does not change.

**Dependencies:** F5.1.

## F5.3 View Totals and Outstanding Amount

| Aspect               | Specification                                                                                         |
| -------------------- | ----------------------------------------------------------------------------------------------------- |
| **Description**      | Shows total borrowed, total repaid and outstanding amount, for each borrowing and for all borrowings. |
| **System behaviour** | Outstanding = total borrowed − total repaid (FIN-009), calculated by the backend (FR-075).            |

**Acceptance criteria**

- AC-F5.3-1: Given borrowings of ₹10,000 and ₹5,000 and repayments of ₹4,000, then the totals show ₹15,000 borrowed, ₹4,000 repaid and ₹11,000 outstanding.
- AC-F5.3-2: The values equal those shown on any other screen that displays them (FIN-012).

**Dependencies:** F5.1, F5.2.

## F5.4 Repayment History

| Aspect          | Specification                                   |
| --------------- | ----------------------------------------------- |
| **Description** | For each borrowing, a dated list of repayments. |

**Acceptance criteria**

- AC-F5.4-1: Given a borrowing with three repayments, then all three are listed with amount, date and paying account.
- AC-F5.4-2: Repayments of one borrowing are not shown under another.

**Dependencies:** F5.2.

## F5.5 Edit or Delete Borrowing and Repayment

| Aspect               | Specification                                                                                                                                                                                                                                                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Description**      | The user corrects or removes a borrowing or a repayment (DEC-06, DEC-07).                                                                                                                                                                                                                                                                        |
| **System behaviour** | A borrowing can be edited, including changing its receiving account after repayments exist (DEC-25), but its amount cannot be set below the amount already repaid, and it **cannot be deleted while repayments exist**. A repayment can be edited or deleted provided the borrowing's total repayments do not exceed its amount; deleting a repayment increases the outstanding amount. Repayment dates cannot precede the borrowing date (DEC-24). Repayment edits/deletes are blocked until reactivation if the borrowing's receiving account is inactive (DEC-26). Account balances are recalculated. |

**Acceptance criteria**

- AC-F5.5-1: Given a ₹10,000 borrowing with ₹4,000 repaid, when its amount is edited to ₹3,000, then the edit is rejected.
- AC-F5.5-2: Given the same borrowing, when deletion is attempted, then it is rejected with an explanation.
- AC-F5.5-3: Given a borrowing with no repayments, then it can be deleted and the receiving account's balance falls by its amount.
- AC-F5.5-4: Given a ₹4,000 repayment is edited to ₹12,000 against a ₹10,000 borrowing, then the edit is rejected.
- AC-F5.5-5: Given a repayment is deleted, then the outstanding amount increases and the paying account's balance rises by that amount.
- AC-F5.5-6: Given repayments exist, when the borrowing receiving account is changed, then the borrowing balance moves to the new account and repayment records remain linked.
- AC-F5.5-7: Given the borrowing receiving account is inactive, then edits/deletes of linked repayments are rejected while repayment history remains readable.

**Dependencies:** F5.1, F5.2.

---

# MODULE 6 — Dashboard and Transaction History

Module purpose: show the user their financial position and activity. History is basic in Semester 3. Traceability: Annexure I ¶2–¶3; Overview §8.7; FR-056–FR-064.

## F6.1 Dashboard — Income and Expense Totals

| Aspect               | Specification                                                                                                                                                                                            |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | Total recorded income and total recorded expenses for a default or selected period.                                                                                                                      |
| **System behaviour** | Totals include only income and expense transactions (FIN-013). Deposits, transfers, borrowings, repayments and card payments are excluded. Credit-card purchases count as expenses at purchase (DEC-08). |
| **Period**           | Calendar months, from the 1st to the last day in the user's local time (DEC-14).                                                                                                                         |

**Acceptance criteria**

- AC-F6.1-1: Given ₹10,000 income, ₹378 expense and a ₹5,000 transfer, then the totals show ₹10,000 income and ₹378 expenses.
- AC-F6.1-2: Given a ₹10,000 borrowing, a ₹3,000 deposit and a ₹4,000 repayment, then neither the income nor the expense total changes.
- AC-F6.1-3: Given a ₹2,000 credit-card expense and its later ₹2,000 card payment, then the expense total includes ₹2,000 once.

**Dependencies:** F3.1, F4.1.

## F6.2 Dashboard — Account-Wise Balances

| Aspect               | Specification                                                                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Description**      | Each Parent Account's Recorded Balance, and each Credit Card's Outstanding Due shown separately.                                                                                     |
| **System behaviour** | Uses the same calculations as the Accounts screen (FIN-012). Balances are those calculated by the backend (FR-075). Combined "total" presentation is deferred to UI design (UD-012). |

**Acceptance criteria**

- AC-F6.2-1: Given Bank of Baroda ₹47,622 and SBI ₹20,000, then both are shown individually.
- AC-F6.2-2: Given a Credit Card due of ₹2,000, then it is shown separately and is not subtracted silently from any balance.

**Dependencies:** F2.2, F2.8. **Deferred:** UD-012.

## F6.3 Dashboard — Recent Transactions

| Aspect                  | Specification                                                                                                                                                                           |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**         | The most recent transactions of every type, newest first.                                                                                                                               |
| **Acceptance criteria** | AC-F6.3-1: Given a newly saved transaction, then it appears at the top of the recent list. AC-F6.3-2: Each entry shows type, amount, date, account and payment method where applicable. |

**Dependencies:** F6.5. The number of items shown is a UI decision.

## F6.4 Dashboard — Monthly Summary

| Aspect          | Specification                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------- |
| **Description** | Basic monthly income and expense summaries.                                                       |
| **Period**      | Calendar months, 1st to last day in the user's local time (DEC-14); custom cycles are Semester 4. |

**Acceptance criteria**

- AC-F6.4-1: Given transactions in two different months, then each month's summary includes only its own transactions.
- AC-F6.4-2: The monthly figures equal the sum of the transactions in the history for that month (FIN-012).

**Dependencies:** F3.1, F4.1.

## F6.5 Transaction History

| Aspect               | Specification                                                                                                                                                                                                                                                                                   |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | A chronological list of all the user's transactions.                                                                                                                                                                                                                                            |
| **Purpose**          | Let the user review what happened and when.                                                                                                                                                                                                                                                     |
| **System behaviour** | Lists income, expense, transfer, borrowing, borrowing repayment, credit-card bill payment and deposit records in chronological order, each clearly labelled by type (FR-060, FR-061). Basic only: advanced search, extensive filters and exports are out of Semester 3 scope (FR-063, OOS-007). |
| **Expected output**  | A list showing type, amount, date/time, account, payment method (where applicable), category (income/expense) and description.                                                                                                                                                                  |

**Acceptance criteria**

- AC-F6.5-1: Given mixed transactions, then they appear in chronological order and each shows its type label.
- AC-F6.5-2: Given a UPI expense through Bank of Baroda, then the entry shows Bank of Baroda and UPI.
- AC-F6.5-3: A user sees only their own transactions.
- AC-F6.5-4: An empty history shows a clear empty state.
- AC-F6.5-5: Given a deposit, then it appears labelled Deposit with its source; a deleted transaction no longer appears.

**Dependencies:** all transaction-producing features.

## F6.6 Transaction Details

| Aspect               | Specification                                                                                                                                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Description**      | The user opens a single transaction to see all its details.                                                                                                                                                    |
| **System behaviour** | Shows every stored field, including Parent Account and payment method (FR-062, FR-064). For a credit-card expense it makes clear that the amount increased the card's due, not the parent's balance reduction. |

**Acceptance criteria**

- AC-F6.6-1: Given a transaction, then its detail view shows amount, date/time, type, category, account, payment method and description.
- AC-F6.6-2: Given another user's transaction, then access is refused.

**Dependencies:** F6.5.

---

# 3. Cross-Cutting Behaviour

| ID   | Behaviour                                                                                                                                           | Requirement               |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| X-1  | **Validation on both frontend and backend.** Required fields, valid amounts, valid references. Exact limits are defined in the validation document. | FR-065                    |
| X-2  | **Understandable errors.** Missing, deleted or inaccessible records are handled safely.                                                             | FR-066                    |
| X-3  | **Feedback states.** Success and failure feedback; empty, loading and error states.                                                                 | FR-067, NFR-004           |
| X-4  | **Balance correctness.** Every add, edit and delete leaves balances, dues and totals consistent.                                                    | FIN-010, FIN-012          |
| X-5  | **Atomic and concurrency-safe financial writes.** Ledger mutations use database transactions and per-user serialization for cross-record invariants. | NFR-006, FIN-005, FIN-007, DEC-27 |
| X-6  | **Distinct concepts in the UI.** The Parent Account, the payment method and the Outstanding Due are visibly different.                              | NFR-005                   |
| X-7  | **Manual entry only.** No feature contacts or implies a connection to a bank, UPI or card system.                                                   | CON-001                   |
| X-8  | **No direct balance changes.** Balances change only through valid transactions; opening balances cannot be edited.                                  | FR-073, DEC-12            |
| X-9  | **Negative balances are warned about, not blocked.**                                                                                                | DEC-06                    |
| X-10 | **Amounts** are entered in rupees and stored as integer paise.                                                                                      | DEC-03                    |

---

# 4. Decision Status

Approved decisions DEC-01 to DEC-27 and the status of every earlier `UD` item are in [Project-Decisions.md](../04-decisions-and-research/Project-Decisions.md) (§2 and §4). M2/M3 open decisions and the four M4/M5 pre-implementation decisions are closed. Expense, transfer, deposit, borrowing and repayment future-timestamp validation remains as specified; income alone uses DEC-23's calendar-date rule.

| ID                  | Topic                                                                             | Features affected                  |
| ------------------- | --------------------------------------------------------------------------------- | ---------------------------------- |
| DEC-19              | Cash-to-Bank deposits decrease Cash and increase Bank equally                     | SF-3                               |
| DEC-20              | Borrowing-aware closure; inactive transaction history is read-only                 | F2.4, F3.3, F4.3, SF-2, SF-3       |
| DEC-21              | Opening balances are non-negative and immutable                                   | F2.1                               |
| DEC-22              | Bank identity and one payment method per type                                     | F2.1, F2.5                         |
| DEC-23              | Income dates must be today or earlier in request's explicit UTC offset            | F3.1, F3.2                         |
| DEC-24              | Repayment date cannot precede the borrowing date                                  | F5.2, F5.5                         |
| DEC-25              | Borrowing receiving account can change after repayments exist                    | F5.5                               |
| DEC-26              | Repayment edit/delete blocked if borrowing receiving account is inactive         | F5.5                               |
| DEC-27              | Financial write invariants are serialized and transactional                      | X-4, X-5, F4, F5                   |
| UD-012 _(deferred)_ | Dashboard presentation of card dues and borrowings                                | F2.2, F2.8, F6.2                   |

---

# 5. Features Not Included in Semester 3

These are explicitly excluded (SRS §11) and are described only as proposals in [Semester-4-Roadmap.md](./Semester-4-Roadmap.md): purchase affordability planner; loan/EMI planner; budgets and alerts; recurring transactions and bills; advanced search and filters; daily statements and detailed timelines; CSV export and backup/restore; bank statement CSV import; custom financial cycles; advanced charts and analytics; money-lending tracking; forecasting; enhanced liability and credit-card tracking (interest, billing cycles, credit limits, late fees); custom categories; password reset (deferred, DEC-15); direct balance editing and opening-balance editing; soft deletion. Any real banking, UPI or payment integration is excluded from the project's assumptions.

---

# 6. Traceability Summary

| Feature       | Requirements                                    |
| ------------- | ----------------------------------------------- |
| F1.1–F1.4     | FR-001–FR-007, SEC-001–SEC-004                  |
| F2.1–F2.4     | FR-008–FR-015, FR-072–FR-075                    |
| F2.5–F2.7     | FR-016–FR-023, FR-064                           |
| F2.8–F2.9     | FR-024–FR-028                                   |
| F3.1–F3.3     | FR-029–FR-033                                   |
| F4.1–F4.3     | FR-034–FR-038                                   |
| Categories    | FR-039                                          |
| SF-1, SF-2    | FR-040–FR-046                                   |
| SF-3          | FR-068–FR-071, FIN-019                          |
| F5.1–F5.5     | FR-047–FR-055                                   |
| F6.1–F6.6     | FR-056–FR-064                                   |
| Cross-cutting | FR-065–FR-067, FIN-001–FIN-019, NFR-001–NFR-014 |

---

_End of document._
