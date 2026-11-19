# Project Overview

<!-- TODO: Describe the project's purpose, goals, and scope here. -->

# Personal Finance Management and Planning System

## Project Overview and Scope Definition

**Project title:** Personal Finance Management and Planning System\
**Project type:** Web-based personal finance management application\
**Academic context:** MCA Minor Project --- Semester 3 (2026--27), with
potential enhancements in Semester 4\
**Proposed technology stack:** MERN --- MongoDB, Express.js, React.js
and Node.js\
**Document status:** Initial project overview and proposed scope
baseline\
**Version:** 1.0

------------------------------------------------------------------------

## 1. Project at a Glance

The Personal Finance Management and Planning System is a web application
intended to help an individual maintain an organized record of personal
financial activities in one place.

People may use several ways to hold, receive and spend money: cash, bank
accounts, UPI and cards. When transactions are recorded in different
places or remembered informally, it can become difficult to understand
how much money is available, where money was spent, how much income was
received, and whether any borrowed amount is still outstanding.

The proposed system will provide a centralized place to record income
and expenses, manage multiple financial accounts, transfer money between
a user's own accounts, track money borrowed and repayments, and review
financial activity through transaction history and basic financial
summaries.

The first implementation phase, corresponding to MCA Semester 3, will
focus on dependable record-keeping and clear visibility into the user's
financial position. It will not attempt to become a banking application,
payment gateway, investment platform or automated financial-advice
product.

The project will also establish a foundation for possible
financial-planning capabilities in Semester 4. Potential enhancements
include budgeting, recurring bills, an EMI/loan repayment planner and a
purchase-affordability planner. These are future possibilities, not
commitments in the Semester 3 release.

------------------------------------------------------------------------

## 2. Background and Problem Context

Personal financial activity is often spread across multiple accounts and
payment methods. A person might receive income in a bank account, pay
for everyday items through UPI, withdraw cash, use a debit or credit
card, and borrow money from another person when needed.

This creates several practical record-keeping challenges:

-   Financial information is distributed across different accounts and
    payment methods.
-   A person may not have a single, organized view of income and
    expenses.
-   It can be difficult to understand the current balance of each
    account.
-   Transfers between one's own accounts can be mistakenly treated as
    income or expenses when records are maintained manually.
-   Borrowed money and repayments may be remembered informally, making
    the outstanding amount difficult to verify.
-   Reviewing past transactions and preparing a monthly summary can
    require manual effort.
-   Without organized records, it is harder to understand spending
    patterns and make informed plans for future purchases.

The project addresses these problems by providing a structured personal
finance ledger and account overview. Its main purpose is to improve
financial awareness through organized records, consistent calculations
and accessible summaries.

## 3. Problem Statement

Individuals who manage money through multiple accounts and payment
methods may lack a centralized and consistent way to record income,
expenses, internal transfers, borrowed money and repayments. This can
make it difficult to determine account-wise balances, review financial
history and understand their overall financial position.

The proposed system will provide a centralized web-based solution for
maintaining personal financial records and presenting them in an
understandable format. It will focus on accurate transaction recording,
account balance tracking, liability tracking for borrowed money,
transaction history and basic financial summaries.

## 4. Project Aim

The primary aim is to develop a user-friendly web application that helps
individuals record, organize and review their personal financial
activities across multiple accounts and payment methods.

The system should make it easier for a user to answer questions such as:

-   How much income have I recorded?
-   How much have I spent?
-   What is the current recorded balance of each account?
-   Which transactions took place during a particular period?
-   How much money have I borrowed?
-   How much of the borrowed amount have I repaid?
-   What amount of borrowed money remains outstanding?
-   How have my income and expenses changed over a month?

The Semester 3 implementation will prioritize correctness and usability
over a large number of advanced features.

## 5. Project Objectives

1.  Provide a centralized application for maintaining personal financial
    records.
