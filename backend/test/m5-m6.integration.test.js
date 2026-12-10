const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const mongoose = require("mongoose");
require("dotenv").config();

const app = require("../src/app.js");
const User = require("../src/models/User.js");
const Account = require("../src/models/Account.js");
const PaymentMethod = require("../src/models/PaymentMethod.js");
const Transaction = require("../src/models/Transaction.js");
const RevokedToken = require("../src/models/RevokedToken.js");
const {
  getAccountFinancials,
  getBorrowingOutstandingPaise,
} = require("../src/services/financialService.js");

let server;
let baseUrl;

const request = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  return { status: response.status, body };
};

test("M5/M6 borrowing, repayment and dashboard integration", async (context) => {
  const baseMongoUrl = process.env.MONGODB_URL;
  assert.ok(baseMongoUrl, "MONGODB_URL is required");
  const dbName = "finance_m5_m6_test_" + crypto.randomBytes(6).toString("hex");
  const testMongoUrl =
    baseMongoUrl.replace(/\?.*$/, "") +
    (baseMongoUrl.replace(/\?.*$/, "").endsWith("/") ? "" : "/") +
    dbName +
    (baseMongoUrl.includes("?") ? baseMongoUrl.slice(baseMongoUrl.indexOf("?")) : "");

  await mongoose.connect(testMongoUrl);
  await Promise.all([
    User.init(),
    Account.init(),
    PaymentMethod.init(),
    Transaction.init(),
    RevokedToken.init(),
  ]);
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    await context.test("borrowing and repayment create/edit/delete integrity", async () => {
      const auth = await request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "M5 User",
          email: "m5@example.com",
          password: "secret12",
        }),
      });
      assert.equal(auth.status, 201);
      const token = auth.body.token;

      const accountResponse = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          type: "bank",
          bankName: "HDFC",
          accountLast4: "1111",
          openingBalancePaise: 500000,
        }),
      });
      assert.equal(accountResponse.status, 201);
      const account = accountResponse.body.account;

      const borrowing = await request("/api/borrowings", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          counterparty: "Ravi",
          amountPaise: 100000,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: account._id,
          notes: "Initial loan details",
        }),
      });
      assert.equal(borrowing.status, 201);
      assert.equal(borrowing.body.borrowing.outstandingPaise, 100000);
      assert.equal(borrowing.body.borrowing.notes, "Initial loan details");

      const afterBorrowing =
        await getAccountFinancials(await Account.findById(account._id));
      assert.equal(afterBorrowing.currentBalancePaise, 600000);

      const repayment = await request("/api/repayments", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          borrowingId: borrowing.body.borrowing._id,
          amountPaise: 40000,
          occurredAt: "2026-11-20T11:30:00.000Z",
          accountId: account._id,
          notes: "Partial repayment",
        }),
      });
      assert.equal(repayment.status, 201);
      assert.equal(repayment.body.repayment.notes, "Partial repayment");

      const storedBorrowing = await Transaction.findById(
        borrowing.body.borrowing._id,
      );
      assert.equal(
        await getBorrowingOutstandingPaise(storedBorrowing),
        60000,
      );
      const afterRepayment =
        await getAccountFinancials(await Account.findById(account._id));
      assert.equal(afterRepayment.currentBalancePaise, 560000);

      const overpay = await request("/api/repayments", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          borrowingId: borrowing.body.borrowing._id,
          amountPaise: 70000,
          occurredAt: "2026-11-20T12:30:00.000Z",
          accountId: account._id,
        }),
      });
      assert.equal(overpay.status, 400);

      const editRepayment = await request(
        `/api/repayments/${repayment.body.repayment._id}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            amountPaise: 50000,
            occurredAt: "2026-11-20T11:30:00.000Z",
            accountId: account._id,
            notes: "Updated repayment",
          }),
        },
      );
      assert.equal(editRepayment.status, 200);
      assert.equal(
        await getBorrowingOutstandingPaise(storedBorrowing),
        50000,
      );

      const secondAccountResponse = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          type: "bank",
          bankName: "ICICI",
          accountLast4: "2222",
          openingBalancePaise: 0,
        }),
      });
      assert.equal(secondAccountResponse.status, 201);
      const secondAccount = secondAccountResponse.body.account;
      const borrowingEdit = await request(
        `/api/borrowings/${borrowing.body.borrowing._id}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            counterparty: "Ravi",
            amountPaise: 100000,
            occurredAt: "2026-11-20T10:30:00.000Z",
            accountId: secondAccount._id,
            notes: "Moved receiving account",
          }),
        },
      );
      assert.equal(borrowingEdit.status, 200);
      assert.equal(
        (await getAccountFinancials(await Account.findById(account._id)))
          .currentBalancePaise,
        450000,
      );
      assert.equal(
        (await getAccountFinancials(await Account.findById(secondAccount._id)))
          .currentBalancePaise,
        100000,
      );
      const aggregate = await request("/api/borrowings", {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(aggregate.status, 200);
      assert.equal(aggregate.body.summary.totalBorrowedPaise, 100000);
      assert.equal(aggregate.body.summary.totalRepaidPaise, 50000);
      assert.equal(aggregate.body.summary.totalOutstandingPaise, 50000);

      const deleteBorrowing = await request(
        `/api/borrowings/${borrowing.body.borrowing._id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      assert.equal(deleteBorrowing.status, 400);

      const deleteRepayment = await request(
        `/api/repayments/${repayment.body.repayment._id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      assert.equal(deleteRepayment.status, 200);
      assert.equal(
        await getBorrowingOutstandingPaise(storedBorrowing),
        100000,
      );
      const afterDeleteRepayment =
        await getAccountFinancials(await Account.findById(account._id));
      assert.equal(afterDeleteRepayment.currentBalancePaise, 500000);

      const deleteBorrowingNow = await request(
        `/api/borrowings/${borrowing.body.borrowing._id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      assert.equal(deleteBorrowingNow.status, 200);
      const afterDeleteBorrowing =
        await getAccountFinancials(await Account.findById(secondAccount._id));
      assert.equal(afterDeleteBorrowing.currentBalancePaise, 0);
    });

    await context.test("repayment chronology, closure and concurrent limits", async () => {
      const auth = await request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "Repayment Integrity",
          email: "m5-integrity@example.com",
          password: "secret12",
        }),
      });
      assert.equal(auth.status, 201);
      const headers = { Authorization: `Bearer ${auth.body.token}` };
      const accountResponse = await request("/api/accounts", {
        method: "POST",
        headers,
        body: JSON.stringify({
          type: "cash",
          name: "Repayment wallet",
          openingBalancePaise: 0,
        }),
      });
      assert.equal(accountResponse.status, 201);
      const account = accountResponse.body.account;

      const borrowing = await request("/api/borrowings", {
        method: "POST",
        headers,
        body: JSON.stringify({
          counterparty: "Lender",
          amountPaise: 10000,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: account._id,
        }),
      });
      assert.equal(borrowing.status, 201);
      const beforeBorrowing = await request("/api/repayments", {
        method: "POST",
        headers,
        body: JSON.stringify({
          borrowingId: borrowing.body.borrowing._id,
          amountPaise: 100,
          occurredAt: "2026-11-19T10:30:00.000Z",
          accountId: account._id,
        }),
      });
      assert.equal(beforeBorrowing.status, 400);
      const invalidNotes = await request("/api/repayments", {
        method: "POST",
        headers,
        body: JSON.stringify({
          borrowingId: borrowing.body.borrowing._id,
          amountPaise: 100,
          occurredAt: "2026-11-20T11:30:00.000Z",
          accountId: account._id,
          notes: 123,
        }),
      });
      assert.equal(invalidNotes.status, 400);

      const concurrent = await Promise.all(
        [7000, 7000].map((amountPaise) =>
          request("/api/repayments", {
            method: "POST",
            headers,
            body: JSON.stringify({
              borrowingId: borrowing.body.borrowing._id,
              amountPaise,
              occurredAt: "2026-11-20T11:30:00.000Z",
              accountId: account._id,
            }),
          }),
        ),
      );
      assert.deepEqual(
        concurrent.map((response) => response.status).sort(),
        [201, 400],
      );
      assert.equal(
        await getBorrowingOutstandingPaise(
          await Transaction.findById(borrowing.body.borrowing._id),
        ),
        3000,
      );

      const settledAccountResponse = await request("/api/accounts", {
        method: "POST",
        headers,
        body: JSON.stringify({
          type: "cash",
          name: "Settled loan wallet",
          openingBalancePaise: 0,
        }),
      });
      assert.equal(settledAccountResponse.status, 201);
      const settledAccount = settledAccountResponse.body.account;
      const settledBorrowing = await request("/api/borrowings", {
        method: "POST",
        headers,
        body: JSON.stringify({
          counterparty: "Settled lender",
          amountPaise: 5000,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: settledAccount._id,
        }),
      });
      assert.equal(settledBorrowing.status, 201);
      const settledRepayment = await request("/api/repayments", {
        method: "POST",
        headers,
        body: JSON.stringify({
          borrowingId: settledBorrowing.body.borrowing._id,
          amountPaise: 5000,
          occurredAt: "2026-11-20T11:30:00.000Z",
          accountId: settledAccount._id,
        }),
      });
      assert.equal(settledRepayment.status, 201);
      const closed = await request(
        `/api/accounts/${settledAccount._id}/deactivate`,
        { method: "POST", headers },
      );
      assert.equal(closed.status, 200, closed.body?.message);

      const editAfterClose = await request(
        `/api/repayments/${settledRepayment.body.repayment._id}`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            amountPaise: 4000,
            occurredAt: "2026-11-20T11:30:00.000Z",
            accountId: settledAccount._id,
          }),
        },
      );
      assert.equal(editAfterClose.status, 400);
      const deleteAfterClose = await request(
        `/api/repayments/${settledRepayment.body.repayment._id}`,
        { method: "DELETE", headers },
      );
      assert.equal(deleteAfterClose.status, 400);
      const preserved = await request(
        `/api/borrowings/${settledBorrowing.body.borrowing._id}`,
        { headers },
      );
      assert.equal(preserved.status, 200);
      assert.equal(preserved.body.borrowing.outstandingPaise, 0);
    });

    await context.test("dashboard summary and transaction history", async () => {
      const login = await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "m5@example.com",
          password: "secret12",
        }),
      });
      assert.equal(login.status, 200);
      const token = login.body.token;

      const account = await Account.findOne({ bankName: "HDFC" });
      const method = await PaymentMethod.findOne({
        accountId: account._id,
        type: "netbanking",
      });
      assert.ok(method);
      const creditCard = await PaymentMethod.create({
        userId: account.userId,
        accountId: account._id,
        type: "credit_card",
        label: "M6 Test Card",
        last4: "4321",
        openingDuePaise: 1000,
      });

      const historyStart = new Date(Date.now() - 180_000).toISOString();
      const historyMiddle = new Date(Date.now() - 120_000).toISOString();
      const historyEnd = new Date(Date.now() - 60_000).toISOString();

      const firstIncome = await request("/api/income", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amountPaise: 10000,
          occurredAt: historyStart,
          accountId: account._id,
          paymentMethodId: method._id,
          category: "Salary",
        }),
      });
      assert.equal(firstIncome.status, 201);
      const secondIncome = await request("/api/income", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amountPaise: 7000,
          occurredAt: historyMiddle,
          accountId: account._id,
          paymentMethodId: method._id,
          category: "Salary",
        }),
      });
      assert.equal(secondIncome.status, 201);
      const excludedExpense = await request("/api/expenses", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amountPaise: 5000,
          occurredAt: historyEnd,
          accountId: account._id,
          paymentMethodId: method._id,
          category: "Food",
        }),
      });
      assert.equal(excludedExpense.status, 201);
      const cardExpense = await request("/api/expenses", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amountPaise: 600,
          occurredAt: historyEnd,
          accountId: account._id,
          paymentMethodId: creditCard._id,
          category: "Food",
        }),
      });
      assert.equal(cardExpense.status, 201);

      const summary = await request(
        `/api/dashboard/summary?from=${encodeURIComponent(historyStart)}&to=${encodeURIComponent(historyEnd)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      assert.equal(summary.status, 200);
      assert.equal(summary.body.incomePaise, 17000);
      assert.equal(summary.body.expensePaise, 0);
      assert.equal(summary.body.creditCardDuePaise, 1600);
      assert.equal(typeof summary.body.availableBalancePaise, "number");
      assert.equal(typeof summary.body.outstandingLiabilityPaise, "number");
      assert.equal(summary.body.creditCards.length, 1);
      assert.equal(summary.body.creditCards[0].outstandingDuePaise, 1600);
      assert.equal(
        summary.body.creditCards[0].account._id,
        account._id.toString(),
      );
      assert.equal(summary.body.recentTransactions[0].type, "expense");

      const accountsResponse = await request("/api/accounts", {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(accountsResponse.status, 200);
      assert.equal(
        summary.body.availableBalancePaise,
        accountsResponse.body.items.reduce(
          (total, item) => total + item.currentBalancePaise,
          0,
        ),
      );
      assert.equal(
        summary.body.accounts.find(
          (item) => item._id === account._id.toString(),
        ).currentBalancePaise,
        accountsResponse.body.items.find(
          (item) => item._id === account._id.toString(),
        ).currentBalancePaise,
      );

      const defaultSummary = await request("/api/dashboard/summary", {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(defaultSummary.status, 200);
      assert.equal(defaultSummary.body.incomePaise, 17000);
      assert.equal(defaultSummary.body.expensePaise, 5600);

      const history = await request(
        `/api/transactions?type=income&category=Salary&accountId=${account._id}&from=${encodeURIComponent(historyStart)}&to=${encodeURIComponent(historyEnd)}&sortBy=amountPaise&sortOrder=ASC`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      assert.equal(history.status, 200);
      assert.equal(history.body.meta.total, 2);
      assert.deepEqual(
        history.body.items.map((item) => item.amountPaise),
        [7000, 10000],
      );
      const detail = await request(
        `/api/transactions/${firstIncome.body.transaction._id}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      assert.equal(detail.status, 200);
      assert.equal(detail.body.transaction.category, "Salary");
      assert.equal(detail.body.transaction.accountId._id, account._id.toString());
      assert.equal(
        detail.body.transaction.paymentMethodId._id,
        method._id.toString(),
      );

      const unboundedHistory = await request("/api/transactions?page=1&limit=10", {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(unboundedHistory.status, 200);
      assert.ok(Array.isArray(unboundedHistory.body.items));
      assert.equal(typeof unboundedHistory.body.meta.total, "number");

      const invalidRange = await request(
        `/api/dashboard/summary?from=${encodeURIComponent(historyEnd)}&to=${encodeURIComponent(historyStart)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      assert.equal(invalidRange.status, 400);
    });

    await context.test("cross-user borrowing access is rejected", async () => {
      const other = await request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "Other M5",
          email: "m5-other@example.com",
          password: "secret12",
        }),
      });
      assert.equal(other.status, 201);
      const own = await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "m5@example.com",
          password: "secret12",
        }),
      });
      assert.equal(own.status, 200);
      const foreignAccount = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${other.body.token}` },
        body: JSON.stringify({
          type: "bank",
          bankName: "Foreign account",
          accountLast4: "9999",
          openingBalancePaise: 0,
        }),
      });
      assert.equal(foreignAccount.status, 201);
      const foreignFilter = await request(
        `/api/transactions?accountId=${foreignAccount.body.account._id}`,
        { headers: { Authorization: `Bearer ${own.body.token}` } },
      );
      assert.equal(foreignFilter.status, 404);

      const borrowing = await Transaction.findOne({
        type: "borrowing",
      });
      if (borrowing) {
        const detail = await request(`/api/borrowings/${borrowing._id}`, {
          headers: { Authorization: `Bearer ${other.body.token}` },
        });
        assert.equal(detail.status, 404);
      }
    });
  } finally {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
    await new Promise((resolve) => server.close(resolve));
  }
});
