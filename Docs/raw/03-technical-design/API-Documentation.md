# API Documentation

# API Documentation

## Authentication

All authenticated endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Request | Response |
|---|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password }` | `201`, `{ token, user }`; password never returned |
| POST | `/api/auth/login` | `{ email, password }` | `200`, `{ token, user }`; invalid credentials return `401` with `Invalid credentials` |
| POST | `/api/auth/logout` | Protected; no body | `200`, `{ message: "Logged out successfully" }` |
| GET | `/api/auth/me` | Protected; no body | `200`, `{ user }`; expired or revoked tokens return `401` |
| POST | `/api/auth/forgot-password` | `{ email }` | `200` generic response regardless of account existence |
| POST | `/api/auth/reset-password/:token` | `{ password }` | `200`, `{ message: "Password reset successfully" }`; invalid or expired token returns `400` |

Reset tokens are random, expire after 15 minutes, and only their SHA-256 digest is stored. Passwords require at least 6 characters in the current implementation.

JWTs expire after 1 hour and include a unique `jti`. Logout stores the JWT ID digest in a revoked-token record with `expiresAt` matching the JWT expiry. A MongoDB TTL index removes revoked-token records after expiration. Logout revokes only the presented token, not other active sessions.

Financial mutation endpoints use MongoDB transactions and a per-user write
guard to serialize validations that depend on related ledger records (DEC-27).
Deployments must use a replica set or sharded cluster with transaction
support. If transaction support is unavailable, the endpoint returns `503`
and does not fall back to unprotected writes.

## Accounts

All account endpoints require authentication.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/accounts` | Create a bank, cash or other account |
| GET | `/api/accounts` | List owned accounts; optional `status=active|inactive` |
| GET | `/api/accounts/:id` | Get account detail and linked methods |
| PUT | `/api/accounts/:id` | Edit name and permitted bank fields |
| POST | `/api/accounts/:id/deactivate` | Deactivate when balance, card dues and account-linked borrowing obligations are settled |
| POST | `/api/accounts/:id/reactivate` | Reactivate an inactive account |

Opening balance is sent and returned in `openingBalancePaise` / `currentBalancePaise`. Account type and opening balance are immutable.
Bank accounts do not require or display an account name; they are identified by bank name and last four digits. Owner name is optional.
Opening balances must be non-negative integer paise. Bank name and last four digits are required and uniquely identify a user's bank account after trimming and case-insensitive comparison.

## Payment methods

All payment-method endpoints require authentication.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/payment-methods` | Create a linked payment method |
| GET | `/api/payment-methods` | List owned methods; optional account/status filters |
| GET | `/api/payment-methods/:id` | Get a payment method |
| PUT | `/api/payment-methods/:id` | Edit label or card last four digits |
| POST | `/api/payment-methods/:id/deactivate` | Deactivate an eligible method |
| POST | `/api/payment-methods/:id/reactivate` | Reactivate an eligible method |

Credit cards may include immutable `openingDuePaise`. Outstanding due is returned as `outstandingDuePaise`. Cash accounts receive an automatic Cash method; bank accounts receive automatic Netbanking. Bank accounts may also use UPI, Debit Card, Credit Card and Bank Transfer; `other` accounts have no linked methods.

A bank account has at most one payment method of each supported type,
following DEC-16A. The older multiple-same-type rule is superseded in the SRS
and Semester 3 Features specification.

## Income and expense transactions

All transaction endpoints require authentication. Monetary values are integer paise.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/income` | Create an income transaction |
| GET | `/api/income` | List the user's income transactions |
| GET | `/api/income/:id` | Get income transaction detail |
| PUT | `/api/income/:id` | Edit an income transaction |
| DELETE | `/api/income/:id` | Permanently delete an income transaction |
| POST | `/api/expenses` | Create an expense transaction |
| GET | `/api/expenses` | List the user's expense transactions |
| GET | `/api/expenses/:id` | Get expense transaction detail |
| PUT | `/api/expenses/:id` | Edit an expense transaction |
| DELETE | `/api/expenses/:id` | Permanently delete an expense transaction |

Income and expense requests use:

```json
{
  "amountPaise": 100000,
  "occurredAt": "2026-11-20T10:30:00.000+05:30",
  "accountId": "ObjectId",
  "paymentMethodId": "ObjectId",
  "category": "Salary",
  "counterparty": "Optional description or source/payee"
}
```

`category` must use the approved income or expense category list. Income cannot use a credit-card method. Credit-card expenses increase card outstanding due and do not reduce the parent account balance. Transactions cannot be created for inactive accounts or methods, and editing/deleting transactions involving inactive records is blocked.
Income dates may be today or earlier in the calendar date represented by the request's explicit UTC offset; future calendar dates are rejected by the backend on create and edit. The timestamp is normalized and stored in UTC. The frontend uses the same local calendar-date rule. Expenses allow backdating but reject future timestamps by instant on both the API and frontend.

## Transfers and deposits

