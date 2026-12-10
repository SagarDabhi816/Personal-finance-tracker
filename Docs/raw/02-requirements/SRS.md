# Software Requirements Specification (SRS)

## Personal Finance Management and Planning System

| Item | Detail |
|---|---|
| Project | Personal Finance Management and Planning System |
| Academic context | MCA Thesis/Project, academic year 2026–27 (Semester 3 core build; Semester 4 potential enhancements) |
| Technology direction | MERN — MongoDB, Express.js, React.js, Node.js |
| Document | `raw/02-requirements/SRS.md` |
| Version / status | 1.1 — Updated for approved decisions DEC-01 to DEC-17 (first issued 1.0, 13 November 2026) |
| Date | 20 November 2026 |
| Companion documents | [Semester-3-Features.md](./Semester-3-Features.md), [Semester-4-Roadmap.md](./Semester-4-Roadmap.md), [Database-Design.md](../03-technical-design/Database-Design.md), [Project-Decisions.md](../04-decisions-and-research/Project-Decisions.md) |
| Foundation documents (read-only) | Annexure I, Annexure II, Project Overview v1.0 (`raw/01-project-foundation/`) |

---

## 1. Introduction

### 1.1 Purpose

This SRS defines what the Semester 3 release of the Personal Finance Management and Planning System must do. It converts the approved Annexure I abstract and the Project Overview into uniquely identified, verifiable requirements. It is the reference for the feature specification, database design, business-logic, API, UI/UX, validation and testing documents that follow.

This document describes **what** the system must do. It deliberately does not define database schemas, API endpoints, exact validation limits or technology choices; those belong to later design documents.

### 1.2 Document conventions

**Requirement identifiers.** Every requirement has a unique, stable identifier. Later documents must cite these identifiers rather than restating requirements.

| Prefix | Meaning |
|---|---|
| FR-nnn | Functional requirement |
| NFR-nnn | Non-functional requirement |
| SEC-nnn | Security requirement |
| DR-nnn | Data requirement |
| FIN-nnn | Financial calculation and consistency requirement |
| CON-nnn / ASM-nnn | Constraint / assumption |
| OOS-nnn | Out-of-scope item |
| DEP-nnn | Dependency |
| UD-nnn | Earlier unresolved design decision (historical identifier; current status in §13 and Project-Decisions §4) |
| DEC-nn | Approved decision recorded in Project-Decisions.md |
| CL-nn | Documentation clarification derived from approved decisions, awaiting confirmation |
| OPEN-nn | Decision that still requires the project owner's approval |
| CF-nnn | Conflict or observation found while reviewing source documents |

**Keywords.** "Shall" marks a mandatory Semester 3 requirement. "May" marks an optional capability. Where a requirement depends on an open decision, it carries a tag such as **[OPEN-03]**. Such a requirement states only what is already confirmed; the open part is described in §13 and no rule has been invented to fill it. Requirements that rest on an approved decision cite it as **DEC-nn** ([Project-Decisions.md](../04-decisions-and-research/Project-Decisions.md)).

**Status labels used throughout the three requirements documents**

| Label | Meaning |
|---|---|
| **Confirmed** | Stated in Annexure I, the approved Project Overview, or the approved scope clarifications. |
| **Unresolved** | A decision is still required; tracked as a `UD-nnn` item. |
| **Proposed** | A suggested default offered for approval. It is not binding until approved. |

### 1.3 Sources and authority

| Rank | Source | Role |
|---|---|---|
| 1 | Annexure I (project abstract) | Authoritative statement of the project. |
| 2 | Project Overview v1.0 | Authoritative approved baseline. |
| 3 | Approved scope decisions and clarifications | Clarify scope. Include the six-module Semester 3 scope, the manual-entry-only boundary and the Parent Account / Linked Payment Method model. |
| 4 | Approved decisions DEC-01 to DEC-17 ([Project-Decisions.md](../04-decisions-and-research/Project-Decisions.md)) | Resolve or supersede open items in §13 and earlier proposed defaults. They do not change the six-module structure. |

Where sources conflict, the conflict is reported in §15 and is not silently resolved by editing the foundation documents. **The foundation documents are not modified by this specification.**

### 1.4 Definitions

| Term | Definition |
|---|---|
| **Virtual record** | A record the user creates manually inside the application. It is not connected to any real bank, card or payment system. |
| **Parent Account** | A manually created financial account (type bank, cash or other) that holds a calculated balance. Bank accounts are identified by bank name plus the last four digits of the account number. It is the only balance-holding account concept for UPI and debit-card activity. |
| **Linked Payment Method** | A manually created record of a way of paying or receiving money (UPI, Debit Card, Credit Card, Bank Transfer; Cash on cash accounts) organised under exactly one Parent Account. |
| **Payment method** | The descriptive "how" of a transaction. It is a separate concept from the Parent Account that the transaction belongs to. |
| **Recorded Balance** (also "available balance") | A Parent Account's balance **calculated** from its opening balance and the recorded transactions that affect it. It is never stored (DEC-01) and is not the real bank balance. |
| **Opening balance** | The balance entered when an account is created. It cannot be edited afterwards (DEC-12). |
| **Credit Card Outstanding Due** | The amount the user owes on a Credit Card, accumulated from credit-card transactions and reduced by recorded bill payments. It is a liability, tracked separately from any Parent Account balance. |
| **Credit-Card Bill Payment** | A record that the user paid some or all of a Credit Card's outstanding due from one of their own accounts. |
| **Borrowing** | Money received from another person with an obligation to repay. It is a liability, not income. |
| **Borrowing Repayment** | A recorded payment that reduces the outstanding amount of a Borrowing. |
| **Internal Transfer** | A movement of money between two of the same user's Parent Accounts. |
| **Deposit** | A transaction that adds money to an account and is neither income nor a loan. Sources: Friend, Cash deposit to bank, Unknown (DEC-10). |
| **Transaction types** | Income, Expense, Transfer, Borrowing, Borrowing Repayment, Credit-Card Bill Payment and Deposit. |

### 1.5 References

Annexure I (abstract); Annexure II (supervisor consent template); Project Overview v1.0, in particular §§7, 8, 9, 12, 13, 14 and 19.

---

## 2. Project Scope

### 2.1 Description