2.  Allow users to record income and expense transactions with relevant
    details.
3.  Support multiple financial accounts and payment methods.
4.  Maintain account-wise balances using recorded opening balances and
    transactions.
5.  Support transfers between a user's own accounts without
    misclassifying transfers as income or expenses.
6.  Allow users to record money borrowed from other people.
7.  Track repayments against recorded borrowed amounts and show the
    outstanding amount.
8.  Provide chronological transaction history for reviewing financial
    activity.
9.  Present basic dashboard information and monthly financial summaries.
10. Apply appropriate authentication, authorization, validation and data
    isolation.
11. Build the application with a modular structure that can be extended
    in a later project phase.
12. Establish a documented technical and functional foundation for
    consistent development by the student and AI coding agents.

## 6. Intended Users and Typical Usage

### 6.1 Primary user

The initial product is intended for an individual who wants to maintain
their own personal financial records. The user will create accounts,
record transactions, review balances and monitor borrowed amounts and
repayments.

### 6.2 Multi-user application consideration

The application is expected to support authenticated user accounts. Each
user's financial records must be associated with that user and must not
be visible or editable by another user. The precise registration policy,
account recovery process and administrative role requirements will be
finalized in the requirements and security documentation. The initial
product is not intended to provide shared household or joint-account
management.

### 6.3 Typical usage flow

1.  Register or sign in.
2.  Create one or more financial accounts and enter their opening
    balances.
3.  Record income when money is received.
4.  Record expenses when money is spent.
5.  Record a transfer when money is moved between the user's own
    accounts.
6.  Record borrowed money when the user receives money as a loan from
    another person.
7.  Record repayments against that borrowing.
8.  Review account balances, recent transactions, transaction history
    and monthly summaries.

## 7. Product Scope and Release Strategy

### 7.1 Semester 3 --- Core application (Version 1)

Semester 3 will deliver a functional personal finance management
application focused on these seven modules:

1.  User authentication.
2.  Account management.
3.  Income management.
4.  Expense management.
5.  Account transfers.
6.  Borrowed money and repayment tracking.
7.  Dashboard and transaction history.

These modules form the proposed frozen Semester 3 scope. Detailed
requirements, screen behaviour, database structures, API contracts,
calculations and test cases will be specified in separate documents.

### 7.2 Semester 4 --- Potential enhancements

Semester 4 may extend the core application with financial-planning and
advanced reporting features. These are candidates for future
consideration, not guaranteed deliverables:

-   Purchase-affordability planner.
-   Loan and EMI repayment planner.
-   Budget creation and monitoring.
-   Recurring income, expenses and bill reminders.
-   Advanced transaction search and filtering.
-   CSV export and improved report generation.
-   Money-lending tracking (amounts lent to other people and repayments
    received).
-   More detailed charts and category-wise analytics.
-   Bank statement import, if feasible and appropriate.
-   Additional financial summaries or forecasting.

The final Semester 4 scope will be selected after the Semester 3
application is stable and after time, academic requirements and
technical feasibility are reviewed.

### 7.3 Scope boundary

The project will not, by default, connect directly to bank accounts,
initiate UPI payments, process card payments, hold funds or execute
financial transactions. Users will manually enter and maintain records.

The application is a personal record-keeping and planning tool. It is
not a replacement for official bank statements or professional financial
advice.

## 8. Frozen Semester 3 Functional Scope

This section defines the current proposed Semester 3 baseline. Detailed
behaviour will be specified in the Feature Specification and SRS
documents.

### 8.1 User Authentication

**Included capabilities:** - User registration. - User login and
logout. - Protected application routes and authenticated API access. -
User-specific data access.

**Scope notes:** Passwords must not be stored as plain text. A user must
not be able to access another user's records. Password reset, email
verification, social login and multi-factor authentication are not
committed for the first version unless later required.

### 8.2 Account Management

