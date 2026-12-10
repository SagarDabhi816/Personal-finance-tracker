# Wiki Change Log

This file records substantive changes made to the wiki by AI agents or maintainers. Future updates to wiki content should be logged here with a date and a brief description of what was changed and why.

## 2026-12-09

- Later M6 completion update (supersedes the earlier same-day 73/75
  checkpoint): implemented local-calendar Dashboard ranges and server-side
  History filters/sorting, and documented the Dashboard/History API. Summary
  requests without date bounds retain unbounded totals for backwards
  compatibility; the Dashboard sends explicit local-period bounds.
- Updated the tracker to 75/75 (100%) and recorded browser smoke verification.
  Final checks: backend `npm test` **47/47 passed**, frontend build and lint
  passed, and `git diff --check` passed. Dashboard/History browser checks used
  mocked API responses; no live-backend E2E suite or frontend test runner is
  configured. The production build retains its >500 KB chunk warning.
- Completed approved M4/M5 work: expense future-timestamp validation in the
  form, borrowing/repayment notes and aggregate totals, repayment chronology,
  receiving-account reassignment, and repayment restrictions after account
  closure. Financial writes that enforce cross-record rules now use
  transaction-backed per-user serialization.
- Recorded DEC-24–DEC-27; superseded CL-11's date-ordering statement and
  corrected the Bank Transfer omission in F4.1. Updated API/database
  documentation, the M4/M5 audit, testing strategy and module tracker.
- Final verification: backend `npm test` **47/47 passed**, frontend build and
  lint passed, backend syntax checks and `git diff --check` passed. The build
  retains a >500 KB bundle warning; frontend browser tests remain unavailable
  because no runner is configured. Tracker score: **73/75 (97.3%)** overall,
  with M4 and M5 requirements scored at 100%.
- Completed M2 card-payment, transfer and deposit flows on the unified
  `transactions` model. Transfers and Cash-to-Bank deposits use one record and
  recalculate both account balances; external Friend/Unknown deposits remain
  non-income inflows. Added ownership/activity checks, CRUD, and dashboard
  income/expense exclusion coverage.
- Enforced borrowing-aware account closure, non-negative immutable opening
  balances, and income-only future calendar-date validation using explicit
  request offsets. Added the matching income form date restrictions.
- Recorded DEC-18–DEC-23 and closed the related M2/M3 open decisions. Marked
  superseded bank-owner and multiple-method wording in the SRS and feature
  specification; aligned API and database documentation with the decisions.
- Updated the module tracker to M2 **21/21 (100%)**, M3 **5/5 (100%)**, and
  overall Semester 3 **71.5/75 (95.3%)**. These are implementation estimates;
  browser-level verification and the remaining M4–M6 work are not complete.
- Verification: full backend suite **46/46 passed**, focused M2 **17/17** and
  M3 **6/6** passed; frontend build, lint and `git diff --check` passed.
  The build retains a >500 KB chunk warning. Frontend component tests and
  browser/manual UI verification were not run.

## 2026-11-27

- Audited the current source against Semester 3 FR-001–FR-075 and replaced
  contradictory progress claims in the tracker with requirement-level module
  findings. The documented score is 52.5/75 (70%) using an explicit
  full/partial/missing scoring rule; Semester 4 is excluded.
- Recorded the verified gaps: missing card bill-payment, transfer and deposit
  flows; inconsistent purchase-derived card dues and deactivation checks;
  single-method-per-type behavior contrary to DEC-04/FR-016; UTC dashboard
  month boundaries; unresolved OPEN-06/OPEN-07 choices; and the FR-008 source
  document conflict.
- Updated the testing strategy with actual results: backend 39/39 passing,
  frontend build and lint passing, four frontend test files (11 cases) not
  runnable because no test script/runner is configured, and no browser/manual
  UI verification. Reset-email delivery remains unverified without SMTP.
- No application code, backend logic, database schema or API contract was
  changed during this audit.

## 2026-11-22

- Implemented M5 Borrowed Money and M6 Dashboard/Transaction History:
  borrowing and repayment transaction types;
  borrowing/repayment CRUD and integrity guards;
  derived outstanding liability and account balance calculations;
  dashboard summary, account overview, recent transactions and monthly totals;
  paginated/searchable/sortable transaction history with detail modal.
- Backend suite passes 39/39. Frontend build and lint pass.

- Reconciled the Semester 3 tracker against the actual checkout and marked
  M2 In Progress until credit-card bill payment scope is complete.
- Corrected payment-method creation: one instrument per type per bank account,
  automatic Netbanking, optional UPI/Credit Card labels, required card last4,
  and safe duplicate reconciliation.
- Converted Income and Expense histories to the shared TailAdmin DataTable
  and moved create/edit flows into existing modals.
