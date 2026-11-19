# Semester 3 Features

# Semester 3 Feature Specification

## Personal Finance Management and Planning System

| Item | Detail |
|---|---|
| Document | `raw/02-requirements/Semester-3-Features.md` |
| Version / status | 1.0 — Draft for review |
| Date | 13 November 2026 |
| Parent document | [SRS.md](./SRS.md) — every `FR-`, `FIN-`, `SEC-`, `NFR-`, `DR-` and `UD-` identifier below is defined there |
| Roadmap | [Semester-4-Roadmap.md](./Semester-4-Roadmap.md) |
| Foundation documents (read-only) | Annexure I, Annexure II, Project Overview v1.0 |

---

## 1. How to Read This Document

This document describes the behaviour of each Semester 3 feature in implementable detail. It does **not** define database schemas, API endpoints, exact validation limits or technology choices; those belong to later design documents.

Each feature has the same structure: description, purpose, user actions, system behaviour, input fields, expected output, validation rules, business rules, acceptance criteria, dependencies, and open decisions.

**Status labels**

| Label | Meaning |
|---|---|
| **Confirmed** | Required by Annexure I, the approved Project Overview or the approved scope clarifications. |
| **Unresolved** | A decision is pending; tracked as `UD-nnn` in SRS §13. |
| **Proposed** | A default suggested for approval; not binding. |

Where a feature depends on an open decision, the confirmed behaviour is written as a requirement and the open part is listed separately under **Unresolved implementation decisions**. No rule has been invented to fill a gap. Acceptance criteria are written only for confirmed behaviour. Items that depend on an open decision are marked **[pending UD-nnn]**.

**Manual-entry-only reminder.** Everything in this document concerns virtual records created manually by the user. No feature contacts a bank, UPI service, card network or payment gateway, and none initiates or verifies a payment.

---

## 2. Core Concepts Used by All Features

### 2.1 Account structure (Confirmed)