The Personal Finance Management and Planning System is a web application with which an individual manually records and reviews personal financial activity. It maintains virtual accounts, income and expenses, internal transfers, borrowed money and repayments. It presents balances, transaction history and basic summaries. The application is a personal record-keeping and tracking tool.

### 2.2 In scope — Semester 3

Six main modules (**Confirmed**):

| # | Module | Summary |
|---|---|---|
| M1 | User Authentication | Registration, login/logout, secure password storage, protected routes, user-specific data access. |
| M2 | Account Management | Parent Accounts, Linked Payment Methods, immutable opening balances, calculated account-wise balances, deactivation and reactivation, Credit Card outstanding dues and bill payments. |
| M3 | Income Management | Add, edit and delete income transactions. |
| M4 | Expense Management | Add, edit and delete expense transactions. |
| M5 | Borrowed Money Management | Borrowings, repayments, partial repayments, outstanding amount, repayment history. |
| M6 | Dashboard and Transaction History | Totals, account-wise balances, recent transactions, monthly summary, chronological history, transaction details. |

Supporting functionality (not a separate module): **Internal Transfers** between a user's own Parent Accounts, **Deposits** (money added to an account that is neither income nor a loan; DEC-10), correct balance calculation after add/edit/delete, and basic validation and error handling.

### 2.3 Manual-entry-only boundary

The system **does not** connect to banks, UPI, card networks or payment gateways. It does not initiate, process or verify payments, and it does not synchronise statements. All data is entered manually by the user. "UPI", "Debit Card" and "Credit Card" are descriptive labels on virtual records only. This applies to every requirement in this document and is stated formally in CON-001 and OOS-001.

### 2.4 Future scope

Possible Semester 4 enhancements are described in [Semester-4-Roadmap.md](./Semester-4-Roadmap.md). They are **proposals, not commitments**, and nothing in this SRS requires them.

---

## 3. Product Overview

### 3.1 Product perspective

A standalone, browser-based MERN application. A React frontend communicates with an Express/Node.js backend, which validates requests, enforces ownership and financial rules, and stores data in MongoDB. No external service is required for the Semester 3 core (Overview §10).

### 3.2 Account model (Confirmed)

The system uses a hierarchical account structure with three distinct concepts. They must not be merged.

```
User
 ├── Parent Account  "Bank of Baroda"   (bank name + last four digits, owner name, name, opening balance → calculated balance)
 │     ├── Linked Payment Method: UPI          → affects the parent's Recorded Balance
 │     ├── Linked Payment Method: Debit Card   → affects the parent's Recorded Balance
 │     └── Linked Payment Method: Credit Card  → creates its own Outstanding Due; no immediate parent deduction
 ├── Parent Account  "SBI"
 │     ├── Linked Payment Method: UPI
 │     └── Linked Payment Method: Debit Card
 └── Parent Account  "Cash"             (account type cash; its Cash payment method is created automatically)
```

**How each payment method behaves**

| Payment method | Holds its own balance? | Effect of an expense | Effect of income |
|---|---|---|---|
| Cash | Via the Cash Parent Account (automatic Cash method, DEC-04) | Decreases the Cash account's Recorded Balance | Increases the Cash account's Recorded Balance |
| UPI (linked to a parent) | **No** | Decreases the parent's Recorded Balance | Increases the parent's Recorded Balance |
| Debit Card (linked to a parent) | **No** | Decreases the parent's Recorded Balance | Increases the parent's Recorded Balance |
| Credit Card (linked to a parent) | **No balance; has an Outstanding Due** | Increases that card's Outstanding Due; parent balance unchanged at that time | Not allowed in Semester 3 (CL-09) |
| Bank Transfer (linked to a parent) | **No** | Decreases the parent's Recorded Balance | Increases the parent's Recorded Balance |

Payment methods under one Parent Account never share a balance with, or affect, the records of another Parent Account. UPI and Debit Card under the same parent act on that same parent's single Recorded Balance. This is the intended behaviour, not double counting, because they are *routes* to one balance rather than separate balances.

### 3.3 Transaction types

| Type | Description |
|---|---|
| Income | Money received and classified as income. |
| Expense | Money spent. |
| Transfer | Money moved between two of the user's own Parent Accounts. |
| Borrowing | Money received from another person as a loan. |
| Borrowing Repayment | A repayment against a Borrowing. |
| Credit-Card Bill Payment | A payment that reduces a Credit Card's Outstanding Due. |
| Deposit | Money added to an account that is not income and not a loan (source: Friend, Cash deposit to bank or Unknown). |

### 3.4 Operating environment

Modern desktop and mobile web browsers (NFR-010). The exact hosting, deployment and tooling choices are not fixed here (Overview §19, items 11–12).

---

## 4. User Roles

| Role | Description | Access |
|---|---|---|
| **Visitor** (unauthenticated) | A person who has not signed in. | May reach only registration and login. |
| **End User** (authenticated) | An individual managing their own finances. | Full access to **their own** records only. Cannot see or alter another user's data. |

No administrator role is committed for Semester 3. The Overview (§6.2) states that administrative needs will be decided later; see UD-021. Shared household or joint-account use is not supported (OOS-011).

---

## 5. Functional Requirements

### 5.1 Module M1 — User Authentication

| ID | Requirement | Source |
|---|---|---|
| FR-001 | The system shall allow a visitor to register a user account. Registration follows the existing implementation (name, email and password). | Overview §8.1; DEC-15 |
| FR-002 | The system shall allow a registered user to log in with valid credentials and shall reject invalid credentials without revealing which part was wrong. | Overview §8.1 |
| FR-003 | The system shall allow a logged-in user to log out, after which protected pages and data shall no longer be accessible without logging in again. | Overview §8.1 |
| FR-004 | The system shall store passwords only in a securely hashed form and never as plain text (see SEC-001). | Overview §§8.1, 9.3 |
| FR-005 | The frontend shall protect application routes so that unauthenticated visitors are redirected to login. | Overview §8.1 |
| FR-006 | The backend shall require authentication for every non-public operation. Frontend route protection alone is not sufficient. | Overview §9.3 |
| FR-007 | The system shall associate every financial record with the owning user and shall restrict reading, creating, editing and deleting to that user. | Overview §§8.1, 9.3 |

### 5.2 Module M2 — Account Management: Parent Accounts