**Included capabilities:** - Create and view multiple accounts. - Edit
account details. - Deactivate an account where appropriate. - Set an
opening balance. - View the recorded current balance for each account. -
Associate income, expense and transfer records with relevant accounts.

**Initial account/payment-method concepts:** Cash, bank account, UPI,
debit card and credit card.

**Important design point:** Account type and payment method may
represent different concepts. For example, UPI can be a payment method
linked to a bank account rather than a separate store of money. The
final data model must avoid counting the same money twice. The exact
treatment of credit cards, UPI handles and linked payment methods will
be finalized in Database Design and Business Logic documentation.

For privacy, the system should not require full bank account or card
numbers. A non-sensitive label or last four digits may be sufficient. No
CVV, PIN, password or banking credential should be stored.

### 8.3 Income Management

**Included capabilities:** - Add, edit and delete income transactions. -
Record amount, date/time, account and income category. - Add an optional
description or note. - Record a source or payer where useful.

Income transactions will contribute to the relevant account's recorded
balance and to income summaries.

### 8.4 Expense Management

**Included capabilities:** - Add, edit and delete expense
transactions. - Record amount, date/time, account and expense
category. - Add an optional description or note. - Record a payee or
merchant where useful.

Expense transactions will reduce the relevant account's recorded balance
and contribute to expense summaries.

### 8.5 Account Transfers

**Included capabilities:** - Create a transfer from one account to
another. - Record the transfer amount and date. - Maintain transfer
history. - Update the source and destination account balances correctly.

**Core accounting rule:** An internal transfer is not new income and is
not an expense. It decreases the source account balance and increases
the destination account balance by the same amount. It must not inflate
income or expense totals.

The system must prevent invalid transfers, such as transferring from an
account to itself. Rules for insufficient balances, transfer editing and
deletion will be defined in the Business Logic document.

### 8.6 Borrowed Money and Repayment Tracking

**Included capabilities:** - Record a borrowing entry. - Record the
lender/person from whom money was borrowed. - Record the borrowed amount
and date. - Add an optional description or note. - Record one or more
repayments against the borrowing. - View the total borrowed amount. -
View the amount repaid. - View the remaining outstanding amount. -
Review repayment history.

**Core calculation concept:**

`Outstanding amount = Total borrowed amount - Total repayments`

The detailed rules for partial repayments, overpayment prevention,
editing and deleting repayment records, and how borrowing affects
account balances will be defined in the Business Logic document.

Borrowed money must be distinguishable from earned income in financial
summaries. It represents an obligation to repay, not income earned by
the user.

Tracking money lent to other people and repayments received is not
included in the frozen core and may be considered as a Semester 4
enhancement.

### 8.7 Dashboard and Transaction History

**Included dashboard information:** - Total recorded income for a
selected/default period. - Total recorded expenses for a
selected/default period. - Account-wise recorded balances. - Recent
transactions. - Basic monthly income and expense summaries.

**Included transaction history capabilities:** - Display recorded
transactions in chronological order. - Show important transaction
details. - Distinguish income, expenses, transfers, borrowings and
repayments. - Open or inspect an individual transaction's details where
appropriate.

Basic period selection may be included where necessary for monthly
summaries. Advanced multi-field search, extensive filtering,
downloadable reports and advanced analytics are not part of the frozen
Semester 3 baseline.

## 9. Supporting Requirements Across Semester 3

These are cross-cutting requirements necessary for a dependable
application, not separate major product modules.

### 9.1 Data correctness

-   Amounts must be validated and stored using a representation suitable
    for financial values.
-   Invalid, zero or negative amounts must be handled according to each
    operation's rules.
-   Balance calculations must be consistent across the dashboard and
    account views.
-   Editing or deleting a transaction must correctly adjust affected
    balances.
-   A transfer must update both accounts as one logical operation.
-   A repayment must be associated with the correct borrowing record.
-   Summary calculations must not double-count transfers or misclassify
    borrowed money as earned income.