| Concept | Description | Holds a balance? |
|---|---|---|
| **Parent Account** | A manually created account such as "Bank of Baroda", "SBI" or "Cash". Fields: bank name, account owner name, account name/nickname, opening balance. | **Yes** — its Recorded Balance |
| **Linked Payment Method** | UPI, Debit Card or Credit Card organised under exactly one Parent Account. | **No** for UPI and Debit Card (they act on the parent's balance). A Credit Card has an Outstanding Due instead. |
| **Credit Card Outstanding Due** | A liability accumulated by credit-card expenses and reduced by bill payments. | It is a liability, not a balance. |

```
Bank of Baroda (Parent Account, balance ₹X)
 ├── UPI           → acts on Bank of Baroda balance
 ├── Debit Card    → acts on Bank of Baroda balance
 └── Credit Card   → has its own Outstanding Due; Bank of Baroda balance not reduced at purchase
SBI (Parent Account, balance ₹Y)
 ├── UPI           → acts on SBI balance
 └── Debit Card    → acts on SBI balance
```

### 2.2 Effect of each transaction type

| Transaction | Parent balance (paying/receiving account) | Credit Card Outstanding Due | Income total | Expense total |
|---|---|---|---|---|
| Income (Cash / UPI / Debit Card) | Increases | – | Increases | – |
| Expense via Cash / UPI / Debit Card | Decreases | – | – | Increases |
| Expense via Credit Card | **Unchanged** | **Increases** | – | Increases **[UD-007]** |
| Credit-Card Bill Payment | Decreases (paying account) | Decreases | – | **No change** (FIN-006) |
| Transfer | Source decreases, destination increases | – | – | – |
| Borrowing | Receiving account increases **[UD-013]** | – | – | – (a liability, never income) |
| Borrowing Repayment | Paying account decreases **[UD-014]** | – | – | Treatment **[UD-015]** |

### 2.3 Worked example (illustrative)

Bank of Baroda opening balance ₹50,000, with UPI, Debit Card and Credit Card linked.

1. Expense ₹378 at "ABC Store" via **UPI** → Bank of Baroda ₹49,622. No real payment occurs; a record is created.
2. Expense ₹2,000 via **Credit Card** → Bank of Baroda stays ₹49,622; Credit Card Outstanding Due ₹2,000.
3. Credit-Card Bill Payment ₹2,000 from Bank of Baroda → Bank of Baroda ₹47,622; Outstanding Due ₹0; expense total is not increased again.
4. SBI is unaffected by any of these steps.

### 2.4 Transaction history labels

History must distinguish: **Income, Expense, Transfer, Borrowing, Borrowing Repayment, Credit-Card Bill Payment** (FR-061).

---

# MODULE 1 — User Authentication

Module purpose: let each person use the system privately, with their data isolated from other users. Traceability: Overview §8.1; FR-001–FR-007; SEC-001–SEC-004.

## F1.1 User Registration

| Aspect | Specification |
|---|---|
| **Description** | A visitor creates a user account. |
| **Purpose** | Establish an identity that owns all financial records. |
| **User actions** | Opens the registration page, enters details, submits. |
| **System behaviour** | Validates input; rejects a duplicate identity (rule per UD-021); stores the password only as a secure hash; creates the account; directs the user to login or signs them in (**UD-021**). |
| **Required inputs** | Identifier and password. The exact fields (for example name, email) are **Unresolved: UD-021**. |
| **Expected output** | Confirmation of successful registration, or field-level error messages. |
| **Validation rules** | Required fields present; identifier format valid; password meets a minimum-strength rule defined in the validation document; duplicate identities refused. |
| **Business rules** | Passwords are never stored or returned in plain text (FR-004, SEC-001, SEC-004). |

**Acceptance criteria**
- AC-F1.1-1: Given valid details, when the visitor registers, then an account is created and no password or hash appears in any response.
- AC-F1.1-2: Given an identity that is already registered, when registration is attempted, then it is refused with a clear message and no second account is created.
- AC-F1.1-3: Given a missing or invalid field, when the form is submitted, then the field error is displayed and nothing is stored.

**Dependencies:** none.
**Unresolved implementation decisions:** UD-021 (registration fields, email verification, password recovery).

## F1.2 User Login

| Aspect | Specification |
|---|---|
| **Description** | A registered user signs in. |
| **Purpose** | Gain access to their own records. |
| **User actions** | Enters credentials and submits. |
| **System behaviour** | Verifies credentials against the stored hash; establishes an authenticated, time-limited session; opens the user's dashboard. On failure, shows a generic message that does not reveal which credential was wrong. |
| **Required inputs** | Identifier and password. |
| **Expected output** | Access to the application, or an authentication error. |
| **Validation rules** | Both fields required. |
| **Business rules** | FR-002, SEC-002, SEC-008, SEC-009. |

**Acceptance criteria**
- AC-F1.2-1: Given correct credentials, when the user logs in, then the dashboard is shown with only that user's data.
- AC-F1.2-2: Given incorrect credentials, when the user logs in, then access is denied with a message that does not say which field was wrong.

**Dependencies:** F1.1. **Unresolved:** UD-021 (mechanism and session expiry).

## F1.3 Logout

| Aspect | Specification |
|---|---|
| **Description** | A signed-in user ends their session. |
| **User actions** | Selects Logout. |
| **System behaviour** | Ends the session and returns to login. Protected pages and data are no longer accessible. |
| **Expected output** | Login page shown. |

**Acceptance criteria**
- AC-F1.3-1: Given a logged-in user, when they log out, then navigating to a protected page redirects to login.
- AC-F1.3-2: Given a logged-out browser, when a protected API request is made, then it is refused.

**Dependencies:** F1.2.

## F1.4 Protected Routes and User-Specific Data Access

| Aspect | Specification |
|---|---|
| **Description** | All application pages and operations other than registration and login require authentication, and all data is private to its owner. |
| **Purpose** | Keep each user's finances isolated. |
| **System behaviour** | The frontend redirects visitors to login (FR-005). The backend independently authenticates every request (FR-006) and verifies ownership of every referenced record, including a payment method's parent account (SEC-003). It does not reveal whether another user's record exists (SEC-009). |
| **Business rules** | FR-007, SEC-002, SEC-003. |

**Acceptance criteria**
- AC-F1.4-1: Given user A and user B, when A requests any record owned by B, then access is denied.
- AC-F1.4-2: Given a request that bypasses the frontend, when it has no valid authentication, then the backend rejects it.
- AC-F1.4-3: Given user A creates a transaction that references one of user B's accounts or payment methods, then the request is rejected.

**Dependencies:** F1.2. Applies to every other feature.

---

# MODULE 2 — Account Management

Module purpose: let the user keep a virtual copy of their own accounts and payment methods, and see their recorded balances and credit dues. Traceability: Annexure I ¶2–¶3; Overview §8.2; FR-008–FR-028.

## F2.1 Create Parent Account

| Aspect | Specification |
|---|---|
| **Description** | The user creates a Parent Account, for example "Bank of Baroda" or "SBI", or a Cash account. This is a virtual record; no real bank account is contacted. |
| **Purpose** | Provide the balance-holding account to which transactions belong. |
| **User actions** | Opens "Add account", fills the form, submits. |
| **System behaviour** | Validates, stores the account for the current user, sets the Recorded Balance equal to the opening balance, and shows the account in the list. |

**Input fields**

| Field | Required | Notes |
|---|---|---|
| Bank name | Yes for bank accounts; not applicable to Cash **[UD-004]** | Free text or a selectable bank name; not connected to any bank system. |
| Account owner name | Yes | Purpose and validation **[UD-024]**. |
| Account name / nickname | Yes | Shown in lists and selectors. |
| Opening balance | Yes | Zero or negative values **[UD-003]**. |

| Aspect | Specification |
|---|---|
| **Expected output** | The new account with its Recorded Balance equal to the opening balance. |
| **Validation rules** | Required fields present; opening balance a valid monetary value; exact limits in the validation document. |
| **Business rules** | A user may create multiple Parent Accounts (FR-010). A Cash account may be created (FR-009). No full bank-account number, card number, CVV, PIN or credential is requested or stored (SEC-005). |

**Acceptance criteria**
- AC-F2.1-1: Given valid details, when the user creates "Bank of Baroda" with opening balance ₹50,000, then its Recorded Balance is ₹50,000.
- AC-F2.1-2: Given a user already has "Bank of Baroda", when they create "SBI", then both accounts exist and each has its own balance.
- AC-F2.1-3: Given a Cash account is created, then it works without bank details **[pending UD-004]**.
- AC-F2.1-4: Given account details are submitted, then no field asks for a full account number, card number, CVV or PIN.

**Dependencies:** F1.4.
**Unresolved implementation decisions:** UD-003, UD-004, UD-024.

## F2.2 View Accounts and Account-Wise Balances

| Aspect | Specification |
|---|---|
| **Description** | A list of the user's Parent Accounts, each with its Recorded Balance and its Linked Payment Methods. |
| **Purpose** | Answer "how much do I have in each account?" |
| **User actions** | Opens the Accounts screen; may open a single account. |
| **System behaviour** | Computes each Recorded Balance from the opening balance and the affecting transactions (FIN-001), using the same logic as the dashboard (FIN-012). The Outstanding Due of each Credit Card is shown separately from the balance (FIN-014). Inactive accounts are visibly marked **[UD-018]**. |
| **Expected output** | Parent accounts with balance and nested payment methods. |
| **Business rules** | FR-011, FR-015, FR-018, FR-057. |

**Acceptance criteria**
- AC-F2.2-1: Given Bank of Baroda ₹50,000 and a ₹378 UPI expense, then the account shows ₹49,622.
- AC-F2.2-2: Given Bank of Baroda and SBI each have a UPI method, when an expense is recorded through Bank of Baroda's UPI, then SBI's balance does not change.
- AC-F2.2-3: Given a ₹2,000 credit-card expense on a card linked to Bank of Baroda, then Bank of Baroda's balance is unchanged and the card's Outstanding Due is ₹2,000.
- AC-F2.2-4: The balance shown on the Accounts screen equals the balance shown on the dashboard.

**Dependencies:** F2.1, F2.5. **Unresolved:** UD-012, UD-018.

## F2.3 Edit Parent Account

| Aspect | Specification |
|---|---|
| **Description** | The user changes the details of an existing Parent Account. |
| **User actions** | Selects Edit, changes fields, saves. |
| **System behaviour** | Validates and saves. Changing display details (bank name, owner name, nickname) does not affect balances. Changing the **opening balance** is subject to **UD-001**; if permitted, the Recorded Balance is recomputed consistently. |
| **Business rules** | FR-012, FR-013, FIN-012. |

**Acceptance criteria**
- AC-F2.3-1: Given an account's nickname is edited, then balances and historical transactions are unchanged.
- AC-F2.3-2: Given a user attempts to edit another user's account, then the request is refused (AC-F1.4-1).
- AC-F2.3-3: Editing the opening balance of an account that already has transactions behaves as decided in **[pending UD-001]**.

**Dependencies:** F2.1. **Unresolved:** UD-001, UD-003.

## F2.4 Deactivate Parent Account

| Aspect | Specification |
|---|---|
| **Description** | The user marks a Parent Account as no longer in use. |
| **Purpose** | Retire an account without destroying its history. |
| **System behaviour** | Marks the account inactive and preserves all its historical records (FR-014). Inactive accounts are treated according to UD-018. |
| **Confirmed:** history is preserved. **Proposed:** an inactive account accepts no new transactions. |

**Acceptance criteria**
- AC-F2.4-1: Given an account is deactivated, then its past transactions remain visible in history.
- AC-F2.4-2: Given an account is deactivated, then it is clearly marked inactive.
- AC-F2.4-3: Behaviour for new transactions, linked methods, non-zero balances and unpaid credit dues follows **[pending UD-018]**.

**Dependencies:** F2.1. **Unresolved:** UD-018.

## F2.5 Create Linked Payment Method

| Aspect | Specification |
|---|---|
| **Description** | Under a Parent Account, the user adds a UPI, Debit Card or Credit Card record. This is a virtual record only; no real UPI ID, card or payment system is involved. |
| **Purpose** | Let the user say how each transaction was made, while keeping the money in one place (the parent). |
| **User actions** | Opens a Parent Account, selects "Add payment method", chooses a type, enters a label, saves. |
| **System behaviour** | Creates the method and attaches it to exactly one Parent Account (FR-017). UPI and Debit Card do not get a balance (FR-020). A Credit Card gets an Outstanding Due (FR-024). |

**Input fields**

| Field | Required | Notes |
|---|---|---|
| Parent Account | Yes | Selected, or implied when added from within the parent. |
| Payment method type | Yes | UPI, Debit Card or Credit Card. |
| Label | Yes | A non-sensitive descriptive name (FR-022). Optional last-four-digit storage is undecided in the database design. |
| Opening outstanding due | Credit Card only | Whether supported **[UD-008]**. |

| Aspect | Specification |
|---|---|
| **Validation rules** | Parent Account must belong to the user; type must be one of the supported types. |
| **Business rules** | FR-016, FR-017, FR-020–FR-022, FIN-003, FIN-016. No CVV, PIN, full card number or credentials (SEC-005). |

**Acceptance criteria**
- AC-F2.5-1: Given Bank of Baroda, when UPI, Debit Card and Credit Card are added, then all three appear under Bank of Baroda only.
- AC-F2.5-2: Given a UPI method is created, then no separate balance exists for it; Bank of Baroda's balance does not change.
- AC-F2.5-3: Given SBI has a UPI method, then it is a distinct method from Bank of Baroda's UPI and neither interferes with the other.
- AC-F2.5-4: Given a payment-method form, then no field asks for a CVV, PIN or full card number.
- AC-F2.5-5: Several methods of the same type under one parent are handled as decided in **[pending UD-006]**.

**Dependencies:** F2.1. **Unresolved:** UD-004, UD-005, UD-006, UD-008.

## F2.6 View, Edit and Deactivate Linked Payment Methods

| Aspect | Specification |
|---|---|
| **Description** | The user reviews the methods under each Parent Account and can rename or deactivate them. |
| **System behaviour** | Editing a label changes only the label. Deactivating a method preserves its history; transactions that already used it stay intact (FR-019). |
| **Business rules** | FR-018, FR-019, FR-021. |

**Acceptance criteria**
- AC-F2.6-1: Given a method's label is edited, then past transactions show the updated label and their amounts and effects are unchanged.
- AC-F2.6-2: Given a method is deactivated, then past transactions that used it are unchanged.
- AC-F2.6-3: Moving a method to another parent follows **[pending UD-019]**; deactivation effects follow **[pending UD-018]**.

**Dependencies:** F2.5. **Unresolved:** UD-018, UD-019.

## F2.7 Payment Method and Account Selection in Transactions

| Aspect | Specification |
|---|---|
| **Description** | Wherever a transaction records a payment method, the user first selects a Parent Account and then a payment method belonging to it. |
| **Purpose** | Preserve the association between each parent and its methods, and show which method was used. |
| **System behaviour** | The method selector lists only the methods under the selected parent. If the account is changed, the method must be re-selected. The backend independently rejects a mismatched pair (FR-023). The method is stored with the transaction and shown in history and detail views (FR-064). |

**Acceptance criteria**
- AC-F2.7-1: Given the user selects SBI, then Bank of Baroda's methods are not offered.
- AC-F2.7-2: Given a request that pairs SBI with a method belonging to Bank of Baroda, then the backend rejects it.
- AC-F2.7-3: Given a saved transaction, then its detail view shows the payment method used.

**Dependencies:** F2.1, F2.5. Used by F3.1, F4.1 and their edit features.

## F2.8 Credit Card Outstanding Due

| Aspect | Specification |
|---|---|
| **Description** | For each Credit Card the system tracks and displays an Outstanding Due that grows with credit-card expenses and shrinks with bill payments. |
| **Purpose** | Show the user what they owe on each card without pretending the money has left the bank account. |
| **System behaviour** | Outstanding Due = opening due **[UD-008]** + credit-card expenses − bill payments (FIN-002). Shown separately from the parent's Recorded Balance (FIN-014). |

**Acceptance criteria**
- AC-F2.8-1: Given a ₹2,000 expense via Credit Card, then that card's Outstanding Due increases by ₹2,000 and the parent's Recorded Balance is unchanged.
- AC-F2.8-2: Given two Credit Cards under different parents, then each shows its own due.
- AC-F2.8-3: Given a credit-card expense is deleted, then the due decreases accordingly (FR-028) **[edge cases pending UD-009]**.

**Dependencies:** F2.5, F4.1. **Unresolved:** UD-007, UD-008, UD-010, UD-011, UD-012.

## F2.9 Credit-Card Bill Payment (Supporting)

| Aspect | Specification |
|---|---|
| **Description** | The user records that they paid some or all of a Credit Card's Outstanding Due from one of their own accounts. This is a record only; no payment is made. |
| **Purpose** | Prevent dues from growing indefinitely and keep the paying account's balance correct. |
| **User actions** | Selects a Credit Card, enters the amount, date/time and paying account, and saves. |
| **System behaviour** | Decreases the card's Outstanding Due and decreases the paying account's Recorded Balance by the same amount, as one atomic operation (FIN-005). The payment is not income and does not add a second expense (FR-027, FIN-006). It appears in history as a Credit-Card Bill Payment. |

**Input fields**

| Field | Required | Notes |
|---|---|---|
| Credit Card | Yes | Must belong to the user. |
| Amount | Yes | A valid positive monetary value. |
| Date and time | Yes | Backdating and future dates **[UD-022]**. |
| Paying account | Yes | Which accounts are allowed **[UD-009]**. |
| Description | Optional | |

**Acceptance criteria**
- AC-F2.9-1: Given a Credit Card due of ₹2,000, when a ₹2,000 bill payment is recorded from Bank of Baroda, then the due is ₹0 and Bank of Baroda's balance falls by ₹2,000.
- AC-F2.9-2: Given the bill payment above, then neither income nor expense totals increase because of it.
- AC-F2.9-3: Given the operation fails part-way, then neither the due nor the balance changes.
- AC-F2.9-4: Partial payment, over-payment and non-parent payer behave as decided in **[pending UD-009]**.

**Dependencies:** F2.5, F2.8. **Unresolved:** UD-003, UD-007, UD-009, UD-022.

> **Scope note (CF-005).** Basic credit-card dues (F2.8) and bill payments (F2.9) follow the approved Parent Account clarification. They extend the earlier six-module scope and need explicit confirmation. Enhanced credit-card tracking is Semester 4 (OOS-010).

---

# MODULE 3 — Income Management

Module purpose: record money received. Traceability: Annexure I ¶2; Overview §8.3; FR-029–FR-033.

## F3.1 Add Income

| Aspect | Specification |
|---|---|
| **Description** | The user records money received and classified as income. |
| **Purpose** | Build an accurate income history and keep account balances current. |
| **User actions** | Opens "Add income", fills the form, saves. |
| **System behaviour** | Validates, stores the transaction, increases the Recorded Balance of the selected Parent Account, and includes the amount in income totals. |

**Input fields**

| Field | Required | Notes |
|---|---|---|
| Amount | Yes | A valid positive monetary value. |
| Date | Yes | Backdating/future dates **[UD-022]**. |
| Time | Yes | Captured with the date. |
| Category | Yes | From the predefined set **[UD-020]**. |
| Parent Account | Yes | The account that receives the money. |
| Payment method | Yes | Cash, UPI or Debit Card belonging to the parent. A Credit Card is not available for income **[UD-011]**. |
| Description / source | Optional | The source or payer. |

| Aspect | Specification |
|---|---|
| **Expected output** | The saved income and the updated Recorded Balance. |
| **Business rules** | FR-029–FR-031, FR-039, FR-023, FIN-001, FIN-013. Borrowed money is never entered as income (FR-048). |

**Acceptance criteria**
- AC-F3.1-1: Given Bank of Baroda ₹50,000, when ₹10,000 income is recorded via UPI, then the balance is ₹60,000 and the income total increases by ₹10,000.
- AC-F3.1-2: Given a missing amount, account or category, then the form is rejected with field errors and nothing is stored.
- AC-F3.1-3: Given a payment method that does not belong to the selected parent, then the transaction is rejected.
- AC-F3.1-4: Given the income was received via UPI, then SBI's balance is unaffected.

**Dependencies:** F2.1, F2.5, F2.7. **Unresolved:** UD-011, UD-020, UD-022.

## F3.2 Edit Income

| Aspect | Specification |
|---|---|
| **Description** | The user corrects an existing income transaction. |
| **System behaviour** | The original effect is reversed and the corrected effect applied (FIN-010), so balances and totals stay consistent. This includes a change of amount, account, method, category or date. |

**Acceptance criteria**
- AC-F3.2-1: Given a ₹10,000 income is edited to ₹8,000, then the account balance and income total each decrease by ₹2,000.
- AC-F3.2-2: Given an income's account is changed from Bank of Baroda to SBI, then Bank of Baroda decreases and SBI increases by the amount, and the payment method must be re-selected under SBI.
- AC-F3.2-3: Given another user's transaction, then the edit is refused.

**Dependencies:** F3.1.

## F3.3 Delete Income

| Aspect | Specification |
|---|---|
| **Description** | The user removes an income transaction. |
| **System behaviour** | The income's effect on balances and totals is removed (FIN-010). Whether the record is permanently removed or hidden is **UD-002**. |

**Acceptance criteria**
- AC-F3.3-1: Given a ₹10,000 income is deleted, then the account balance decreases by ₹10,000 and the income total decreases by ₹10,000.
- AC-F3.3-2: Given a confirmation step exists, then deletion happens only after it.
- AC-F3.3-3: Storage and history treatment of the deleted record follows **[pending UD-002]**.

**Dependencies:** F3.1. **Unresolved:** UD-002, UD-003.

---

# MODULE 4 — Expense Management

Module purpose: record money spent. Traceability: Annexure I ¶2; Overview §8.4; FR-034–FR-038.

## F4.1 Add Expense

| Aspect | Specification |
|---|---|
| **Description** | The user records money spent. |
| **Purpose** | Build an accurate spending history and keep balances and dues correct. |
| **User actions** | Opens "Add expense", fills the form, saves. |
| **System behaviour** | Validates and stores the transaction. For **Cash, UPI or Debit Card** it decreases the Parent Account's Recorded Balance. For a **Credit Card** it increases that card's Outstanding Due and leaves the parent's balance unchanged (FR-036, FR-024). It contributes to expense totals **[UD-007]**. No payment is actually made. |

**Input fields**

| Field | Required | Notes |
|---|---|---|
| Amount | Yes | A valid positive monetary value. |
| Date and time | Yes | **[UD-022]** |
| Category | Yes | **[UD-020]** |
| Parent Account | Yes | |
| Payment method | Yes | Cash, UPI, Debit Card or Credit Card, belonging to the selected parent. |
| Description / payee | Optional | For example "ABC Store". |

| Aspect | Specification |
|---|---|
| **Expected output** | The saved expense; the updated parent balance, or the updated credit due. |
| **Validation rules** | Required fields present; amount valid; method belongs to parent. Whether an expense may exceed the available balance is **[UD-003]**. |
| **Business rules** | FR-034–FR-036, FR-023, FR-064, FIN-001–FIN-004, FIN-013. |

**Acceptance criteria**
- AC-F4.1-1: Given Bank of Baroda ₹50,000, when ₹378 is spent at ABC Store via UPI, then the balance is ₹49,622 and the expense total increases by ₹378.
- AC-F4.1-2: Given a Debit Card expense of ₹500 on Bank of Baroda, then the balance falls by ₹500.
- AC-F4.1-3: Given a ₹2,000 expense via Credit Card, then the card's due increases by ₹2,000 and Bank of Baroda's balance is unchanged.
- AC-F4.1-4: Given an expense recorded against Bank of Baroda, then SBI's balance and methods are unaffected.
- AC-F4.1-5: Given a saved expense, then the payment method used is visible in history and detail.

**Dependencies:** F2.1, F2.5, F2.7, F2.8. **Unresolved:** UD-003, UD-007, UD-020, UD-022.

## F4.2 Edit Expense

| Aspect | Specification |
|---|---|
| **Description** | The user corrects an existing expense. |
| **System behaviour** | The original effect is reversed and the corrected effect applied (FIN-010), including when the payment method or account changes. |

**Acceptance criteria**
- AC-F4.2-1: Given a ₹378 UPI expense is edited to ₹400, then the parent balance falls by a further ₹22 and the expense total rises by ₹22.
- AC-F4.2-2: Given a UPI expense is changed to Credit Card, then the parent balance is restored by the amount and the card's due increases by the amount.
- AC-F4.2-3: Given a Credit Card expense is changed to UPI, then the card's due decreases by the amount and the parent balance falls by the amount.
- AC-F4.2-4: Editing an expense whose credit due has already been paid follows **[pending UD-009]**.

**Dependencies:** F4.1. **Unresolved:** UD-009.

## F4.3 Delete Expense

| Aspect | Specification |
|---|---|
| **Description** | The user removes an expense. |
| **System behaviour** | The effect is removed: a UPI/Debit/Cash expense restores the parent balance; a credit-card expense decreases the card's due. |

**Acceptance criteria**
- AC-F4.3-1: Given a ₹378 UPI expense is deleted, then the balance increases by ₹378 and the expense total decreases by ₹378.
- AC-F4.3-2: Given a ₹2,000 credit-card expense is deleted, then the card's due decreases by ₹2,000 and the parent balance is unchanged.
- AC-F4.3-3: Storage treatment follows **[pending UD-002]**; deleting a settled credit purchase follows **[pending UD-009]**.

**Dependencies:** F4.1. **Unresolved:** UD-002, UD-009.

---

# Shared Capability — Categories

| Aspect | Specification |
|---|---|
| **Description** | Every income and expense transaction carries a category selected from a predefined list (FR-039). |
| **Purpose** | Organise records for summaries. |
| **Confirmed** | Categories are mandatory on income and expenses; Semester 3 uses predefined categories; custom category management is Semester 4. |
| **Unresolved** | The actual category lists and any "uncategorised" option **[UD-020]**. |

**Acceptance criteria**
- AC-CAT-1: Given the transaction form, then only predefined categories can be selected.
- AC-CAT-2: Given a transaction with no category, then it is rejected for income and expense **[pending UD-020 on any uncategorised option]**.

---

# Supporting Functionality — Account Transfers

Transfers are supporting functionality, not a main module. Traceability: Annexure I ¶1; Overview §8.5; FR-040–FR-046.

## SF-1 Record an Internal Transfer

| Aspect | Specification |
|---|---|
| **Description** | The user records moving money between two of their own Parent Accounts, for example withdrawing cash from a bank account. This is a record only. |
| **Purpose** | Keep balances correct without distorting income and expense figures. |
| **User actions** | Opens "Transfer", selects the source and destination accounts, enters an amount and date/time, saves. |
| **System behaviour** | Decreases the source Recorded Balance and increases the destination Recorded Balance by the same amount, as one atomic operation. The transfer is not income or an expense. It appears in history as a Transfer. |

**Input fields**

| Field | Required | Notes |
|---|---|---|
| Source Parent Account | Yes | Must belong to the user. |
| Destination Parent Account | Yes | Must belong to the user; must differ from the source. |
| Amount | Yes | A valid positive monetary value. |
| Date and time | Yes | **[UD-022]** |
| Description | Optional | |

| Aspect | Specification |
|---|---|
| **Validation rules** | Source and destination must differ; both must belong to the user; the amount must be valid. Insufficient funds and inactive accounts follow **[UD-003, UD-017]**. |
| **Business rules** | FR-040–FR-045, FIN-007, FIN-013. Transfers occur between Parent Accounts, not between payment methods. |

**Acceptance criteria**
- AC-SF1-1: Given Bank of Baroda ₹50,000 and Cash ₹1,000, when ₹5,000 is transferred from Bank of Baroda to Cash, then Bank of Baroda is ₹45,000 and Cash is ₹6,000.
- AC-SF1-2: Given the transfer above, then income and expense totals are unchanged.
- AC-SF1-3: Given the same account as source and destination, then the transfer is rejected.
- AC-SF1-4: Given a failure after the first balance update, then neither balance changes.
- AC-SF1-5: Given the transfer, then history shows it as a Transfer.

**Dependencies:** F2.1. **Unresolved:** UD-003, UD-017, UD-022.

## SF-2 Correct a Transfer

| Aspect | Specification |
|---|---|
| **Description** | Behaviour when a transfer is entered wrongly. |
| **Confirmed** | Whatever is allowed must keep balances consistent (FR-046, FIN-010). |
| **Unresolved** | Whether transfers can be edited, deleted, or both **[UD-017]**. |

---

# MODULE 5 — Borrowed Money Management

Module purpose: track money the user has borrowed and repaid. Borrowed money is a liability, not income. Traceability: Annexure I ¶1–¶2; Overview §8.6; FR-047–FR-055.

## F5.1 Record Borrowing

| Aspect | Specification |
|---|---|
| **Description** | The user records money borrowed from another person. |
| **Purpose** | Remember what is owed and to whom. |
| **User actions** | Opens "Add borrowing", fills the form, saves. |
| **System behaviour** | Stores the borrowing, shows it with outstanding amount equal to the borrowed amount, and treats it as a liability and not as income (FR-048). The balance effect is **UD-013**. |

**Input fields**

| Field | Required | Notes |
|---|---|---|
| Lender (person's name) | Yes | |
| Amount | Yes | A valid positive monetary value. |
| Date | Yes | **[UD-022]** |
| Notes | Optional | |
| Receiving account / payment method | **Unresolved** | **[UD-013]** |

**Acceptance criteria**
- AC-F5.1-1: Given a ₹10,000 borrowing from "Ravi", then the outstanding amount is ₹10,000.
- AC-F5.1-2: Given the borrowing, then income totals do not increase.
- AC-F5.1-3: Given a missing lender, amount or date, then the entry is rejected.
- AC-F5.1-4: The effect on account balances follows **[pending UD-013]**.

**Dependencies:** F1.4; F2.1 if UD-013 requires an account. **Unresolved:** UD-013, UD-022.

## F5.2 Record Repayment

| Aspect | Specification |
|---|---|
| **Description** | The user records paying back part or all of a borrowing. |
| **User actions** | Selects a borrowing, enters amount and date, saves. |
| **System behaviour** | Records the repayment against that borrowing, reducing its outstanding amount. Partial repayments are supported (FR-050). The repayment must belong to the chosen borrowing (FR-053). Source account effects follow **UD-014**. |

**Input fields:** Borrowing (required), amount (required), date (required), notes (optional), paying account / payment method **[UD-014]**.

**Acceptance criteria**
- AC-F5.2-1: Given a ₹10,000 borrowing, when ₹4,000 is repaid, then the outstanding amount is ₹6,000.
- AC-F5.2-2: Given a further ₹6,000 repayment, then the outstanding amount is ₹0.
- AC-F5.2-3: Given a repayment that references another user's borrowing, then it is rejected.
- AC-F5.2-4: Over-payment behaviour follows **[pending UD-015]**; source-account effects follow **[pending UD-014]**.

**Dependencies:** F5.1. **Unresolved:** UD-014, UD-015.

## F5.3 View Totals and Outstanding Amount

| Aspect | Specification |
|---|---|
| **Description** | Shows total borrowed, total repaid and outstanding amount, for each borrowing and for all borrowings. |
| **System behaviour** | Outstanding = total borrowed − total repaid (FIN-009). |

**Acceptance criteria**
- AC-F5.3-1: Given borrowings of ₹10,000 and ₹5,000 and repayments of ₹4,000, then the totals show ₹15,000 borrowed, ₹4,000 repaid and ₹11,000 outstanding.
- AC-F5.3-2: The values equal those shown on any other screen that displays them (FIN-012).

**Dependencies:** F5.1, F5.2.

## F5.4 Repayment History

| Aspect | Specification |
|---|---|
| **Description** | For each borrowing, a dated list of repayments. |

**Acceptance criteria**
- AC-F5.4-1: Given a borrowing with three repayments, then all three are listed with amount and date.
- AC-F5.4-2: Repayments of one borrowing are not shown under another.

**Dependencies:** F5.2.

## F5.5 Edit or Delete Borrowing and Repayment

| Aspect | Specification |
|---|---|
| **Confirmed** | Outstanding amounts must stay consistent after any edit or delete (FR-055, FIN-010). |
| **Unresolved** | Which edits and deletions are allowed, including borrowings that already have repayments **[UD-016]**. |

---

# MODULE 6 — Dashboard and Transaction History

Module purpose: show the user their financial position and activity. History is basic in Semester 3. Traceability: Annexure I ¶2–¶3; Overview §8.7; FR-056–FR-064.

## F6.1 Dashboard — Income and Expense Totals

| Aspect | Specification |
|---|---|
| **Description** | Total recorded income and total recorded expenses for a default or selected period. |
| **System behaviour** | Totals include only income and expense transactions (FIN-013). Transfers, borrowings, repayments and bill payments are excluded, subject to UD-007 and UD-015. |
| **Unresolved** | Default period and meaning of "month" **[UD-026]**. |

**Acceptance criteria**
- AC-F6.1-1: Given ₹10,000 income, ₹378 expense and a ₹5,000 transfer, then the totals show ₹10,000 income and ₹378 expenses.
- AC-F6.1-2: Given a ₹10,000 borrowing, then income does not increase.

**Dependencies:** F3.1, F4.1.

## F6.2 Dashboard — Account-Wise Balances

| Aspect | Specification |
|---|---|
| **Description** | Each Parent Account's Recorded Balance, and each Credit Card's Outstanding Due shown separately. |
| **System behaviour** | Uses the same calculations as the Accounts screen (FIN-012). Combined "total" presentation follows **UD-012**. |

**Acceptance criteria**
- AC-F6.2-1: Given Bank of Baroda ₹47,622 and SBI ₹20,000, then both are shown individually.
- AC-F6.2-2: Given a Credit Card due of ₹2,000, then it is shown separately and is not subtracted silently from any balance.

**Dependencies:** F2.2, F2.8. **Unresolved:** UD-012.

## F6.3 Dashboard — Recent Transactions

| Aspect | Specification |
|---|---|
| **Description** | The most recent transactions of every type, newest first. |
| **Acceptance criteria** | AC-F6.3-1: Given a newly saved transaction, then it appears at the top of the recent list. AC-F6.3-2: Each entry shows type, amount, date, account and payment method where applicable. |

**Dependencies:** F6.5. The number of items shown is a UI decision.

## F6.4 Dashboard — Monthly Summary

| Aspect | Specification |
|---|---|
| **Description** | Basic monthly income and expense summaries. |
| **Unresolved** | Calendar month versus another cycle **[UD-026]**; custom cycles are Semester 4. |

**Acceptance criteria**
- AC-F6.4-1: Given transactions in two different months, then each month's summary includes only its own transactions.
- AC-F6.4-2: The monthly figures equal the sum of the transactions in the history for that month (FIN-012).

**Dependencies:** F3.1, F4.1.

## F6.5 Transaction History

| Aspect | Specification |
|---|---|
| **Description** | A chronological list of all the user's transactions. |
| **Purpose** | Let the user review what happened and when. |
| **System behaviour** | Lists income, expense, transfer, borrowing, borrowing repayment and credit-card bill payment records in chronological order, each clearly labelled by type (FR-060, FR-061). Basic only: advanced search, extensive filters and exports are out of Semester 3 scope (FR-063, OOS-007). |
| **Expected output** | A list showing type, amount, date/time, account, payment method (where applicable), category (income/expense) and description. |

**Acceptance criteria**
- AC-F6.5-1: Given mixed transactions, then they appear in chronological order and each shows its type label.
- AC-F6.5-2: Given a UPI expense through Bank of Baroda, then the entry shows Bank of Baroda and UPI.
- AC-F6.5-3: A user sees only their own transactions.
- AC-F6.5-4: An empty history shows a clear empty state.

**Dependencies:** all transaction-producing features. **Unresolved:** UD-002 (display of deleted records), UD-022.

## F6.6 Transaction Details

| Aspect | Specification |
|---|---|
| **Description** | The user opens a single transaction to see all its details. |
| **System behaviour** | Shows every stored field, including Parent Account and payment method (FR-062, FR-064). For a credit-card expense it makes clear that the amount increased the card's due, not the parent's balance reduction. |

**Acceptance criteria**
- AC-F6.6-1: Given a transaction, then its detail view shows amount, date/time, type, category, account, payment method and description.
- AC-F6.6-2: Given another user's transaction, then access is refused.

**Dependencies:** F6.5.

---

# 3. Cross-Cutting Behaviour

| ID | Behaviour | Requirement |
|---|---|---|
| X-1 | **Validation on both frontend and backend.** Required fields, valid amounts, valid references. Exact limits are defined in the validation document. | FR-065 |
| X-2 | **Understandable errors.** Missing, deleted or inaccessible records are handled safely. | FR-066 |
| X-3 | **Feedback states.** Success and failure feedback; empty, loading and error states. | FR-067, NFR-004 |
| X-4 | **Balance correctness.** Every add, edit and delete leaves balances, dues and totals consistent. | FIN-010, FIN-012 |
| X-5 | **Atomic multi-record operations.** Transfers and bill payments are all-or-nothing. | NFR-006, FIN-005, FIN-007 |
| X-6 | **Distinct concepts in the UI.** The Parent Account, the payment method and the Outstanding Due are visibly different. | NFR-005 |
| X-7 | **Manual entry only.** No feature contacts or implies a connection to a bank, UPI or card system. | CON-001 |

---

# 4. Consolidated Unresolved Implementation Decisions

Full descriptions and proposed defaults are in SRS §13.

| ID | Topic | Features affected |
|---|---|---|
| UD-001 | Editing opening balance after transactions exist | F2.3 |
| UD-002 | Permanent versus soft deletion | F3.3, F4.3, F6.5 |
| UD-003 | Negative balances / insufficient funds | F2.1, F2.3, F2.9, F3.3, F4.1, SF-1 |
| UD-004 | Cash representation | F2.1, F2.5 |
| UD-005 | Bank Transfer payment method | F2.5 |
| UD-006 | Multiple methods of the same type per parent | F2.5 |
| UD-007 | Credit-card expense recognition timing | F2.8, F2.9, F4.1, F6.1 |
| UD-008 | Opening outstanding due on a Credit Card | F2.5, F2.8 |
| UD-009 | Bill-payment rules; settled-purchase edit/delete | F2.8, F2.9, F4.2, F4.3 |
| UD-010 | Credit limit tracking | F2.8 |
| UD-011 | Credit-card refunds, fees, interest; income via credit card | F2.8, F3.1 |
| UD-012 | Dashboard aggregate / net position | F2.2, F6.2 |
| UD-013 | Receiving account for a Borrowing | F5.1 |
| UD-014 | Funding account for a Repayment | F5.2 |
| UD-015 | Repayment linking, over-payment, expense treatment | F5.2, F6.1 |
| UD-016 | Edit/delete of Borrowings and Repayments | F5.5 |
| UD-017 | Transfer edit/delete and method recording | SF-1, SF-2 |
| UD-018 | Deactivation effects and reactivation | F2.2, F2.4, F2.6 |
| UD-019 | Moving a method to another parent | F2.6 |
| UD-020 | Predefined category list | F3.1, F4.1, Categories |
| UD-021 | Authentication details | F1.1, F1.2 |
| UD-022 | Date/time conventions, backdating | most transaction features |
| UD-024 | Account owner name | F2.1 |
| UD-026 | Meaning of "month" and default period | F6.1, F6.4 |

---

# 5. Features Not Included in Semester 3

These are explicitly excluded (SRS §11) and are described only as proposals in [Semester-4-Roadmap.md](./Semester-4-Roadmap.md): purchase affordability planner; loan/EMI planner; budgets and alerts; recurring transactions and bills; advanced search and filters; daily statements and detailed timelines; CSV export and backup/restore; bank statement CSV import; custom financial cycles; advanced charts and analytics; money-lending tracking; forecasting; enhanced liability and credit-card tracking; custom categories. Any real banking, UPI or payment integration is excluded from the project's assumptions.

---

# 6. Traceability Summary

| Feature | Requirements |
|---|---|
| F1.1–F1.4 | FR-001–FR-007, SEC-001–SEC-004 |
| F2.1–F2.4 | FR-008–FR-015 |
| F2.5–F2.7 | FR-016–FR-023, FR-064 |
| F2.8–F2.9 | FR-024–FR-028 |
| F3.1–F3.3 | FR-029–FR-033 |
| F4.1–F4.3 | FR-034–FR-038 |
| Categories | FR-039 |
| SF-1, SF-2 | FR-040–FR-046 |
| F5.1–F5.5 | FR-047–FR-055 |
| F6.1–F6.6 | FR-056–FR-064 |
| Cross-cutting | FR-065–FR-067, FIN-001–FIN-017, NFR-001–NFR-014 |

---

*End of document.*