| ID | Requirement | Source |
|---|---|---|
| FR-008 | The system shall allow a user to create a **Parent Account** of type bank, cash or other. Cash and other accounts require a display name; bank accounts require Bank Name, exactly the **last four digits** of the account number and opening balance. Bank owner name is optional; bank identity is Bank Name + last four digits. Only the last four digits are stored (DEC-05, DEC-22). | Approved clarification; DEC-05, DEC-22 |
| FR-009 | The system shall allow the user to create a **Cash** account as a manually created virtual account. Bank-specific details do not apply to it. Creating a cash account automatically creates its Cash payment method (DEC-04). | Approved scope; Annexure I ¶1; DEC-04 |
| FR-010 | The system shall allow a user to create and manage multiple Parent Accounts. | Annexure I ¶2; Overview §8.2 |
| FR-011 | The system shall display each Parent Account with its current Recorded Balance (account-wise balances). | Annexure I ¶3; Overview §8.2 |
| FR-012 | The system shall allow a user to edit the details of their Parent Accounts: name, optional bank owner name, and for bank accounts the bank name and last four digits (subject to FR-074). The account type and the opening balance cannot be edited (CL-02, DEC-12, DEC-22). | Overview §8.2; DEC-12, DEC-22 |
| FR-013 | The system shall record a non-negative integer-paise opening balance for each Parent Account when it is created. The opening balance **cannot be edited afterwards** and shall never be overwritten by deposits or other transactions (DEC-12, DEC-21). | Overview §8.2; DEC-12, DEC-21 |
| FR-014 | The system shall allow a user to deactivate a Parent Account only when the conditions in FR-072 are met. Historical records of a deactivated account shall be preserved and remain accessible. | Overview §8.2; DEC-11 |
| FR-015 | A Parent Account's Recorded Balance shall be **calculated** from its opening balance and the recorded transactions that affect it (income, deposits, transfers, borrowings, repayments, card payments and non-credit-card expenses). UPI and Debit Card transactions linked to it shall be included. Credit Card transactions shall not be deducted from it at the time of the purchase (see FIN-001, FIN-004). | Approved clarification; DEC-01 |

### 5.3 Module M2 — Account Management: Linked Payment Methods

| ID | Requirement | Source |
|---|---|---|
| FR-016 | The system shall allow a user to create Linked Payment Methods under a Parent Account. The supported types are **UPI, Debit Card, Credit Card and Bank Transfer**; a Cash method exists automatically on cash accounts (DEC-04). A bank account may have at most one method per type (DEC-16A); the older multiple-method wording is superseded. These are virtual records; no real UPI ID, card or bank is contacted. | Approved clarification; DEC-04, DEC-16A |
| FR-017 | Every Linked Payment Method shall belong to exactly one Parent Account, and that association shall be maintained for as long as the method exists. A method cannot be moved to a different parent (CL-14). | Approved clarification |
| FR-018 | The system shall display each Parent Account together with its Linked Payment Methods. | Approved clarification |
| FR-019 | The system shall allow a user to edit, deactivate and reactivate their Linked Payment Methods. Historical transactions that used a method shall remain intact. An inactive method cannot be used for new transactions. A credit-card method cannot be deactivated while its due is above ₹0 (CL-06). | Overview §8.2; DEC-04 |
| FR-020 | A Linked Payment Method shall be a concept distinct from a Parent Account. UPI and Debit Card methods shall **not** hold separate balances. | Approved clarification; Overview §17.3 |
| FR-021 | Payment methods belonging to one Parent Account shall not interfere with the records or balances of another Parent Account. | Approved clarification |
| FR-022 | A Linked Payment Method shall be identifiable by a non-sensitive label or type. The system shall not require full bank-account numbers or card numbers, and shall never store CVV, PIN, passwords or banking credentials (see SEC-005). | Overview §8.2 |
| FR-023 | When a user records a transaction that uses a payment method, the system shall ensure that the selected payment method belongs to the selected Parent Account, and shall reject a mismatch. | Approved clarification |

### 5.4 Module M2 — Credit Card Dues and Bill Payments

Credit cards are treated separately because their transactions create outstanding dues rather than deducting money from the parent's balance at the time of purchase.

| ID | Requirement | Source |
|---|---|---|
| FR-024 | When an expense is recorded using a Credit Card, the system shall increase that Credit Card's Outstanding Due and shall **not** immediately deduct the amount from the parent's Recorded Balance. | Approved clarification |
| FR-025 | The system shall display the Outstanding Due of each Credit Card. | Approved clarification |
| FR-026 | The system shall allow a user to record a Credit-Card Bill Payment that reduces the Outstanding Due of a Credit Card and decreases the Recorded Balance of the paying account selected by the user (CL-08). The payment shall not exceed the outstanding due; partial payments are allowed. | Approved clarification; DEC-08 |
| FR-027 | A Credit-Card Bill Payment shall not be counted as income and shall not create a second expense: the purchase is the expense (see FIN-006). | Overview §9.1; DEC-08 |
| FR-028 | Editing or deleting a credit-card expense or a Credit-Card Bill Payment shall keep the Outstanding Due and the affected account balance consistent. An edit or delete that would make the due negative shall be rejected with an explanation. | Overview §9.1; DEC-06 |

### 5.5 Module M3 — Income Management

| ID | Requirement | Source |
|---|---|---|
| FR-029 | The system shall allow a user to add an income transaction. | Annexure I ¶2 |
| FR-030 | An income transaction shall record: amount, date, time, category, associated Parent Account, payment method, and an optional description/source. Backdating is allowed; its calendar date in the request's explicit UTC offset must be today or earlier (DEC-14, DEC-23). | Annexure I ¶2; DEC-14, DEC-23 |
| FR-031 | Recording income shall increase the Recorded Balance of the selected Parent Account and shall contribute to income totals. | Overview §8.3 |
| FR-032 | The system shall allow a user to edit an income transaction and shall correctly adjust affected balances and totals. | Overview §8.3 |
| FR-033 | The system shall allow a user to delete an income transaction and shall correctly recalculate affected balances and totals. Deletion is permanent (hard delete). | Overview §8.3; DEC-06 |

### 5.6 Module M4 — Expense Management