### 9.2 Validation and error handling

-   Validate required fields on both frontend and backend.
-   Return understandable errors for invalid requests.
-   Handle missing, deleted or inaccessible records safely.
-   Prevent unauthorized access to records.
-   Provide clear success and failure feedback.

### 9.3 Data isolation and security

-   Every financial record must belong to an authenticated user.
-   Backend authorization must enforce ownership; frontend route
    protection alone is insufficient.
-   Sensitive credentials must not be exposed in API responses or logs.
-   Passwords must be securely hashed.
-   Environment secrets must not be committed to source control.
-   Input must be validated and safely handled.

### 9.4 Usability and responsiveness

-   The interface should be understandable to a non-technical user.
-   Common tasks such as recording income or expenses should require a
    reasonable number of steps.
-   Forms should clearly communicate required fields and validation
    errors.
-   The application should work on common desktop and mobile screen
    sizes.
-   Empty, loading and error states should be considered.

### 9.5 Maintainability

-   Frontend, backend and database responsibilities should be separated
    clearly.
-   Features should be organized into understandable modules.
-   Shared UI components and common utilities should be reused where
    appropriate.
-   Business rules should not be scattered inconsistently across
    screens.
-   Changes to APIs, schemas and business rules should be reflected in
    documentation.

## 10. Proposed Technology Stack

The project is planned as a MERN-stack web application.

  -----------------------------------------------------------------------
  Layer                   Proposed technology     Intended use
  ----------------------- ----------------------- -----------------------
  Frontend                React.js                User interface and
                                                  client-side application

  Styling                 To be finalized; likely Responsive styling and
                          Tailwind CSS            UI consistency

  Backend                 Node.js                 Server-side runtime

  API framework           Express.js              HTTP API and middleware

  Database                MongoDB                 Users, accounts,
                                                  transactions and
                                                  related records

  API communication       REST-style HTTP APIs    Frontend/backend
                                                  communication

  Authentication          To be finalized during  Secure user
                          architecture/security   authentication
                          design                  

  Version control         Git                     Source control

  Testing                 To be selected during   Unit, integration and
                          testing strategy        end-to-end verification
  -----------------------------------------------------------------------

The MERN stack is the intended foundation. Specific library choices,
versions, folder structure, deployment approach and hosting provider are
not fixed by this overview and will be recorded in the relevant
technical documents.

No paid third-party API is required for the planned Semester 3 core
functionality. The application is designed around manually entered
records and calculations performed by its own backend.

## 11. High-Level System Concept

At a high level, the application will contain:

1.  **Frontend application:** Screens and forms through which users
    manage accounts and financial records.
2.  **Backend API:** Authentication, authorization, validation,
    transaction operations and business rules.
3.  **Database:** Persistent storage for user profiles, accounts,
    transactions, borrowings and repayments.
4.  **Calculation/reporting logic:** Consistent calculations for account
    balances, outstanding borrowings and dashboard summaries.

A typical request will flow from the React frontend to an Express API.
The backend will authenticate the user, validate the request, apply
business rules and read or update MongoDB. The response will then be
displayed by the frontend.

This is a conceptual overview, not the final architecture. Exact module
boundaries, collection design, API routes and data flows will be
documented separately.

## 12. Important Financial Concepts and Rules

The project must use clear definitions so that different modules
calculate figures consistently.

### 12.1 Account balance

An account's recorded balance is based on its opening balance and the
transactions that affect it.

`Recorded balance = Opening balance + Credits - Debits`

The exact treatment of account types, credit cards, transfers, borrowing
and repayments must be defined in the Business Logic document before
implementation.

### 12.2 Income

Income represents money received and classified as income. It
contributes to income summaries and, when assigned to an account,
increases that account's recorded balance.

### 12.3 Expense

An expense represents money spent and classified as an expense. It
contributes to expense summaries and, when assigned to an account,
decreases that account's recorded balance.