Transfers and deposits use the unified `transactions` collection. Each request creates or updates one ledger document, so both sides of a movement are reflected together by the derived-balance service. Neither type contributes to income or expense totals.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/transfers` | Move funds between two active accounts owned by the user |
| GET | `/api/transfers` | List the user's transfers |
| GET | `/api/transfers/:id` | Get transfer details |
| PUT | `/api/transfers/:id` | Edit amount, date, source, destination or notes |
| DELETE | `/api/transfers/:id` | Permanently delete a transfer |
| POST | `/api/deposits` | Record a deposit, including a Cash-to-Bank movement |
| GET | `/api/deposits` | List the user's deposits |
| GET | `/api/deposits/:id` | Get deposit details |
| PUT | `/api/deposits/:id` | Edit a deposit |
| DELETE | `/api/deposits/:id` | Permanently delete a deposit |

Transfer request:

```json
{
  "amountPaise": 50000,
  "occurredAt": "2026-11-20T10:30:00.000Z",
  "accountId": "SourceAccountObjectId",
  "toAccountId": "DestinationAccountObjectId",
  "notes": "Optional"
}
```

`accountId` and `toAccountId` must be different, active accounts of the authenticated user. Transfers may result in a negative balance, consistent with DEC-06. Editing or deleting a transfer involving an inactive account is blocked until reactivation.

Deposit request:

```json
{
  "amountPaise": 50000,
  "occurredAt": "2026-11-20T10:30:00.000Z",
  "accountId": "TargetAccountObjectId",
  "depositSource": "cash_deposit",
  "fromAccountId": "CashAccountObjectId",
  "notes": "Optional"
}
```

`depositSource` is `friend`, `cash_deposit` or `unknown`. A `cash_deposit` requires an active Cash `fromAccountId` and an active Bank target `accountId`; it decreases Cash and increases Bank by the same amount. `friend` and `unknown` deposits increase only the target account and do not create income or liability. All referenced accounts must belong to the authenticated user. Inactive linked accounts cannot be used or edited/deleted before reactivation.

## Credit-card bill payments

All card-payment endpoints require authentication. A card payment is stored as
`type: "card_payment"` in the existing unified `transactions` collection; it
does not create income or a second expense.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/card-payments` | Record a partial or full payment against a credit card |
| GET | `/api/card-payments` | List the user's card payments, paginated and sortable |
| GET | `/api/card-payments/:id` | Get a card-payment detail |
| PUT | `/api/card-payments/:id` | Edit the amount, date, paying account or card |
| DELETE | `/api/card-payments/:id` | Permanently delete a card payment |

Requests use integer paise:

```json
{
  "amountPaise": 50000,
  "occurredAt": "2026-11-20T10:30:00.000Z",
  "accountId": "PayingAccountObjectId",
  "creditCardId": "CreditCardPaymentMethodObjectId"
}
```

The paying account and credit card must belong to the authenticated user and
be active; the card must be a credit-card method under an active parent
account. The payment cannot exceed the card's current outstanding due.
Account balances and card dues are derived from opening values and unified
transactions; the paying account decreases, card due decreases, and income and
expense totals are unchanged. Edits and deletions recalculate both values.

## Borrowings and repayments

All endpoints require authentication.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/borrowings/summary` | Get total borrowed, repaid and outstanding amounts |
| POST | `/api/borrowings` | Create borrowing |
| GET | `/api/borrowings` | List borrowings |
| GET | `/api/borrowings/:id` | Borrowing detail and repayments |
| PUT | `/api/borrowings/:id` | Edit borrowing |
| DELETE | `/api/borrowings/:id` | Delete borrowing without repayments |
| POST | `/api/repayments` | Create repayment |
| PUT | `/api/repayments/:id` | Edit repayment |
| DELETE | `/api/repayments/:id` | Delete repayment |

Borrowing requests contain `counterparty` (required lender name),
`amountPaise`, `occurredAt`, `accountId` (receiving account) and optional
`notes`. Repayment requests contain `borrowingId`, `amountPaise`,
`occurredAt`, `accountId` (paying account) and optional `notes`. The repayment
date must be on or after the borrowing date (DEC-24). The borrowing receiving
account may be reassigned after repayments exist; repayment links and paying
accounts do not change (DEC-25). Repayment edit/delete is rejected while that
borrowing's receiving account is inactive (DEC-26).

The list and summary responses expose `totalBorrowedPaise`,
`totalRepaidPaise` and `totalOutstandingPaise`; each borrowing also exposes
its own `repaidPaise` and `outstandingPaise`. These values are derived from
the unified transaction ledger.

## Dashboard and history

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/dashboard/summary?from=<ISO>&to=<ISO>` | Period income/expense totals, calculated balances, per-card dues, liability and recent transactions |
| GET | `/api/transactions` | Paginated transaction history with server-side search, filters and sorting |
| GET | `/api/transactions/:id` | Transaction detail |

Dashboard summary accepts `from` and `to` as timezone-qualified ISO timestamps.
When both are supplied, `from` is inclusive and `to` is exclusive. The client
converts local calendar boundaries to UTC instants (DEC-14, CL-12). For
backwards compatibility, omitting both leaves the totals unbounded; supplying
only one bound is rejected. A month name without an offset is not accepted.
The response includes `incomePaise`, `expensePaise`,
`availableBalancePaise`, `outstandingLiabilityPaise`, total
`creditCardDuePaise`, a `creditCards` list with each card's derived due and
parent account, calculated account balances, and the five newest transactions.
Income and expense totals include only those transaction types; all balances
and dues continue to be derived from the unified transaction ledger.

`GET /api/transactions` accepts `page`, `limit`, `search`, `type`, `category`,
`accountId`, `from`, `to`, `sortBy` and `sortOrder`. Date bounds are optional
and use timezone-qualified ISO timestamps with an inclusive `from` and
exclusive `to`. Search matches category, counterparty and notes. Account
filtering includes transactions that use the account as a source or
destination, including card transactions linked to a credit card under that
account. `type` and `category` are validated; `accountId` must belong to the
authenticated user. `sortBy` is limited to `occurredAt`, `amountPaise` or
`type`; `sortOrder` is `ASC` or `DESC`. Results remain user-scoped and return
`items` plus pagination `meta`.

