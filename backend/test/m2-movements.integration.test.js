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
  getFinancialSummary,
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

const authHeaders = (token) => ({ Authorization: `Bearer ${token}` });

const createAccount = async ({ token, type, name, bankName, last4, opening }) => {
  const response = await request("/api/accounts", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({
      type,
      name,
      bankName,
      accountLast4: last4,
      openingBalancePaise: opening,
    }),
  });
  assert.equal(response.status, 201, response.body?.message);
  return response.body.account;
};

test("M2 transfers, deposits and borrowing-aware account closure", async (context) => {
  const baseMongoUrl = process.env.MONGODB_URL;
  assert.ok(baseMongoUrl, "MONGODB_URL is required");
  const dbName = `finance_m2_movements_${crypto.randomBytes(6).toString("hex")}`;
  const baseUrlWithoutQuery = baseMongoUrl.replace(/\?.*$/, "");
  const testMongoUrl =
    baseUrlWithoutQuery +
    (baseUrlWithoutQuery.endsWith("/") ? "" : "/") +
    dbName +
    (baseMongoUrl.includes("?")
      ? baseMongoUrl.slice(baseMongoUrl.indexOf("?"))
      : "");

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
    const user = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Movement User",
        email: "movement-user@example.com",
        password: "secret12",
      }),
    });
    assert.equal(user.status, 201);
    const token = user.body.token;
    const headers = authHeaders(token);

    const bank = await createAccount({
      token,
      type: "bank",
      bankName: "SBI",
      last4: "0101",
      opening: 500000,
    });
    const secondBank = await createAccount({
      token,
      type: "bank",
      bankName: "HDFC",
      last4: "0202",
      opening: 100000,
    });
    const cash = await createAccount({
      token,
      type: "cash",
      name: "Wallet",
      opening: 200000,
    });
    const secondCash = await createAccount({
      token,
      type: "cash",
      name: "Travel cash",
      opening: 300000,
    });

    await context.test("transfers update both accounts on create, edit and delete", async () => {
      const create = await request("/api/transfers", {
        method: "POST",
        headers,
        body: JSON.stringify({
          amountPaise: 10000,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: bank._id,
          toAccountId: cash._id,
          notes: "Cash withdrawal",
        }),
      });
      assert.equal(create.status, 201, create.body?.message);
      const transferId = create.body.transaction._id;
      assert.equal(create.body.transaction.type, "transfer");
      assert.equal(
        (await getAccountFinancials(await Account.findById(bank._id)))
          .currentBalancePaise,
        490000,
      );
      assert.equal(
        (await getAccountFinancials(await Account.findById(cash._id)))
          .currentBalancePaise,
        210000,
      );
      const history = await request("/api/transactions?type=transfer", {
        headers,
      });
      assert.equal(history.status, 200);
      assert.equal(history.body.meta.total, 1);
      assert.equal(
        history.body.items[0].toAccountId._id,
        cash._id,
      );
      assert.equal(await Transaction.countDocuments({ type: "transfer" }), 1);
      const totalsAfterTransfer = await request("/api/dashboard/summary", {
        headers,
      });
      assert.equal(totalsAfterTransfer.status, 200);
      assert.equal(totalsAfterTransfer.body.incomePaise, 0);
      assert.equal(totalsAfterTransfer.body.expensePaise, 0);

      const sameAccount = await request("/api/transfers", {
        method: "POST",
        headers,
        body: JSON.stringify({
          amountPaise: 100,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: bank._id,
          toAccountId: bank._id,
        }),
      });
      assert.equal(sameAccount.status, 400);

      const foreign = await request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "Foreign User",
          email: "movement-foreign@example.com",
          password: "secret12",
        }),
      });
      assert.equal(foreign.status, 201);
      const foreignAccount = await createAccount({
        token: foreign.body.token,
        type: "bank",
        bankName: "SBI",
        last4: "0101",
        opening: 0,
      });
      const foreignTransfer = await request("/api/transfers", {
        method: "POST",
        headers,
        body: JSON.stringify({
          amountPaise: 100,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: bank._id,
          toAccountId: foreignAccount._id,
        }),
      });
      assert.equal(foreignTransfer.status, 404);

      const inactiveDestination = await createAccount({
        token,
        type: "cash",
        name: "Inactive destination",
        opening: 0,
      });
      const inactiveDestinationResponse = await request(
        `/api/accounts/${inactiveDestination._id}/deactivate`,
        { method: "POST", headers },
      );
      assert.equal(inactiveDestinationResponse.status, 200);
      const inactiveTransfer = await request("/api/transfers", {
        method: "POST",
        headers,
        body: JSON.stringify({
          amountPaise: 100,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: bank._id,
          toAccountId: inactiveDestination._id,
        }),
      });
      assert.equal(inactiveTransfer.status, 400);

      const update = await request(`/api/transfers/${transferId}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          amountPaise: 5000,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: bank._id,
          toAccountId: secondBank._id,
        }),
      });
      assert.equal(update.status, 200, update.body?.message);
      assert.equal(
        (await getAccountFinancials(await Account.findById(bank._id)))
          .currentBalancePaise,
        495000,
      );
      assert.equal(
        (await getAccountFinancials(await Account.findById(cash._id)))
          .currentBalancePaise,
        200000,
      );
      assert.equal(
        (await getAccountFinancials(await Account.findById(secondBank._id)))
          .currentBalancePaise,
        105000,
      );

      const deleteResponse = await request(`/api/transfers/${transferId}`, {
        method: "DELETE",
        headers,
      });
      assert.equal(deleteResponse.status, 200);
      assert.equal(await Transaction.countDocuments({ type: "transfer" }), 0);
      assert.equal(
        (await getAccountFinancials(await Account.findById(bank._id)))
          .currentBalancePaise,
        500000,
      );
      assert.equal(
        (await getAccountFinancials(await Account.findById(secondBank._id)))
          .currentBalancePaise,
        100000,
      );
      const summary = await getFinancialSummary(user.body.user._id);
      assert.equal(summary.incomePaise, 0);
      assert.equal(summary.expensePaise, 0);
    });

    await context.test("Cash-to-Bank deposits move money and recalculate both sides", async () => {
      const create = await request("/api/deposits", {
        method: "POST",
        headers,
        body: JSON.stringify({
          amountPaise: 30000,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: bank._id,
          fromAccountId: cash._id,
          depositSource: "cash_deposit",
          notes: "Branch deposit",
        }),
      });
      assert.equal(create.status, 201, create.body?.message);
      const depositId = create.body.transaction._id;
      assert.equal(
        (await getAccountFinancials(await Account.findById(cash._id)))
          .currentBalancePaise,
        170000,
      );
      assert.equal(
        (await getAccountFinancials(await Account.findById(bank._id)))
          .currentBalancePaise,
        530000,
      );
      let summary = await getFinancialSummary(user.body.user._id);
      assert.equal(summary.incomePaise, 0);
      assert.equal(summary.expensePaise, 0);
      const depositHistory = await request("/api/transactions?type=deposit", {
        headers,
      });
      assert.equal(depositHistory.status, 200);
      assert.equal(depositHistory.body.meta.total, 1);
      assert.equal(depositHistory.body.items[0].fromAccountId._id, cash._id);
      const dashboardAfterDeposit = await request("/api/dashboard/summary", {
        headers,
      });
      assert.equal(dashboardAfterDeposit.status, 200);
      assert.equal(dashboardAfterDeposit.body.incomePaise, 0);
      assert.equal(dashboardAfterDeposit.body.expensePaise, 0);

      const missingCashAccount = await request("/api/deposits", {
        method: "POST",
        headers,
        body: JSON.stringify({
          amountPaise: 100,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: bank._id,
          depositSource: "cash_deposit",
        }),
      });
      assert.equal(missingCashAccount.status, 404);

      const invalidTarget = await request("/api/deposits", {
        method: "POST",
        headers,
        body: JSON.stringify({
          amountPaise: 100,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: cash._id,
          fromAccountId: secondCash._id,
          depositSource: "cash_deposit",
        }),
      });
      assert.equal(invalidTarget.status, 400);

      const inactiveCash = await createAccount({
        token,
        type: "cash",
        name: "Inactive cash source",
        opening: 0,
      });
      const inactiveCashResponse = await request(
        `/api/accounts/${inactiveCash._id}/deactivate`,
        { method: "POST", headers },
      );
      assert.equal(inactiveCashResponse.status, 200);
      const inactiveDeposit = await request("/api/deposits", {
        method: "POST",
        headers,
        body: JSON.stringify({
          amountPaise: 100,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: bank._id,
          fromAccountId: inactiveCash._id,
          depositSource: "cash_deposit",
        }),
      });
      assert.equal(inactiveDeposit.status, 400);

      const externalDeposit = await request("/api/deposits", {
        method: "POST",
        headers,
        body: JSON.stringify({
          amountPaise: 500,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: bank._id,
          depositSource: "friend",
        }),
      });
      assert.equal(externalDeposit.status, 201);
      assert.equal(
        (await getAccountFinancials(await Account.findById(bank._id)))
          .currentBalancePaise,
        530500,
      );
      assert.equal(
        (await getAccountFinancials(await Account.findById(cash._id)))
          .currentBalancePaise,
        170000,
      );
      const externalDelete = await request(
        `/api/deposits/${externalDeposit.body.transaction._id}`,
        { method: "DELETE", headers },
      );
      assert.equal(externalDelete.status, 200);

      const update = await request(`/api/deposits/${depositId}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          amountPaise: 25000,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: secondBank._id,
          fromAccountId: secondCash._id,
          depositSource: "cash_deposit",
        }),
      });
      assert.equal(update.status, 200, update.body?.message);
      assert.equal(
        (await getAccountFinancials(await Account.findById(cash._id)))
          .currentBalancePaise,
        200000,
      );
      assert.equal(
        (await getAccountFinancials(await Account.findById(bank._id)))
          .currentBalancePaise,
        500000,
      );
      assert.equal(
        (await getAccountFinancials(await Account.findById(secondCash._id)))
          .currentBalancePaise,
        275000,
      );
      assert.equal(
        (await getAccountFinancials(await Account.findById(secondBank._id)))
          .currentBalancePaise,
        125000,
      );

      const deleteResponse = await request(`/api/deposits/${depositId}`, {
        method: "DELETE",
        headers,
      });
      assert.equal(deleteResponse.status, 200);
      assert.equal(await Transaction.countDocuments({ type: "deposit" }), 0);
      assert.equal(
        (await getAccountFinancials(await Account.findById(secondCash._id)))
          .currentBalancePaise,
        300000,
      );
      assert.equal(
        (await getAccountFinancials(await Account.findById(secondBank._id)))
          .currentBalancePaise,
        100000,
      );
      summary = await getFinancialSummary(user.body.user._id);
      assert.equal(summary.incomePaise, 0);
      assert.equal(summary.expensePaise, 0);
    });

    await context.test("settled borrowing permits closure but outstanding borrowing blocks it", async () => {
      const closeAccount = await createAccount({
        token,
        type: "bank",
        bankName: "ICICI",
        last4: "0303",
        opening: 0,
      });
      const repaymentAccount = await createAccount({
        token,
        type: "bank",
        bankName: "Axis",
        last4: "0404",
        opening: 20000,
      });
      const borrowing = await request("/api/borrowings", {
        method: "POST",
        headers,
        body: JSON.stringify({
          amountPaise: 10000,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: closeAccount._id,
          counterparty: "Lender",
        }),
      });
      assert.equal(borrowing.status, 201);
      const transfer = await request("/api/transfers", {
        method: "POST",
        headers,
        body: JSON.stringify({
          amountPaise: 10000,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: closeAccount._id,
          toAccountId: repaymentAccount._id,
        }),
      });
      assert.equal(transfer.status, 201);
      assert.equal(
        (await getAccountFinancials(await Account.findById(closeAccount._id)))
          .currentBalancePaise,
        0,
      );

      const blocked = await request(
        `/api/accounts/${closeAccount._id}/deactivate`,
        { method: "POST", headers },
      );
      assert.equal(blocked.status, 400);
      assert.match(blocked.body.message, /borrowing obligations/i);

      const repayment = await request("/api/repayments", {
        method: "POST",
        headers,
        body: JSON.stringify({
          borrowingId: borrowing.body.borrowing._id,
          amountPaise: 10000,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: repaymentAccount._id,
        }),
      });
      assert.equal(repayment.status, 201);
      assert.equal(
        await getBorrowingOutstandingPaise(
          await Transaction.findById(borrowing.body.borrowing._id),
        ),
        0,
      );
      const closed = await request(
        `/api/accounts/${closeAccount._id}/deactivate`,
        { method: "POST", headers },
      );
      assert.equal(closed.status, 200, closed.body?.message);

      const preservedBorrowing = await request(
        `/api/borrowings/${borrowing.body.borrowing._id}`,
        { headers },
      );
      assert.equal(preservedBorrowing.status, 200);
      assert.equal(preservedBorrowing.body.borrowing.outstandingPaise, 0);
      const transferEditWhileClosed = await request(
        `/api/transfers/${transfer.body.transaction._id}`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            amountPaise: 10000,
            occurredAt: "2026-11-20T10:30:00.000Z",
            accountId: closeAccount._id,
            toAccountId: repaymentAccount._id,
          }),
        },
      );
      assert.equal(transferEditWhileClosed.status, 400);

      const nonzero = await createAccount({
        token,
        type: "cash",
        name: "Not empty",
        opening: 1,
      });
      const nonzeroClose = await request(`/api/accounts/${nonzero._id}/deactivate`, {
        method: "POST",
        headers,
      });
      assert.equal(nonzeroClose.status, 400);
      assert.match(nonzeroClose.body.message, /balance must be ₹0/i);
    });
  } finally {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
    await new Promise((resolve) => server.close(resolve));
  }
});