### 12.4 Internal transfer

An internal transfer moves money between two accounts owned by the same
user. It changes the balances of the two accounts but does not change
the user's total income or expenses.

### 12.5 Borrowing

Borrowing represents money received with an obligation to repay. It must
be tracked separately from earned income. The account-balance effect and
liability effect must be represented consistently.

### 12.6 Repayment

A repayment reduces the outstanding amount of a borrowing. The system
must prevent a repayment from being applied to an unrelated borrowing
and must define how overpayments are handled.

### 12.7 Recorded balance versus actual bank balance

The system's balance is calculated from records entered by the user.
Unless a future integration is explicitly implemented, it is not
automatically synchronized with a bank or payment provider. Users are
responsible for entering complete and accurate records.

## 13. Out of Scope for Semester 3

To keep the first phase achievable, the following are explicitly outside
the frozen Semester 3 scope:

-   Direct bank-account connectivity or automatic bank transaction
    fetching.
-   UPI payment initiation or payment gateway functionality.
-   Storing bank login credentials, card PINs or CVVs.
-   Investment, stock, mutual fund or cryptocurrency portfolio
    management.
-   Tax filing or tax calculation.
-   Automated financial advice or AI-generated recommendations.
-   Loan application or loan disbursement.
-   Advanced budgeting and budget alerts.
-   Recurring bill automation.
-   Purchase-affordability planning.
-   Advanced EMI and loan planning.
-   Bank statement import.
-   Advanced analytics and forecasting.
-   Shared household accounts or multi-user collaborative wallets.

Some items may be reconsidered for Semester 4, but their inclusion is
not guaranteed.

## 14. Potential Semester 4 Roadmap

Semester 4 can build on the transaction and account data collected by
the Semester 3 system. The most relevant future direction is to move
from basic financial record-keeping toward personal financial planning.

### 14.1 Purchase-Affordability Planner

A user may enter details of a planned purchase and review an estimated
impact on monthly finances.

Potential inputs: - Monthly income. - Existing monthly expenses. -
Existing loan or repayment commitments. - Purchase price. - Down
payment. - Proposed loan amount. - Interest rate and loan tenure. -
Estimated monthly fuel, maintenance or other ownership costs, where
relevant.

Potential outputs: - Estimated EMI. - Estimated monthly cost of
ownership. - Estimated remaining monthly amount after existing
commitments and the planned purchase. - A simple affordability
indication based on clearly documented assumptions.

The planner must explain that results are estimates based on
user-provided information, not financial advice or a guarantee of loan
approval.

### 14.2 Loan and EMI Planner

Potential capabilities: - Enter principal, interest rate and tenure. -
Estimate monthly EMI. - Show total interest and total repayment. -
Compare selected loan scenarios. - Track a planned or manually entered
repayment commitment.

### 14.3 Budget Management

Potential capabilities: - Set a monthly budget. - Set category-wise
spending limits. - Compare actual recorded expenses with budgets. -
Display budget utilization. - Provide alerts or warnings when a budget
threshold is approached or exceeded.

### 14.4 Recurring Transactions and Bills

Potential capabilities: - Define recurring income or expense entries. -
Record frequency and next due date. - Display upcoming bills. - Provide
reminders, subject to the notification approach selected later.

### 14.5 Advanced Search, Export and Reporting

Potential capabilities: - Advanced transaction filters. - Search by
description, category, account or payee. - CSV export. - More detailed
monthly and yearly reports. - Category-wise and account-wise analysis. -
Improved charts and comparisons.

### 14.6 Lending Tracker

Potential capabilities: - Record money lent to another person. - Record
repayments received. - Display outstanding receivables. - Maintain
lending and repayment history.

### 14.7 Future feature selection

