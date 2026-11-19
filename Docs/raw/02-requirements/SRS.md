# Software Requirements Specification (SRS)

## Personal Finance Management and Planning System

| Item | Detail |
|---|---|
| Project | Personal Finance Management and Planning System |
| Academic context | MCA Thesis/Project, academic year 2026–27 (Semester 3 core build; Semester 4 potential enhancements) |
| Technology direction | MERN — MongoDB, Express.js, React.js, Node.js |
| Document | `raw/02-requirements/SRS.md` |
| Version / status | 1.0 — Draft for review |
| Date | 13 November 2026 |
| Companion documents | [Semester-3-Features.md](./Semester-3-Features.md), [Semester-4-Roadmap.md](./Semester-4-Roadmap.md) |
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
| UD-nnn | Unresolved design decision |
| CF-nnn | Conflict or observation found while reviewing source documents |

**Keywords.** "Shall" marks a mandatory Semester 3 requirement. "May" marks an optional capability. Where a requirement depends on an open decision, it carries a tag such as **[UD-007]**. Such a requirement states only what is already confirmed; the open part is described in §13 and no rule has been invented to fill it.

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

Where sources conflict, the conflict is reported in §15 and is not silently resolved by editing the foundation documents. **The foundation documents are not modified by this specification.**

### 1.4 Definitions

| Term | Definition |
|---|---|
| **Virtual record** | A record the user creates manually inside the application. It is not connected to any real bank, card or payment system. |
| **Parent Account** | A manually created financial account (for example "Bank of Baroda" or "Cash") that holds a recorded balance. It is the only balance-holding account concept for UPI and debit-card activity. |
| **Linked Payment Method** | A manually created record of a way of paying or receiving money (UPI, Debit Card, Credit Card) organised under exactly one Parent Account. |
| **Payment method** | The descriptive "how" of a transaction. It is a separate concept from the Parent Account that the transaction belongs to. |
| **Recorded Balance** (also "available balance") | A Parent Account's balance computed from its opening balance and the recorded transactions that affect it. It is not the real bank balance. |
| **Credit Card Outstanding Due** | The amount the user owes on a Credit Card, accumulated from credit-card transactions and reduced by recorded bill payments. It is a liability, tracked separately from any Parent Account balance. |
| **Credit-Card Bill Payment** | A record that the user paid some or all of a Credit Card's outstanding due from one of their own accounts. |
| **Borrowing** | Money received from another person with an obligation to repay. It is a liability, not income. |
| **Borrowing Repayment** | A recorded payment that reduces the outstanding amount of a Borrowing. |
| **Internal Transfer** | A movement of money between two of the same user's Parent Accounts. |
| **Transaction types** | Income, Expense, Transfer, Borrowing, Borrowing Repayment and Credit-Card Bill Payment. |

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
| M2 | Account Management | Parent Accounts, Linked Payment Methods, opening balances, account-wise balances, deactivation, Credit Card outstanding dues and bill payments. |
| M3 | Income Management | Add, edit and delete income transactions. |
| M4 | Expense Management | Add, edit and delete expense transactions. |
| M5 | Borrowed Money Management | Borrowings, repayments, partial repayments, outstanding amount, repayment history. |
| M6 | Dashboard and Transaction History | Totals, account-wise balances, recent transactions, monthly summary, chronological history, transaction details. |

Supporting functionality (not a separate module): **Internal Transfers** between a user's own Parent Accounts, correct balance maintenance after add/edit/delete, and basic validation and error handling.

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
 ├── Parent Account  "Bank of Baroda"   (bank name, owner name, nickname, opening balance → Recorded Balance)
 │     ├── Linked Payment Method: UPI          → affects the parent's Recorded Balance
 │     ├── Linked Payment Method: Debit Card   → affects the parent's Recorded Balance
 │     └── Linked Payment Method: Credit Card  → creates its own Outstanding Due; no immediate parent deduction
 ├── Parent Account  "SBI"
 │     ├── Linked Payment Method: UPI
 │     └── Linked Payment Method: Debit Card
 └── Parent Account  "Cash"             (see UD-004 for how Cash is represented)