- Backend suite passes 35/35; frontend build and lint pass.

- Implemented and verified Module 3 Income and Module 4 Expense:
  unified Transaction model and integer-paise CRUD routes;
  derived account balances and credit-card due calculations;
  ownership, inactive-record and relationship validation;
  Income and Expense TailAdmin pages with account-first payment selection;
  and fixed mobile sidebar state by separating desktop-expanded and
  mobile-open state.
- Backend suite passes 35/35. Frontend production build and lint pass.

- Converted the existing authentication and M2 account/payment forms to
  Formik + Yup using `FormikInput`, `FormikPasswordInput`, `FormikSelect`,
  and `InputWithLabel`. Forms now use touched/blur validation,
  `validateOnChange={false}`, reset/submitting behavior, and conditional
  account/payment schemas.
- Frontend production build passes. Backend suite passes 31/31. Frontend lint
  retains only the pre-existing Dashboard effect/dependency findings.

- Improved M2 account and payment-method usability:
  bank accounts no longer require or display an account-name field;
  owner name is optional;
  account and payment-method forms validate required fields, formats,
  lengths and monetary values;
  credit-card opening due is optional and defaults to zero;
  detail views show labeled fields and StatusBadge components;
  and balance/due errors use formatted Indian Rupee amounts.
- Added account/payment TypeScript types and account API typings. No Yup,
  Formik or additional frontend form dependency was introduced.
- Backend suite passes 31/31 and the frontend production build passes.
  Frontend lint is blocked only by the pre-existing Dashboard effect warning.

## 2026-11-21

- Implemented M2 account and payment-method management:
  account create/list/detail/update/deactivate/reactivate APIs;
  payment-method create/list/detail/update/deactivate/reactivate APIs;
  automatic Cash method for Cash accounts;
  ownership and cross-account validation;
  integer-paise balance/due foundation;
  and the Accounts frontend page.
- Combined backend suite passes 30/30, including isolated M2 HTTP integration
  tests. Frontend production build passes. One remaining frontend lint finding
  belongs to the pre-existing Dashboard effect; the new Accounts page effect
  lint finding was resolved.
- Credit-card purchases and bill payments remain outside this stage and will
  be implemented with the approved transaction modules.
- Completed M1 implementation and verification:
  JWTs now include unique `jti` values, logout revokes only the presented
  token, middleware rejects revoked and expired tokens, and `/api/auth/me`
  restores frontend session state.
- Added MongoDB revoked-token records with a TTL index using each JWT's
  `expiresAt` timestamp, preventing accumulation after logout.
- Added isolated HTTP integration tests for registration, login, `/me`,
  invalid/expired/revoked JWTs, password-reset expiry/one-time use, and
  forgot-password account-existence privacy.
- Backend test suite passes 26/26. Frontend production build passes. Auth
  lint findings are resolved; only the pre-existing Dashboard lint findings
  remain outside M1.
- SMTP/Gmail delivery remains intentionally unconfigured.
- Completed M2 Stage 2.1 model reconciliation:
  verified existing Account and PaymentMethod constants/models and added
  immutable `openingDuePaise` support for credit cards. The field defaults to
  zero, accepts only non-negative integer paise, and is rejected on
  non-credit-card methods.
- Added focused Account/PaymentMethod model tests. The combined auth and M2
  suite passes 19/19; live Mongoose index initialization succeeds.
- M2 remains in progress; no account/payment-method endpoints or frontend
  account functionality have been implemented.
- Implemented and verified Module 1 authentication reconciliation:
  registration, login, logout, password hashing, JWT middleware, protected
  frontend routes and user-specific auth state.
- Added complete forgot-password and reset-password functionality. Reset
  requests use generic responses, 32-byte random tokens, SHA-256 storage,
  15-minute expiry and one-time clearing after password reset.
- Added reset-password frontend pages and API documentation.
- Focused Node authentication tests pass 12/12.
- Resolved OPEN-04 and OPEN-05 in the authoritative project decisions.
  DEC-16 states that `other` accounts have no linked payment methods.
  DEC-17 states that credit cards may store an immutable
  `openingDuePaise` value, which initializes outstanding due without
  counting as income or expense.
- Updated the SRS, feature requirements, database design and implementation
  wiki to remove OPEN-04 and OPEN-05 as blockers and to describe credit-card
  opening due consistently.
- Added [Semester-3-Development-Tracker.md](Semester-3-Development-Tracker.md)
  as the single quick-reference tracker for the six Semester 3 modules.
- Recorded the initial repository assessment: this checkout contains the
  Express/MongoDB backend shell and Vite/React frontend scaffold, but not the
  Account Management model/constants files described in the supplied context.
- Documented the highest-impact unresolved SRS decisions and recommended
  authentication as the next stage, pending approval.