Semester 4 features will be prioritized based on: - Completion and
stability of Semester 3. - Academic requirements and evaluation
criteria. - Available development time. - User value. - Technical
complexity. - Whether a feature can reuse the existing account and
transaction model without compromising correctness.

## 15. Expected Project Deliverables

Expected Semester 3 deliverables are:

1.  A working MERN-stack web application implementing the frozen core
    scope.
2.  A documented frontend and backend codebase.
3.  Database schemas and API documentation.
4.  Functional and technical documentation.
5.  Test cases and evidence of important workflows.
6.  Screenshots or a demonstration of the working application.
7.  Academic project report and presentation material as required by the
    institution.

The exact academic submission format, report structure and evaluation
artefacts must follow the institution's official instructions.

## 16. Success Criteria

The Semester 3 project will be considered successful when:

-   A user can register, sign in and access only their own records.
-   A user can create and manage multiple accounts.
-   A user can record, edit and delete income and expense transactions.
-   Account balances update correctly after supported transactions.
-   A user can transfer money between their own accounts without
    increasing income or expenses.
-   A user can record borrowing and repayments and view the remaining
    outstanding amount.
-   A user can review chronological transaction history.
-   The dashboard displays consistent basic income, expense and account
    summaries.
-   Important invalid operations and unauthorized requests are handled
    safely.
-   The application is usable on common desktop and mobile screen sizes.
-   The implementation and important business rules are documented and
    testable.

These criteria will later be expanded into measurable acceptance
criteria and test cases.

## 17. Risks, Constraints and Assumptions

### 17.1 Constraints

-   This is an academic MCA project with a limited development period.
-   The first phase should remain achievable by an individual student.
-   The chosen stack is MERN.
-   Core functionality should not depend on paid APIs.
-   Financial records are entered manually in the initial release.
-   The implementation must be explainable and demonstrable during
    academic evaluation.

### 17.2 Assumptions

-   Users will enter their own transactions.
-   The initial application is designed primarily for individual
    personal finance management.
-   A user may have multiple accounts.
-   Each financial record belongs to one authenticated user.
-   The backend is responsible for enforcing financial rules and access
    control.
-   Semester 4 enhancements will reuse the Semester 3 foundation where
    appropriate.

### 17.3 Risks to manage

-   Incorrect balance calculations can undermine trust in the
    application.
-   Treating transfers as income or expenses can produce misleading
    summaries.
-   Confusing payment methods with accounts can cause duplicate balance
    tracking.
-   Editing or deleting old transactions can affect several derived
    totals.
-   Borrowing and repayment records need clear relationships and
    validation.
-   An overly broad scope can make the project difficult to complete and
    test.
-   AI-generated code can introduce inconsistent business rules if
    documentation and review practices are weak.

The project will mitigate these risks through explicit business logic, a
consistent data model, module-wise implementation, testing and
controlled scope.

## 18. Documentation and AI-Assisted Development Approach

This project will use documentation as its primary source of truth
during development. The objective is to ensure that the student and any
AI coding agent can understand the project without relying on a long
conversation history.

The expected documentation set is:

1.  **Project Overview:** Purpose, objectives, scope, users and roadmap.
2.  **Software Requirements Specification (SRS):** Functional and
    non-functional requirements.
3.  **Feature Specifications:** Detailed behaviour and workflows for
    each module.
4.  **UI/UX Documentation:** Screens, navigation, layouts and
    interaction guidelines.
5.  **Database Design:** Collections, fields, relationships, indexes and
    constraints.
6.  **API Documentation:** Endpoints, methods, payloads, responses and
    errors.
7.  **System Architecture:** Frontend/backend responsibilities and
    system flows.
8.  **Business Logic:** Financial calculations and rules.
9.  **Validation and Error Handling:** Field rules, edge cases and error
    behaviour.
10. **Testing Strategy and Test Cases:** Verification plan and expected
    results.
11. **Development Guidelines:** Folder structure, naming, coding
    conventions and Git workflow.