| ID | Requirement | Source |
|---|---|---|
| FR-034 | The system shall allow a user to add an expense transaction. | Annexure I ¶2 |
| FR-035 | An expense transaction shall record: amount, date, time, category, associated Parent Account, payment method, and an optional description/payee. Backdating is allowed; future timestamps are rejected by the backend and frontend. DEC-23's calendar-date rule applies only to income. | Annexure I ¶2; DEC-14 |
| FR-036 | Recording an expense shall affect balances according to the payment method: **Cash, UPI, Debit Card and Bank Transfer** shall decrease the relevant Parent Account's Recorded Balance; **Credit Card** shall increase that card's Outstanding Due (FR-024). Every expense, whatever the method, shall contribute to expense totals at the time of purchase. | Approved clarification; DEC-08 |
| FR-037 | The system shall allow a user to edit an expense transaction and shall correctly adjust affected balances, dues and totals. This includes the case where the payment method or account is changed. | Overview §8.4 |
| FR-038 | The system shall allow a user to delete an expense transaction and shall correctly recalculate affected balances, dues and totals. Deletion is permanent (hard delete), subject to FR-028. | Overview §8.4; DEC-06 |

### 5.7 Categories

| ID | Requirement | Source |
|---|---|---|
| FR-039 | Every income and expense transaction shall have a category chosen from the predefined constants — income: Salary, Business, Interest, Gift, Other; expense: Food, Groceries, Transport, Fuel, Rent, Utilities, Shopping, Health, Education, Entertainment, Travel, Other. Custom categories are future scope. | Annexure I ¶2; DEC-13 |

### 5.8 Supporting functionality — Internal Transfers

| ID | Requirement | Source |
|---|---|---|
| FR-040 | The system shall allow a user to record a transfer between two of their own Parent Accounts, with an amount and a date/time. | Overview §8.5 |
| FR-041 | A transfer shall decrease the source account's Recorded Balance and increase the destination account's Recorded Balance by the same amount. | Overview §8.5 |
| FR-042 | A transfer shall not be counted as income or as an expense. | Overview §§8.5, 12.4 |
| FR-043 | The system shall reject invalid transfers: the same account as source and destination, an account belonging to another user, an inactive account, and invalid amounts. A transfer that leaves the source balance negative is permitted; the UI warns the user (DEC-06). | Overview §8.5; DEC-06 |
| FR-044 | Transfers shall appear in transaction history and be identifiable as transfers. | Overview §8.5 |
| FR-045 | A transfer shall update both balances as one logical operation: either both changes are applied or neither is. It is represented by one unified Transaction record (DEC-02, DEC-18). | Overview §9.1; DEC-02, DEC-18 |
| FR-046 | The system shall allow a transfer to be edited and deleted, and both affected account balances shall remain correct after any change. | Overview §8.5; DEC-09 |

Transfers occur between **Parent Accounts**, not between payment methods. A transfer records no payment method (CL-10).

### 5.9 Module M5 — Borrowed Money Management