```

**How each payment method behaves**

| Payment method | Holds its own balance? | Effect of an expense | Effect of income |
|---|---|---|---|
| Cash | Via the Cash Parent Account **[UD-004]** | Decreases the Cash account's Recorded Balance | Increases the Cash account's Recorded Balance |
| UPI (linked to a parent) | **No** | Decreases the parent's Recorded Balance | Increases the parent's Recorded Balance |
| Debit Card (linked to a parent) | **No** | Decreases the parent's Recorded Balance | Increases the parent's Recorded Balance |
| Credit Card (linked to a parent) | **No balance; has an Outstanding Due** | Increases that card's Outstanding Due; parent balance unchanged at that time | Not supported in Semester 3 **[UD-011]** |
| Bank Transfer | Not yet decided | Not yet decided | Not yet decided **[UD-005]** |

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
| FR-001 | The system shall allow a visitor to register a user account. The required registration fields and any uniqueness rules are defined in later documents **[UD-021]**. | Overview §8.1 |
| FR-002 | The system shall allow a registered user to log in with valid credentials and shall reject invalid credentials without revealing which part was wrong. | Overview §8.1 |
| FR-003 | The system shall allow a logged-in user to log out, after which protected pages and data shall no longer be accessible without logging in again. | Overview §8.1 |
| FR-004 | The system shall store passwords only in a securely hashed form and never as plain text (see SEC-001). | Overview §§8.1, 9.3 |
| FR-005 | The frontend shall protect application routes so that unauthenticated visitors are redirected to login. | Overview §8.1 |
| FR-006 | The backend shall require authentication for every non-public operation. Frontend route protection alone is not sufficient. | Overview §9.3 |
| FR-007 | The system shall associate every financial record with the owning user and shall restrict reading, creating, editing and deleting to that user. | Overview §§8.1, 9.3 |

### 5.2 Module M2 — Account Management: Parent Accounts

| ID | Requirement | Source |
|---|---|---|
| FR-008 | The system shall allow a user to create a **Parent Account** by entering: bank name, account owner name, account name or nickname, and opening balance. These are manually entered virtual records. | Approved clarification |
| FR-009 | The system shall allow the user to create a **Cash** account as a manually created virtual account. Bank-specific details do not apply to it **[UD-004]**. | Approved scope; Annexure I ¶1 |
| FR-010 | The system shall allow a user to create and manage multiple Parent Accounts. | Annexure I ¶2; Overview §8.2 |
| FR-011 | The system shall display each Parent Account with its current Recorded Balance (account-wise balances). | Annexure I ¶3; Overview §8.2 |
| FR-012 | The system shall allow a user to edit the details of their Parent Accounts. | Overview §8.2 |
| FR-013 | The system shall record an opening balance for each Parent Account. Whether it can be changed after transactions exist, and whether it may be zero or negative, is undecided **[UD-001, UD-003]**. | Overview §8.2 |
| FR-014 | The system shall allow a user to deactivate a Parent Account. Historical records of a deactivated account shall be preserved. The effects of deactivation are detailed in **[UD-018]**. | Overview §8.2 |
| FR-015 | A Parent Account's Recorded Balance shall be computed from its opening balance and the recorded transactions that affect it. UPI and Debit Card transactions linked to it shall be included. Credit Card transactions shall not be deducted from it at the time of the purchase (see FIN-001, FIN-004). | Approved clarification |

### 5.3 Module M2 — Account Management: Linked Payment Methods

| ID | Requirement | Source |
|---|---|---|
| FR-016 | The system shall allow a user to create Linked Payment Methods under a Parent Account. The supported types are **UPI, Debit Card and Credit Card**. These are virtual records; no real UPI ID, card or bank is contacted. Whether several methods of the same type may exist under one parent is undecided **[UD-006]**. | Approved clarification |
| FR-017 | Every Linked Payment Method shall belong to exactly one Parent Account, and that association shall be maintained for as long as the method exists. Moving a method to a different parent is undecided **[UD-019]**. | Approved clarification |
| FR-018 | The system shall display each Parent Account together with its Linked Payment Methods. | Approved clarification |
| FR-019 | The system shall allow a user to edit and deactivate their Linked Payment Methods. Historical transactions that used a method shall remain intact **[UD-018]**. | Overview §8.2 |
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
| FR-026 | The system shall allow a user to record a Credit-Card Bill Payment that reduces the Outstanding Due of a Credit Card and decreases the Recorded Balance of the account used to pay it. The paying-account rules, partial/over-payment and related details are undecided **[UD-009]**. | Approved clarification (accounting review) |
| FR-027 | A Credit-Card Bill Payment shall not be counted as income, and shall not be counted as an expense in a way that double-counts the original credit-card purchase (see FIN-006). Which of the two events is the recognised expense is recorded as **[UD-007]**. | Overview §9.1 |
| FR-028 | Editing or deleting a credit-card expense or a Credit-Card Bill Payment shall keep the Outstanding Due and the affected account balance consistent. Edge cases are tracked under **[UD-009]**. | Overview §9.1 |

### 5.5 Module M3 — Income Management

| ID | Requirement | Source |
|---|---|---|
| FR-029 | The system shall allow a user to add an income transaction. | Annexure I ¶2 |
| FR-030 | An income transaction shall record: amount, date, time, category, associated Parent Account, payment method, and an optional description/source. | Annexure I ¶2; approved scope |
| FR-031 | Recording income shall increase the Recorded Balance of the selected Parent Account and shall contribute to income totals. | Overview §8.3 |
| FR-032 | The system shall allow a user to edit an income transaction and shall correctly adjust affected balances and totals. | Overview §8.3 |
| FR-033 | The system shall allow a user to delete an income transaction and shall correctly adjust affected balances and totals. Whether deletion is permanent or soft is undecided **[UD-002]**. | Overview §8.3 |

### 5.6 Module M4 — Expense Management

| ID | Requirement | Source |
|---|---|---|
| FR-034 | The system shall allow a user to add an expense transaction. | Annexure I ¶2 |
| FR-035 | An expense transaction shall record: amount, date, time, category, associated Parent Account, payment method, and an optional description/payee. | Annexure I ¶2; approved scope |
| FR-036 | Recording an expense shall affect balances according to the payment method: **Cash, UPI and Debit Card** shall decrease the relevant Parent Account's Recorded Balance; **Credit Card** shall increase that card's Outstanding Due (FR-024). Every expense shall contribute to expense totals subject to **[UD-007]**. | Approved clarification |
| FR-037 | The system shall allow a user to edit an expense transaction and shall correctly adjust affected balances, dues and totals. This includes the case where the payment method or account is changed. | Overview §8.4 |
| FR-038 | The system shall allow a user to delete an expense transaction and shall correctly adjust affected balances, dues and totals **[UD-002]**. | Overview §8.4 |

### 5.7 Categories

| ID | Requirement | Source |
|---|---|---|
| FR-039 | Every income and expense transaction shall have a category chosen from a selectable set of categories. For Semester 3 the set is predefined and custom category management is deferred to Semester 4. The contents of the predefined list are undecided **[UD-020]**. | Annexure I ¶2; Overview §19.8; scope decision |

### 5.8 Supporting functionality — Internal Transfers

| ID | Requirement | Source |
|---|---|---|
| FR-040 | The system shall allow a user to record a transfer between two of their own Parent Accounts, with an amount and a date/time. | Overview §8.5 |
| FR-041 | A transfer shall decrease the source account's Recorded Balance and increase the destination account's Recorded Balance by the same amount. | Overview §8.5 |
| FR-042 | A transfer shall not be counted as income or as an expense. | Overview §§8.5, 12.4 |
| FR-043 | The system shall reject invalid transfers: the same account as source and destination, an account belonging to another user, and invalid amounts. Behaviour for insufficient funds and for deactivated accounts is undecided **[UD-003, UD-017]**. | Overview §8.5 |
| FR-044 | Transfers shall appear in transaction history and be identifiable as transfers. | Overview §8.5 |
| FR-045 | A transfer shall update both balances as one logical operation: either both changes are applied or neither is. | Overview §9.1 |
| FR-046 | The system shall keep balances consistent if a transfer is corrected. Whether transfers can be edited or deleted is undecided **[UD-017]**. | Overview §8.5 |

Transfers occur between **Parent Accounts**, not between payment methods. Whether a transfer may record the payment method used is undecided **[UD-017]**.

### 5.9 Module M5 — Borrowed Money Management

| ID | Requirement | Source |
|---|---|---|
| FR-047 | The system shall allow a user to record a Borrowing with: lender (person's name), amount, date, and optional notes. | Annexure I ¶2; scope |
| FR-048 | A Borrowing shall be treated as a liability and shall not be counted as earned income. | Overview §§8.6, 12.5 |
| FR-049 | The system shall allow a user to record Borrowing Repayments against a Borrowing. | Annexure I ¶2 |
| FR-050 | The system shall support partial repayments, so that several repayments can reduce one Borrowing over time. | scope |
| FR-051 | The system shall calculate and display total borrowed, total repaid and outstanding borrowed amount (FIN-009). | Overview §8.6 |
| FR-052 | The system shall display a repayment history for each Borrowing. | Overview §8.6 |
| FR-053 | A repayment shall be associated with the correct Borrowing. The system shall prevent a repayment from being applied to an unrelated Borrowing. Over-payment handling is undecided **[UD-015]**. | Overview §9.1 |
| FR-054 | The system shall represent the effect of Borrowing and Repayment on account balances consistently. Whether an account (and payment method) is selected is undecided **[UD-013, UD-014]**. | Overview §19.3–19.4 |
| FR-055 | The system shall keep outstanding amounts consistent if a Borrowing or Repayment is edited or deleted. The rules are undecided **[UD-016]**. | Overview §9.1 |

### 5.10 Module M6 — Dashboard and Transaction History

| ID | Requirement | Source |
|---|---|---|
| FR-056 | The dashboard shall display total recorded income and total recorded expenses for a default or selected period. | Annexure I ¶3; Overview §8.7 |
| FR-057 | The dashboard shall display account-wise balances for Parent Accounts. Credit Card Outstanding Dues shall be shown separately from balances. Aggregate presentation is undecided **[UD-012]**. | Annexure I ¶3 |
| FR-058 | The dashboard shall display recent transactions. | Overview §8.7 |
| FR-059 | The dashboard shall display basic monthly income and expense summaries. What "month" means is undecided **[UD-026]**. | Annexure I ¶3; Overview §8.7 |
| FR-060 | The system shall display transaction history in chronological order. | Annexure I ¶2; Overview §8.7 |
| FR-061 | History and dashboard shall distinguish income, expenses, transfers, borrowings, borrowing repayments and credit-card bill payments. | Overview §8.7 |
| FR-062 | The user shall be able to inspect the details of an individual transaction. | Overview §8.7 |
| FR-063 | Transaction history in Semester 3 shall remain basic. Advanced multi-field search, extensive filtering, exports and advanced analytics are not required (OOS-007). | Overview §8.7 |
| FR-064 | The payment method used shall be recorded and visible for each transaction to which it applies, so the user can identify which payment method was used. | Annexure I ¶2; approved clarification |

### 5.11 Cross-cutting functional requirements

| ID | Requirement | Source |
|---|---|---|
| FR-065 | The system shall validate required fields and data rules on both frontend and backend. Exact limits are defined in the validation document. | Overview §9.2 |
| FR-066 | The system shall return understandable error messages and handle missing, deleted or inaccessible records safely. | Overview §9.2 |
| FR-067 | The system shall give clear success and failure feedback, and shall define empty, loading and error states. | Overview §§9.2, 9.4 |

---

## 6. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-001 | Usability | The interface shall be understandable to a non-technical user. Common tasks such as recording an expense shall take a reasonable number of steps. |
| NFR-002 | Usability | The application shall work on common desktop and mobile screen sizes. |
| NFR-003 | Usability | Forms shall clearly mark required fields and display validation errors next to the relevant field. |
| NFR-004 | Usability | Empty, loading and error states shall be considered for every data screen. |
| NFR-005 | Usability | The interface shall make the Parent Account, the payment method and the Credit Card Outstanding Due visibly distinct, so the user is never led to think a payment method holds its own balance. |
| NFR-006 | Reliability | Operations that change more than one record, such as transfers and bill payments, shall be atomic. A failed operation shall not leave balances partly updated. |
| NFR-007 | Accuracy | Calculated balances, dues and totals shall be identical across every screen that displays them. |
| NFR-008 | Performance | Common screens shall respond quickly enough for normal interactive use with a single user's realistic data volume. Measurable targets will be set in the testing documentation. |
| NFR-009 | Maintainability | Frontend, backend and data responsibilities shall be separated. Financial rules shall be implemented in one place rather than repeated across screens. |
| NFR-010 | Compatibility | The application shall work in current versions of widely used desktop and mobile web browsers. |
| NFR-011 | Localisation | Monetary values shall be presented in Indian Rupees (₹). Date and time conventions are set by **[UD-022]**. |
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
| DR-002 | A Parent Account shall store: bank name (where applicable, see UD-004), account owner name, account name/nickname, opening balance and its active/inactive status. |
| DR-003 | A Linked Payment Method shall store its type (UPI, Debit Card or Credit Card), a non-sensitive label, and its link to exactly one Parent Account. |
| DR-004 | A transaction shall store its type, amount, date and time, category (income/expense), Parent Account, payment method (where applicable) and optional description/source/payee. |
| DR-005 | Monetary values shall be stored and processed using a representation that avoids floating-point rounding errors (see FIN-011). |
| DR-006 | Records shall reference each other consistently: a transaction's payment method must belong to its Parent Account, and a repayment must reference its Borrowing. |
| DR-007 | Records shall carry creation and last-updated information to support troubleshooting and future auditing. |
| DR-008 | The system shall not store full bank-account numbers, full card numbers, CVV, PIN, passwords or bank credentials. |
| DR-009 | Deletion and retention behaviour (permanent or soft) is set by **[UD-002]**. |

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
| FIN-001 | **Parent Recorded Balance.** Recorded Balance = opening balance + amounts credited to the account (income received; transfers in; borrowings received **[UD-013]**) − amounts debited from it (Cash, UPI and Debit Card expenses; transfers out; Credit-Card Bill Payments made from it; repayments made from it **[UD-014]**). |
| FIN-002 | **Credit Card Outstanding Due.** Outstanding Due = opening due **[UD-008]** + credit-card expenses − Credit-Card Bill Payments (adjusted for refunds and charges **[UD-011]**). |
| FIN-003 | UPI and Debit Card transactions affect only the Recorded Balance of the Parent Account they are linked to. They have no balance of their own. |
| FIN-004 | A Credit Card transaction does not change any Parent Account's Recorded Balance when it is recorded; it changes only the Credit Card's Outstanding Due. |
| FIN-005 | A Credit-Card Bill Payment shall reduce the Credit Card's Outstanding Due and decrease the paying account's Recorded Balance by the same amount, as one atomic operation. |
| FIN-006 | The system shall not double-count credit-card spending: the purchase and the later bill payment shall not both be counted as expenses. Which of them is the recognised expense is **[UD-007]**. |
| FIN-007 | A transfer shall decrease the source and increase the destination by the same amount, atomically, and shall not affect income or expense totals. |
| FIN-008 | A Borrowing is a liability and shall never be counted as income. Whether a Borrowing Repayment counts in expense totals is **[UD-015]**. |
| FIN-009 | **Outstanding borrowed amount** = total borrowed − total repaid, for each Borrowing and for the user as a whole. |
| FIN-010 | Editing or deleting any transaction shall be equivalent to reversing its original effect and applying its corrected effect, leaving all balances, dues and totals consistent. |
| FIN-011 | Monetary amounts shall be handled so that no rounding errors arise and shall be expressed in INR. Precision and limits are defined in the validation document. |
| FIN-012 | Dashboard, account views and history shall use the same calculation logic, so that the same figure is never shown with two different values. |
| FIN-013 | Income and expense totals shall include only income and expense transactions. They shall exclude transfers, borrowings, borrowing repayments and Credit-Card Bill Payments, except as set by UD-007 and UD-015. |
| FIN-014 | A Credit Card's Outstanding Due shall be presented separately from any Parent Account's Recorded Balance and shall not be silently merged into it. How the two combine into a net position is **[UD-012]**. |
| FIN-015 | Calculations shall use only the authenticated user's own records. |
| FIN-016 | A payment method and its Parent Account are distinct concepts; the same money shall never be counted once through the account and again through the payment method. |
| FIN-017 | Recorded figures are based on user entries and are not synchronised with any bank or payment provider. |

### 10.1 Worked illustration of the credit-card flow

The figures below are illustrative. Expense recognition in the totals follows **[UD-007]**, whose proposed default is recognition at purchase.

| Step | Bank of Baroda Recorded Balance | Credit Card Outstanding Due | Expense total |
|---|---|---|---|
| Start (opening balance ₹50,000; no dues) | ₹50,000 | ₹0 | ₹0 |
| UPI expense ₹378 (parent: Bank of Baroda) | ₹49,622 | ₹0 | ₹378 |
| Credit Card expense ₹2,000 | ₹49,622 (unchanged) | ₹2,000 | ₹2,378 *(proposed default, UD-007)* |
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
| OOS-010 | Enhanced credit-card tracking: credit limits, billing cycles, due dates, minimum due, interest, fees, EMI conversion, rewards (candidate Semester 4 items; see UD-010, UD-011). |
| OOS-011 | Shared household or joint-account management. |
| OOS-012 | Investment, tax, AI-generated advice and loan application features. |
| OOS-013 | Custom financial cycles (for example the 7th to the 6th of the next month) and custom category management. |
| OOS-014 | Password reset, email verification, social login and multi-factor authentication, unless later required (Overview §8.1). |

---

## 12. Dependencies

| ID | Dependency |
|---|---|
| DEP-001 | Credit Card dues (FR-024–028) depend on the Parent Account / Linked Payment Method model (FR-008, FR-016–017). |
| DEP-002 | Income, expense, transfer and bill-payment features depend on Parent Accounts (M2). |
| DEP-003 | Every module other than M1 depends on authentication and per-user data isolation (M1). |
| DEP-004 | Dashboard and history (M6) depend on all transaction-producing features (M3, M4, transfers, M5, bill payments). |
| DEP-005 | Repayments (FR-049) depend on Borrowings (FR-047). |
| DEP-006 | Detailed design documents (business logic, database, API, validation, UI/UX) depend on resolving the relevant **UD** items below. |
| DEP-007 | Semester 4 planning features depend on a stable, correct Semester 3 data model (see Semester-4-Roadmap.md). |

---

## 13. Unresolved Requirements and Design Decisions

UD-023 and UD-025 are intentionally unused (numbers withdrawn during drafting and not reassigned, so existing references stay stable). No business rule has been invented for these items. Where a default is **Proposed**, it is offered for approval only. Priority: **P1** = blocks the database and business-logic design; **P2** = needed before the affected feature is built; **P3** = can be settled during detailed design.

### 13.1 Account model and credit cards (from the Parent Account clarification)

| ID | Decision needed | Affects | Priority | Proposed default (for approval) |
|---|---|---|---|---|
| UD-004 | How **Cash** is represented: as a Parent Account without bank details, with its own "Cash" payment method, or otherwise. Which Parent Account fields (bank name, owner name) apply to it. | FR-009, DR-002 | P1 | Treat Cash as a Parent Account of a "cash" kind with an implicit Cash payment method; bank name not applicable. |
| UD-005 | Where **Bank Transfer** (listed as a payment method in the scope notes) fits: a fourth linkable method, a parent-level method that affects the parent balance, or omitted. Not in the approved list of linkable methods (UPI, Debit Card, Credit Card). | §3.2 | P1 | Treat as a parent-level method affecting the parent's balance, pending approval. |
| UD-006 | Whether one parent may have several methods of the same type (for example two debit cards or two credit cards). | FR-016 | P1 | Allow, with a distinguishing label. |
| UD-007 | **Credit-card expense recognition timing.** Is the expense counted when the purchase is recorded, or when the bill is paid? Counting both would double-count (FIN-006). | FR-027, FR-036, FIN-006, FIN-013 | P1 | Count at purchase; treat bill payment as settlement of a liability, not an expense. |
| UD-008 | Whether a Credit Card can have an **opening outstanding due** when first created. | FIN-002 | P1 | Allow an optional opening due. |
| UD-009 | **Bill-payment rules.** Which accounts may pay (the card's own parent only, or any of the user's Parent Accounts); whether a payment method is recorded for the payment; partial payments; over-payment above the due; negative dues; effect of editing or deleting a purchase or payment that has already been settled. | FR-026, FR-028 | P1 | Any of the user's own active Parent Accounts; partial payments allowed; over-payment rejected. |
| UD-010 | Whether **credit limit** and available credit are tracked in Semester 3. | FR-025 | P2 | Defer to Semester 4. |
| UD-011 | Credit-card **refunds, reversals, cashback, fees and interest**, and whether income through a Credit Card is ever allowed. | FR-030, FIN-002 | P2 | Not supported in Semester 3; income may not use a Credit Card. |
| UD-012 | **Aggregate presentation** on the dashboard: whether "total balance" includes or excludes Credit Card dues and outstanding borrowings, and whether a net position is shown. | FR-057, FIN-014 | P2 | Show Parent balances, credit dues and borrowed outstanding as separate figures; no combined net figure. |
| UD-018 | Effects of **deactivation**: parent with linked methods, non-zero balance or unpaid credit due; method with historical use; whether deactivated accounts count in totals; reactivation. | FR-014, FR-019 | P2 | Deactivated records accept no new transactions; history is retained; reactivation allowed. |
| UD-019 | Whether a Linked Payment Method can be **moved** to a different parent. | FR-017 | P3 | Not allowed. |
| UD-024 | Purpose and validation of **account owner name**: whether it may differ from the registered user's name. | FR-008 | P3 | Free text, defaulting to the user's name. |

### 13.2 General financial and technical decisions (from Overview §19)

| ID | Decision needed | Affects | Priority | Proposed default (for approval) |
|---|---|---|---|---|
| UD-001 | Whether the opening balance can be edited after transactions exist, and how it is reconciled. | FR-013 | P1 | Editable, with a visible record of the change. |
| UD-002 | Permanent deletion versus soft deletion, and how balances are recalculated. | FR-033, FR-038, DR-009 | P1 | Soft deletion, excluded from calculations. |
| UD-003 | Whether balances may go **negative** (insufficient funds for transfers, expenses, opening balance). | FR-013, FR-043 | P1 | Reject transfers and bill payments that exceed the source balance; decide expenses separately. |
| UD-013 | Whether recording a **Borrowing** requires selecting the account (and payment method) that received the money. | FR-054, FIN-001 | P1 | Require a receiving Parent Account. |
| UD-014 | Which account or payment method **funds a Repayment**, and whether Credit Card use is allowed for it. | FR-054 | P1 | Require a paying Parent Account; Credit Card not allowed. |
| UD-015 | **Repayment linking and over-payment**: whether each repayment must reference one specific Borrowing; whether repayments count in expense totals. | FR-053, FIN-008 | P1 | Link to one Borrowing; reject over-payment; do not count as expense. |
| UD-016 | Editing or deleting a Borrowing that already has repayments, and editing or deleting a Repayment. | FR-055 | P2 | Block deletion of a Borrowing with repayments. |
| UD-017 | Transfer **edit/delete**; whether a transfer records a payment method; transfers involving deactivated accounts. | FR-043, FR-046 | P2 | Allow delete and edit with balance reversal; no payment method on transfers. |
| UD-020 | The **predefined category list** for income and expenses, and whether an "uncategorised" option exists. | FR-039 | P2 | List to be approved during feature design. |
| UD-021 | **Authentication details:** registration fields, mechanism, session expiry, whether an administrator role, email verification or password recovery exist; hosting/HTTPS. | FR-001, SEC-008, SEC-010 | P2 | Email and password; no administrator in Semester 3. |
| UD-022 | **Date/time and currency conventions:** storage, time zone, display format; whether future-dated or backdated transactions are allowed. | NFR-011, DR-004 | P2 | Store in UTC, display in the user's local time; allow backdating. |
| UD-026 | Definition of "month" for monthly summaries and the default dashboard period. | FR-056, FR-059 | P3 | Calendar month; custom cycles in Semester 4. |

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

### 14.2 Project Overview → requirements

| Overview section | Requirements |
|---|---|
| §8.1 Authentication | FR-001–FR-007, SEC-001–SEC-004 |
| §8.2 Account management | FR-008–FR-023 |
| §8.3 Income | FR-029–FR-033 |
| §8.4 Expenses | FR-034–FR-038 |
| §8.5 Transfers | FR-040–FR-046 |
| §8.6 Borrowed money | FR-047–FR-055 |
| §8.7 Dashboard and history | FR-056–FR-064 |
| §9 Supporting requirements | FR-065–FR-067, NFR-001–NFR-009, SEC-001–SEC-010, FIN-001–FIN-017 |
| §12 Financial concepts | FIN-001–FIN-017 |
| §13 Out of scope | OOS-001–OOS-014 |
| §19 Decisions to finalise | UD-001–UD-026 |

---

## 15. Source Review: Conflicts and Observations

These were identified while reviewing the foundation material. **No foundation document has been changed.** A recommendation is given where an update would be sensible, to be actioned only if the document owner approves.

| ID | Finding | Handling in this specification | Recommendation |
|---|---|---|---|
| CF-001 | The repository files named in the working instructions (`CLAUDE.md`, `AGENTS.md`, `README.md`, `raw/01-project-foundation/*`) were **not available** to the author. Sources actually used: the uploaded Project Overview v1.0, the Annexure I abstract text, and the Annexure II template text. | Requirements trace to those three sources. Repository rules in `CLAUDE.md`/`AGENTS.md` were not applied. | Re-check these documents against the repository files before approval. |
| CF-002 | **Module count.** Overview §7.1 lists **seven** Semester 3 modules, with "Account transfers" as a module. The approved scope has **six** modules, with transfers as supporting functionality. | Six modules used; transfers retained as supporting functionality (FR-040–FR-046). No functionality is lost. | Update Overview §7.1 when convenient. |
| CF-003 | **Account model.** Overview §8.2 lists "Cash, bank account, UPI, debit card and credit card" together as account/payment-method concepts and leaves the model open (§19.1, §19.2). The approved clarification chooses a hierarchical model. | Hierarchical model adopted (§3.2). This is a refinement consistent with Overview §8.2 and §17.3, not a contradiction. | Record in a decision log. |
| CF-004 | **Balance formula.** Overview §12.1 gives Recorded balance = Opening balance + Credits − Debits for "an account". A Credit Card has no balance and does not debit the parent at purchase. | The formula is applied only to Parent Accounts; Credit Cards use FIN-002. | Add a note to Overview §12.1. |
| CF-005 | **Liabilities.** Overview §8.6 treats only borrowed money as a liability. The approved clarification adds Credit Card dues as a second liability. Overview §19.2 left credit-card handling open. | Credit Card dues are included in Semester 3 as basic tracking (FR-024–FR-028). Advanced credit-card tracking stays in Semester 4. **This extends the previously approved six-module scope, so it needs explicit confirmation.** | Confirm that basic credit-card dues and bill payments are part of Semester 3. |
| CF-006 | **Annexure I and transfers.** Annexure I ¶1 mentions "transfers" and "outstanding liabilities" in the problem context, but ¶2–¶3 do not list transfers as a system function. | Transfers are supporting functionality, traceable to ¶1. | None. |
| CF-007 | **Time field.** Annexure I ¶2 lists transaction "dates"; the approved scope and Overview §8.3 add time. | Both date and time are recorded. This is a small, compatible extension. | None. |
| CF-008 | **Roadmap breadth.** The Semester 4 candidate list contains items not named in Overview §7.2/§14, such as daily statements and timelines, backup/restore, custom financial cycles and enhanced credit-card tracking. | They appear only as proposals in the roadmap. | Overview §7.2 states that the Semester 4 scope will be chosen later, so this is compatible. |
| CF-009 | **Method list.** The scope notes list "Bank Transfer" as an example payment method, but the approved Parent Account clarification lists only UPI, Debit Card and Credit Card as linkable. | Raised as UD-005. | Decide before database design. |
| CF-010 | **Privacy data.** Overview §8.2 suggests a label or last four digits. The approved clarification adds bank name and account owner name. | Compatible. Bank name and owner name are limited to what is stated; no account or card numbers are required (SEC-005). Last-four-digit storage is optional and undecided. | Decide during database design. |

---

*End of document.*