12. **AI Agent Instructions:** Repository rules, required reading and
    safe change practices.

Supporting project files should include:

-   `README.md` --- project introduction, setup and links to
    documentation.
-   `AGENTS.md` --- instructions for AI coding agents.
-   `IMPLEMENTATION_STATUS.md` --- completed, in-progress, pending and
    blocked work.
-   `CHANGELOG.md` --- meaningful changes and decisions.
-   A decision log or architecture decision records, if needed, for
    important technical choices.

### AI agent working rules

AI coding agents should be instructed to:

-   Read `AGENTS.md` and relevant project documentation before making
    changes.
-   Treat the approved Semester 3 scope as the implementation boundary.
-   Avoid inventing requirements or adding unapproved features.
-   Follow the documented database schema, API contracts and business
    rules.
-   Avoid changing financial calculations without explicit review.
-   Inspect existing code before creating duplicate components or
    utilities.
-   Keep frontend and backend validation consistent.
-   Update implementation status and relevant documentation after
    completing work.
-   Report assumptions, unresolved questions, changed files and tests
    performed.
-   Never claim a feature is complete unless it has been implemented and
    verified.

Documentation should evolve with the application. If implementation
reveals that a requirement needs to change, the decision should be
recorded and affected documents updated rather than allowing code and
documentation to drift apart.

## 19. Decisions Still to Be Finalized

This overview establishes the direction and scope, but it intentionally
does not pretend that every technical detail has already been decided.

The following decisions should be resolved in the SRS, feature,
database, architecture and business-logic documentation:

1.  **Account model:** Whether UPI and cards are represented as
    accounts, payment methods linked to accounts, or a combination.
2.  **Credit-card handling:** Whether credit cards are supported as
    spending accounts with outstanding dues, or only recorded as payment
    methods in the first version.
3.  **Borrowing flow:** Whether recording borrowed money also requires
    selecting the account into which the money was received.
4.  **Repayment flow:** Whether each repayment must be linked to a
    specific borrowing record and how partial repayments are handled.
5.  **Opening balances:** Whether opening balances can be edited after
    transactions exist, and how such changes are audited or reconciled.
6.  **Transaction deletion:** Whether records are permanently deleted or
    soft-deleted, and how balance recalculation is handled.
7.  **Transfer rules:** Whether transfers are allowed when the source
    account has insufficient recorded funds.
8.  **Categories:** Whether Semester 3 uses predefined categories, with
    custom category creation deferred.
9.  **Date and currency:** The application will initially be designed
    around Indian Rupees (INR) and Indian users; date/time storage and
    display conventions must be finalized.
10. **Authentication details:** The exact authentication mechanism and
    whether email verification or password recovery is required.
11. **Deployment:** Hosting, domain, environment and backup approach.
12. **Testing tools:** The specific frontend, backend and API testing
    tools.

These are design decisions, not reasons to expand the Semester 3 feature
list. They should be resolved before the affected functionality is
implemented.

## 20. Final Scope Baseline

**Project:** Personal Finance Management and Planning System

**Semester 3 focus:** A web-based personal finance record-keeping
application that supports authentication, multiple accounts, income,
expenses, internal transfers, borrowed money and repayments, transaction
history and basic dashboard summaries.

**Semester 4 direction:** Potential financial-planning and
advanced-management features, especially purchase-affordability
planning, EMI/loan planning, budgeting, recurring bills, advanced
reports and lending tracking.

**Technology direction:** MERN stack, with no mandatory paid API
dependency for the Semester 3 core.

**Product boundary:** Manually maintained personal financial records and
estimates; not a banking, payment-processing or professional
financial-advice service.

This document is the starting overview for the project. The Semester 3
feature list above is the proposed scope baseline. Detailed requirements
and technical decisions will be defined in subsequent documentation
before implementation. Any change to the frozen scope should be
explicitly reviewed and recorded.