| ID | Requirement | Source |
|---|---|---|
| FR-047 | The system shall allow a user to record a Borrowing with: lender (person's name), amount, date, the **receiving account**, and optional notes. | Annexure I ¶2; DEC-07 |
| FR-048 | A Borrowing shall be treated as a liability and shall not be counted as earned income. | Overview §§8.6, 12.5 |
| FR-049 | The system shall allow a user to record Borrowing Repayments against a Borrowing. | Annexure I ¶2 |
| FR-050 | The system shall support partial repayments, so that several repayments can reduce one Borrowing over time. | scope |
| FR-051 | The system shall calculate and display total borrowed, total repaid and outstanding borrowed amount (FIN-009). | Overview §8.6 |
| FR-052 | The system shall display a repayment history for each Borrowing. | Overview §8.6 |
| FR-053 | A repayment shall be linked to its original Borrowing. A repayment that would exceed the outstanding amount (overpayment) or predate the Borrowing shall be rejected (DEC-24). | Overview §9.1; DEC-07, DEC-24 |
| FR-054 | A Borrowing shall increase the balance of its receiving account, and a Repayment shall decrease the balance of its paying account. Both accounts are required and are selected by the user. | Overview §19.3–19.4; DEC-07 |
| FR-055 | The system shall keep outstanding amounts consistent if a Borrowing or Repayment is edited or deleted. A Borrowing cannot be deleted, or reduced below the amount already repaid; its receiving account may be changed after repayments exist (DEC-25). A Repayment may be edited or deleted provided the Borrowing's total repayments do not exceed its amount, its date does not predate the Borrowing (DEC-24), and the Borrowing's receiving account is active (DEC-26). | Overview §9.1; DEC-06, DEC-07, DEC-24–DEC-26 |

### 5.10 Module M6 — Dashboard and Transaction History

| ID | Requirement | Source |
|---|---|---|
| FR-056 | The dashboard shall display total recorded income and total recorded expenses for a default or selected period. Deposits, transfers, borrowings, repayments and card payments are excluded from both totals. | Annexure I ¶3; Overview §8.7 |
| FR-057 | The dashboard shall display account-wise balances for Parent Accounts, using the calculated balances supplied by the backend (FR-075). Credit Card Outstanding Dues shall be shown separately from balances. Aggregate presentation is deferred to UI design **[UD-012]**. | Annexure I ¶3 |
| FR-058 | The dashboard shall display recent transactions. | Overview §8.7 |
| FR-059 | The dashboard shall display basic monthly income and expense summaries for calendar months, from the 1st to the last day in the user's local time (DEC-14). | Annexure I ¶3; Overview §8.7; DEC-14 |
| FR-060 | The system shall display transaction history in chronological order. | Annexure I ¶2; Overview §8.7 |
| FR-061 | History and dashboard shall distinguish income, expenses, transfers, borrowings, borrowing repayments, credit-card bill payments and deposits. | Overview §8.7; DEC-10 |
| FR-062 | The user shall be able to inspect the details of an individual transaction. | Overview §8.7 |
| FR-063 | Transaction history in Semester 3 shall remain basic. Advanced multi-field search, extensive filtering, exports and advanced analytics are not required (OOS-007). | Overview §8.7 |
| FR-064 | The payment method used shall be recorded and visible for each transaction to which it applies, so the user can identify which payment method was used. | Annexure I ¶2; approved clarification |

### 5.11 Cross-cutting functional requirements

| ID | Requirement | Source |
|---|---|---|
| FR-065 | The system shall validate required fields and data rules on both frontend and backend. Exact limits are defined in the validation document. | Overview §9.2 |
| FR-066 | The system shall return understandable error messages and handle missing, deleted or inaccessible records safely. | Overview §9.2 |
| FR-067 | The system shall give clear success and failure feedback, and shall define empty, loading and error states. | Overview §§9.2, 9.4 |

### 5.12 Deposits and Balance Integrity (added by approved decisions)

| ID | Requirement | Source |
|---|---|---|
| FR-068 | The system shall allow a user to record a **Deposit** with: amount, target account, date and time, source (**Friend**, **Cash deposit to bank** or **Unknown**) and optional notes. A Cash deposit to Bank requires selecting an owned Cash source account and a Bank target account. | DEC-10, DEC-19 |
| FR-069 | A Deposit is not income, is not an expense, creates no liability, and never modifies the account's opening balance. Friend/Unknown sources increase the target account; a Cash deposit to Bank decreases the selected Cash account and increases the selected Bank account by the same amount. | DEC-10, DEC-12, DEC-19 |
| FR-070 | A Deposit may be edited and deleted, subject to the standard ownership, active-account and amount validation. | DEC-10 |
| FR-071 | Deposits shall appear in transaction history and in the transaction detail view, labelled as deposits and showing their source. | DEC-10 |
| FR-072 | An account shall be deactivatable only when: its calculated balance is exactly ₹0; the dues of its credit-card methods are ₹0; outstanding borrowings received into it are settled; and its payment methods are clear or settled as applicable. Settled historical borrowing records do not block closure. When deactivation is blocked, the backend shall return a clear reason and the frontend shall display it. Reactivation of accounts and methods shall be permitted. An inactive account or method cannot be used for new transactions, and its transactions remain read-only until reactivation. | DEC-04, DEC-11, DEC-20 |
| FR-073 | The system shall provide no operation that sets, edits or adjusts an account balance directly. Every balance change shall be the result of a valid transaction. | DEC-01, DEC-12 |
| FR-074 | Bank accounts shall require the last four digits of the account number. The combination of bank name and last four digits shall be unique per user. Duplicate account names, and several accounts at the same bank with different last four digits, shall be allowed. Full account numbers shall never be stored. | DEC-05 |
| FR-075 | The backend shall return calculated balances (account balances, credit-card dues, borrowing outstanding) in its responses so that the frontend can display them in dashboards, account lists and account details. | DEC-01 |

---

## 6. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-001 | Usability | The interface shall be understandable to a non-technical user. Common tasks such as recording an expense shall take a reasonable number of steps. |
| NFR-002 | Usability | The application shall work on common desktop and mobile screen sizes. |
| NFR-003 | Usability | Forms shall clearly mark required fields and display validation errors next to the relevant field. |
| NFR-004 | Usability | Empty, loading and error states shall be considered for every data screen. |
| NFR-005 | Usability | The interface shall make the Parent Account, the payment method and the Credit Card Outstanding Due visibly distinct, so the user is never led to think a payment method holds its own balance. |
| NFR-006 | Reliability | Financial mutations shall preserve cross-record invariants under concurrent requests. Operations that change related records shall be atomic; implementations shall use a supported transaction/serialization strategy and fail explicitly rather than fall back to unprotected writes (DEC-27). |
| NFR-007 | Accuracy | Calculated balances, dues and totals shall be identical across every screen that displays them. |
| NFR-008 | Performance | Common screens shall respond quickly enough for normal interactive use with a single user's realistic data volume. Measurable targets will be set in the testing documentation. |
| NFR-009 | Maintainability | Frontend, backend and data responsibilities shall be separated. Financial rules shall be implemented in one place rather than repeated across screens. |
| NFR-010 | Compatibility | The application shall work in current versions of widely used desktop and mobile web browsers. |
| NFR-011 | Localisation | Monetary values shall be presented in Indian Rupees (₹). Dates are stored in UTC and displayed in the user's local time zone (DEC-14). |
| NFR-012 | Testability | Financial rules shall be specified precisely enough to be verified by test cases. |
| NFR-013 | Documentation | Changes to schemas, APIs or financial rules shall be reflected in the documentation. |
| NFR-014 | Cost | The core shall not depend on paid third-party APIs. |

---

## 7. System Constraints and Assumptions

### 7.1 Constraints

| ID | Constraint |
|---|---|
| CON-001 | **Manual entry only.** All financial data is entered by the user. There is no bank, UPI, card or payment integration, no payment initiation and no automatic synchronisation. |
| CON-002 | The application shall be built on the MERN stack. |
| CON-003 | It is an academic MCA project with a limited development period, achievable by an individual student. |
| CON-004 | The implementation must be explainable and demonstrable during academic evaluation. |
| CON-005 | The first release is built around Indian Rupees (INR) and Indian users. |
| CON-006 | Semester 3 scope is frozen; changes must be reviewed and recorded (Overview §20). |

### 7.2 Assumptions

| ID | Assumption |
|---|---|
| ASM-001 | Users enter complete and accurate records. Recorded balances can differ from real bank balances. |
| ASM-002 | Each financial record belongs to one authenticated user. |
| ASM-003 | A user may have multiple Parent Accounts, each with its own linked payment methods. |
| ASM-004 | The backend is responsible for enforcing financial rules and access control. |
| ASM-005 | Semester 4 enhancements will reuse the Semester 3 account and transaction foundation where appropriate. |
| ASM-006 | Parent Accounts and Linked Payment Methods are an organising structure for the user's own records. They do not model joint ownership or sharing. |

---

## 8. External Interface Expectations

| Interface | Expectation |
|---|---|
| User interface | Responsive React web interface with forms, tables, a dashboard and clear feedback states. Screen-level design is deferred to the UI/UX document. |
| Frontend ↔ backend | The React application communicates with the Express backend using REST-style HTTP APIs. Endpoints and payloads are defined in the API documentation. |
| Backend ↔ database | The backend reads and writes MongoDB. Collection design is defined in the database documentation. |
| Banking, UPI, card or payment systems | **None.** No interface to any external financial system exists or is assumed (CON-001, OOS-001). |
| Third-party services | None are required for the core (NFR-014). |
| File import/export | None in Semester 3 (OOS-007). |

---

## 9. Data and Security Requirements

### 9.1 Data requirements

| ID | Requirement |
|---|---|
| DR-001 | Every Parent Account, Linked Payment Method, transaction, Borrowing and Repayment shall be linked to its owning user. |
| DR-002 | A Parent Account shall store: type (bank, cash or other), name, optional owner name for bank accounts, bank name and last four digits (bank accounts only), opening balance (immutable) and its active/inactive status. It shall not store a current balance (DEC-01) or a full account number (DEC-05). |
| DR-003 | A Linked Payment Method shall store its type (UPI, Debit Card, Credit Card, Bank Transfer or Cash), a non-sensitive label, optional last four digits (cards only) and its link to exactly one Parent Account. It shall not store a balance. |
| DR-004 | A transaction shall store its type (income, expense, transfer, borrowing, repayment, card payment, deposit), its amount, its date and time in UTC, the relevant account(s) and, depending on the type, payment method, credit card, borrowing reference, category, counterparty, deposit source and notes (Database-Design §6). |
| DR-005 | Monetary values shall be stored as integer paise and converted to and from rupees at the API/frontend boundary (DEC-03; see FIN-011). |
| DR-006 | Records shall reference each other consistently: a transaction's payment method must belong to its Parent Account, and a repayment must reference its Borrowing. |
| DR-007 | Records shall carry creation and last-updated information to support troubleshooting and future auditing. |
| DR-008 | The system shall not store full bank-account numbers, full card numbers, CVV, PIN, passwords or bank credentials. |
| DR-009 | Transactions are hard-deleted. Accounts and Linked Payment Methods are deactivated and never deleted (DEC-06). |

### 9.2 Security requirements

| ID | Requirement |
|---|---|
| SEC-001 | Passwords shall be hashed using a strong, standard password-hashing approach before storage. |
| SEC-002 | All non-public operations shall require authentication. |
| SEC-003 | The backend shall verify, for every request, that every referenced record (account, payment method, transaction, borrowing) belongs to the authenticated user, including relationships between a payment method and its parent. |
| SEC-004 | Password hashes, tokens and other secrets shall never appear in API responses or logs. |
| SEC-005 | The system shall not collect or store sensitive instrument data (see DR-008). Users shall be told not to enter such data in free-text fields. |
| SEC-006 | All input shall be validated and safely handled on the backend. |
| SEC-007 | Environment secrets shall not be committed to source control. |
| SEC-008 | Authentication sessions or tokens shall be time-limited. The mechanism is set by **[UD-021]**. |
| SEC-009 | Error responses shall not disclose internal details or the existence of other users' records. |
| SEC-010 | Deployed use shall be over an encrypted connection; the hosting approach is set by **[UD-021]** and Overview §19.11. |

---

## 10. Financial Calculation and Consistency Requirements

All figures are **recorded** figures computed from the user's manual entries (FIN-017).

| ID | Requirement |
|---|---|
| FIN-001 | **Parent Recorded Balance (calculated, never stored).** Recorded Balance = opening balance + income received + deposits received + transfers in + borrowings received − expenses made with cash, UPI, debit card or bank transfer − transfers out − borrowing repayments paid − credit-card bill payments paid (DEC-01, DEC-07, DEC-08, DEC-10). |
| FIN-002 | **Credit Card Outstanding Due** = opening due + credit-card expenses − credit-card bill payments. The opening due is entered as `openingDuePaise` when the credit-card method is created and initializes, but does not create, income or expense. Semester 3 has no interest, fees or refunds (DEC-08, DEC-17). |
| FIN-003 | UPI and Debit Card transactions affect only the Recorded Balance of the Parent Account they are linked to. They have no balance of their own. |
| FIN-004 | A Credit Card transaction does not change any Parent Account's Recorded Balance when it is recorded; it changes only the Credit Card's Outstanding Due. |
| FIN-005 | A Credit-Card Bill Payment shall reduce the Credit Card's Outstanding Due and decrease the paying account's Recorded Balance by the same amount, as one atomic operation. |
| FIN-006 | The system shall not double-count credit-card spending: the purchase is the recognised expense and the later bill payment is not (DEC-08). |
| FIN-007 | A transfer shall decrease the source and increase the destination by the same amount, atomically, and shall not affect income or expense totals. |
| FIN-008 | A Borrowing is a liability and shall never be counted as income. A Borrowing Repayment shall not be counted as an expense (DEC-07). |
| FIN-009 | **Outstanding borrowed amount** = total borrowed − total repaid, for each Borrowing and for the user as a whole. |
| FIN-010 | Editing or deleting any transaction shall leave all balances, dues and totals correct. Because these values are calculated (FIN-018), they reflect the change automatically; the backend rejects any edit or delete whose resulting state would be invalid (DEC-06). |
| FIN-011 | Monetary amounts shall be stored and calculated as integer paise, with no floating-point arithmetic, and presented in INR (DEC-03). Limits are defined in the validation document. |
| FIN-012 | Dashboard, account views and history shall use the same calculation logic, so that the same figure is never shown with two different values. |
| FIN-013 | Income and expense totals shall include only income and expense transactions. They shall exclude deposits, transfers, borrowings, borrowing repayments and credit-card bill payments. Credit-card purchases count as expenses. |
| FIN-014 | A Credit Card's Outstanding Due shall be presented separately from any Parent Account's Recorded Balance and shall not be silently merged into it. How the two combine into a net position is **[UD-012]**. |
| FIN-015 | Calculations shall use only the authenticated user's own records. |
| FIN-016 | A payment method and its Parent Account are distinct concepts; the same money shall never be counted once through the account and again through the payment method. |
| FIN-017 | Recorded figures are based on user entries and are not synchronised with any bank or payment provider. |
| FIN-018 | **Derived values.** Account balances, credit-card dues and borrowing outstanding are calculated from transactions on demand and are never stored (DEC-01). |
| FIN-019 | A Deposit increases the target account's balance and is excluded from income and expense totals (DEC-10). |

### 10.1 Worked illustration of the credit-card flow

The figures below are illustrative. Expense recognition in the totals follows DEC-08 (at purchase). A fuller example including deposits, borrowing and transfers is in [Database-Design.md §9.3](../03-technical-design/Database-Design.md).

| Step | Bank of Baroda Recorded Balance | Credit Card Outstanding Due | Expense total |
|---|---|---|---|
| Start (opening balance ₹50,000; no dues) | ₹50,000 | ₹0 | ₹0 |
| UPI expense ₹378 (parent: Bank of Baroda) | ₹49,622 | ₹0 | ₹378 |
| Credit Card expense ₹2,000 | ₹49,622 (unchanged) | ₹2,000 | ₹2,378 *(DEC-08)* |
| Credit-Card Bill Payment ₹2,000 from Bank of Baroda | ₹47,622 | ₹0 | ₹2,378 (**no further increase**; FIN-006) |

---

## 11. Out-of-Scope Functionality (Semester 3)

| ID | Excluded item |
|---|---|
| OOS-001 | Any real banking, UPI, card or payment-gateway integration; payment initiation or processing; holding funds; automatic bank/statement synchronisation. |
| OOS-002 | Storing bank login credentials, full account numbers, full card numbers, PINs or CVVs. |
| OOS-003 | Purchase affordability planner. |
| OOS-004 | Loan and EMI calculator or repayment planner. |
| OOS-005 | Budget management and budget alerts. |
| OOS-006 | Recurring transactions and bill management or reminders. |
| OOS-007 | Advanced search, extensive filtering, CSV export, backup/restore, bank-statement CSV import, daily statements and detailed timelines. |
| OOS-008 | Advanced charts, analytics, projections and forecasting. |
| OOS-009 | Money lending and recovery tracking (money lent to others). |
| OOS-010 | Enhanced credit-card tracking: credit limits, billing cycles, due dates, minimum due, interest, fees, EMI conversion, rewards (excluded by DEC-08; candidate Semester 4 items). |
| OOS-011 | Shared household or joint-account management. |
| OOS-012 | Investment, tax, AI-generated advice and loan application features. |
| OOS-013 | Custom financial cycles (for example the 7th to the 6th of the next month) and custom category management. |
| OOS-014 | Email verification, social login and multi-factor authentication. Password reset is included in Module 1. |
| OOS-015 | Any direct editing or adjustment of a balance, and editing an opening balance after account creation (DEC-01, DEC-12). |
| OOS-016 | Soft deletion, undo of deleted transactions and audit history (DEC-06). |

---

## 12. Dependencies

| ID | Dependency |
|---|---|
| DEP-001 | Credit Card dues (FR-024–028) depend on the Parent Account / Linked Payment Method model (FR-008, FR-016–017). |
| DEP-002 | Income, expense, transfer and bill-payment features depend on Parent Accounts (M2). |
| DEP-003 | Every module other than M1 depends on authentication and per-user data isolation (M1). |
| DEP-004 | Dashboard and history (M6) depend on all transaction-producing features (M3, M4, transfers, M5, bill payments). |
| DEP-005 | Repayments (FR-049) depend on Borrowings (FR-047). |
| DEP-006 | Detailed designs depend on approved decisions; the M2/M3 decisions previously tracked as OPEN-01/02/03/06/07 are recorded in DEC-18–DEC-23 (§13). |
| DEP-007 | Semester 4 planning features depend on a stable, correct Semester 3 data model (see Semester-4-Roadmap.md). |

---

## 13. Open Decisions and Status of Earlier Decisions

The approved decisions DEC-01 to DEC-27 resolve the M2/M3 items previously listed here and the four M4/M5 pre-implementation decisions. Reasoning is in [Project-Decisions.md](../04-decisions-and-research/Project-Decisions.md). OPEN-04 is resolved by DEC-16 and OPEN-05 is resolved by DEC-17. No approved M2–M5 decision remains open.

### 13.1 Resolved M2/M3 decisions

| Former open item | Finalized rule | Decision |
|---|---|---|
| OPEN-01 | Cash-to-Bank deposit requires a Cash source and Bank target and moves equal amounts | DEC-19 |
| OPEN-02 | Outstanding borrowing received into an account blocks closure; settled borrowing history does not | DEC-20 |
| OPEN-03 | Transactions involving inactive accounts/methods remain read-only until reactivation | DEC-20 |
| OPEN-06 | Opening balance is a non-negative integer-paise value and immutable | DEC-21 |
| OPEN-07 (income) | Income date must be today or earlier in its explicit request offset; other transaction-date behavior is unchanged | DEC-23 |

### 13.2 Status of earlier open items (UD)

| UD | Status | UD | Status |
|---|---|---|---|
| UD-001 | Resolved (DEC-12) | UD-014 | Resolved (DEC-07) |
| UD-002 | Resolved (DEC-06) | UD-015 | Resolved (DEC-07) |
| UD-003 | Resolved (DEC-06) | UD-016 | Resolved (DEC-06, DEC-07) |
| UD-004 | Resolved (DEC-04) | UD-017 | Resolved (DEC-06, DEC-09) |
| UD-005 | Resolved (DEC-04) | UD-018 | Resolved (DEC-20); inactive records are read-only until reactivation |
| UD-006 | Resolved (DEC-16A); one method per type, older multiplicity rule superseded | UD-019 | Resolved (CL-14) |
| UD-007 | Resolved (DEC-08) | UD-020 | Resolved (DEC-13) |
| UD-008 | Resolved (DEC-17) | UD-021 | Resolved (DEC-15); 1-hour JWTs, `/me`, and per-token revocation; hosting/deployment deferred |
| UD-009 | Resolved (DEC-06, DEC-08) | UD-022 | Resolved for income (DEC-23); other transaction date behavior unchanged |
| UD-010 | Resolved — excluded (DEC-08) | UD-024 | Resolved — optional free text for bank accounts (DEC-22) |
| UD-011 | Resolved — excluded (DEC-08) | UD-026 | Resolved (DEC-14) |
| UD-012 | Deferred to UI design | UD-013 | Resolved (DEC-07) |

UD-023 and UD-025 were never used.
---

## 14. Traceability

### 14.1 Annexure I → requirements

| Annexure I statement | Requirements |
|---|---|
| ¶1: users use bank accounts, cash, UPI and cards; difficult to record income, expenses, transfers and outstanding liabilities | FR-008–FR-023, FR-040–FR-046, FR-047–FR-055 |
| ¶2: record income and expenses with dates, amounts, categories, payment methods, associated accounts and descriptions | FR-029–FR-039, FR-064 |
| ¶2: support multiple financial accounts and monitor balances | FR-008–FR-015 |
| ¶2: track borrowed money and repayments | FR-047–FR-055 |
| ¶2: review activities through transaction histories and reports | FR-056–FR-064 |
| ¶3: manage transactions, view account-wise balances, generate financial summaries | FR-011, FR-029–FR-038, FR-056–FR-059 |
| ¶3: web application using the MERN stack | CON-002 |
| ¶4: foundation for future planning (affordability, loan repayments, recurring commitments) | Out of scope for Semester 3 (OOS-003–OOS-006); see Semester-4-Roadmap.md |
| ¶5: practical, user-friendly, extensible platform | NFR-001, NFR-002, NFR-009 |
| Deposits are not named in Annexure I; added by approved decision DEC-10 as supporting functionality | FR-068–FR-071, FIN-019 |

### 14.2 Project Overview → requirements

| Overview section | Requirements |
|---|---|
| §8.1 Authentication | FR-001–FR-007, SEC-001–SEC-004 |
| §8.2 Account management | FR-008–FR-023, FR-072–FR-075 |
| §8.3 Income | FR-029–FR-033 |
| §8.4 Expenses | FR-034–FR-038 |
| §8.5 Transfers | FR-040–FR-046 |
| §8.6 Borrowed money | FR-047–FR-055 |
| §8.7 Dashboard and history | FR-056–FR-064 |
| §9 Supporting requirements | FR-065–FR-067, NFR-001–NFR-009, SEC-001–SEC-010, FIN-001–FIN-019 |
| §12 Financial concepts | FIN-001–FIN-017 |
| §13 Out of scope | OOS-001–OOS-014 |
| §19 Decisions to finalise | M2/M3 items settled by DEC-18–DEC-23 ([Project-Decisions.md](../04-decisions-and-research/Project-Decisions.md)) |

### 14.3 Approved decisions → requirements

| Decision | Requirements |
|---|---|
| DEC-01 Calculated balances | FR-015, FR-073, FR-075, FIN-018 |
| DEC-02 Unified transactions | DR-004, FR-068–FR-071 |
| DEC-03 Integer paise | DR-005, FIN-011 |
| DEC-04 Payment methods | FR-009, FR-016, FR-017, FR-019, FR-072, DR-003 |
| DEC-05 Account identity | FR-008, FR-074, DR-002 |
| DEC-06 Deletion and validation | FR-028, FR-033, FR-038, FR-043, FR-055, DR-009 |
| DEC-07 Borrowing and repayment | FR-047–FR-055, FIN-008 |
| DEC-08 Credit-card accounting | FR-024–FR-028, FIN-002, FIN-006 |
| DEC-09 Transfers | FR-040–FR-046, FIN-007 |
| DEC-10 Deposits | FR-068–FR-071, FIN-019 |
| DEC-11 Account deactivation | FR-014, FR-072 |
| DEC-12 Opening balance | FR-013, FR-073 |
| DEC-13 Categories | FR-039 |
| DEC-14 Dates | FR-059, NFR-011 |
| DEC-15 Authentication | FR-001, OOS-014 |

---

## 15. Source Review: Conflicts and Observations

These were identified while reviewing the foundation material. **No foundation document has been changed.** A recommendation is given where an update would be sensible, to be actioned only if the document owner approves.

| ID | Finding | Handling in this specification | Recommendation |
|---|---|---|---|
| CF-001 | **Closed.** The repository files were not available when version 1.0 of this document was written. | They were reviewed on 20 November 2026 (`AGENTS.md`, `CLAUDE.md`, `README.md` and the foundation documents). The requirements files matched the approved text. | None. |
| CF-002 | **Module count.** Overview §7.1 lists **seven** Semester 3 modules, with "Account transfers" as a module. The approved scope has **six** modules, with transfers as supporting functionality. | Six modules used; transfers retained as supporting functionality (FR-040–FR-046). No functionality is lost. | Update Overview §7.1 when convenient. |
| CF-003 | **Account model.** Overview §8.2 lists "Cash, bank account, UPI, debit card and credit card" together as account/payment-method concepts and leaves the model open (§19.1, §19.2). The approved clarification chooses a hierarchical model. | Hierarchical model adopted (§3.2). This is a refinement consistent with Overview §8.2 and §17.3, not a contradiction. | Record in a decision log. |
| CF-004 | **Balance formula.** Overview §12.1 gives Recorded balance = Opening balance + Credits − Debits for "an account". A Credit Card has no balance and does not debit the parent at purchase. | The formula is applied only to Parent Accounts; Credit Cards use FIN-002. | Add a note to Overview §12.1. |
| CF-005 | **Liabilities.** Overview §8.6 treats only borrowed money as a liability; credit-card dues are a second liability, and Overview §19.2 left credit-card handling open. | **Resolved by DEC-08**: basic credit-card dues and bill payments are part of Semester 3; interest, billing cycles, limits and fees are excluded. | None. |
| CF-006 | **Annexure I and transfers.** Annexure I ¶1 mentions "transfers" and "outstanding liabilities" in the problem context, but ¶2–¶3 do not list transfers as a system function. | Transfers are supporting functionality, traceable to ¶1. | None. |
| CF-007 | **Time field.** Annexure I ¶2 lists transaction "dates"; the approved scope and Overview §8.3 add time. | Both date and time are recorded. This is a small, compatible extension. | None. |
| CF-008 | **Roadmap breadth.** The Semester 4 candidate list contains items not named in Overview §7.2/§14, such as daily statements and timelines, backup/restore, custom financial cycles and enhanced credit-card tracking. | They appear only as proposals in the roadmap. | Overview §7.2 states that the Semester 4 scope will be chosen later, so this is compatible. |
| CF-009 | **Method list.** The scope notes list "Bank Transfer" as an example payment method, but the first Parent Account clarification listed only UPI, Debit Card and Credit Card. | **Resolved by DEC-04**: `bank_transfer` is a supported method type. | None. |
| CF-010 | **Privacy data.** Overview §8.2 suggests a label or last four digits. | Bank Name and last four digits identify bank accounts; owner name is optional (DEC-05, DEC-22). Full numbers are never stored (SEC-005). | None. |
| CF-011 | **Deposits.** Annexure I and the Overview do not mention deposits. | Added by DEC-10 as supporting functionality; foundation documents unchanged. | Mention in the Overview when it is next revised. |
| CF-012 | **"Cash deposit to bank" source.** Earlier wording raised a bank balance without lowering cash. | Superseded by DEC-19: require a Cash source and Bank target and move equal amounts. | None. |

---

*End of document.*


