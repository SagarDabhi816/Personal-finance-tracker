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
const { getAccountFinancials } = require("../src/services/financialService.js");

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

const localDateTimeInput = (date) => {
  const pad = (value) => String(value).padStart(2, "0");
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteOffset = Math.abs(offsetMinutes);
  const offset =
    `${sign}${pad(Math.floor(absoluteOffset / 60))}:` +
    pad(absoluteOffset % 60);
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:00${offset}`
  );
};

test("M3/M4 income and expense HTTP integration", async (context) => {
  const baseMongoUrl = process.env.MONGODB_URL;
  assert.ok(baseMongoUrl, "MONGODB_URL is required");
  const dbName = "finance_m3_m4_test_" + crypto.randomBytes(6).toString("hex");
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
    await context.test("income create/edit/delete recalculates the balance", async () => {
      const auth = await request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "Income User",
          email: "income-m3@example.com",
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
          bankName: "SBI",
          accountLast4: "8293",
          openingBalancePaise: 5000000,
        }),
      });
      assert.equal(accountResponse.status, 201);
      const account = accountResponse.body.account;

      const upiResponse = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          accountId: account._id,
          type: "upi",
          label: "Primary UPI",
        }),
      });
      assert.equal(upiResponse.status, 201);
      const upi = upiResponse.body.paymentMethod;

      const secondAccountResponse = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          type: "bank",
          bankName: "HDFC",
          accountLast4: "7712",
          openingBalancePaise: 0,
        }),
      });
      assert.equal(secondAccountResponse.status, 201);
      const secondAccount = secondAccountResponse.body.account;
      const secondMethodResponse = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          accountId: secondAccount._id,
          type: "upi",
          label: "Secondary UPI",
        }),
      });
      assert.equal(secondMethodResponse.status, 201);

      for (const invalidInput of [
        { amountPaise: 0, category: "Salary" },
        { amountPaise: 10.5, category: "Salary" },
        { amountPaise: 100 },
        { amountPaise: 100, category: "Food" },
        { amountPaise: 100, category: "Salary", occurredAt: "not-a-date" },
        {
          amountPaise: 100,
          category: "Salary",
          counterparty: "x".repeat(101),
        },
      ]) {
        const invalid = await request("/api/income", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            occurredAt: "2026-11-20T10:30:00.000Z",
            accountId: account._id,
            paymentMethodId: upi._id,
            ...invalidInput,
          }),
        });
        assert.equal(invalid.status, 400);
      }

      const mismatchedMethod = await request("/api/income", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amountPaise: 100,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: account._id,
          paymentMethodId: secondMethodResponse.body.paymentMethod._id,
          category: "Salary",
        }),
      });
      assert.equal(mismatchedMethod.status, 404);

      const create = await request("/api/income", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amountPaise: 1000000,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: account._id,
          paymentMethodId: upi._id,
          category: "Salary",
          counterparty: "Employer",
        }),
      });
      assert.equal(create.status, 201);
      const details = await request(
        `/api/income/${create.body.transaction._id}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      assert.equal(details.status, 200);
      assert.equal(details.body.transaction.category, "Salary");
      const listed = await request("/api/income", {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(listed.status, 200);
      assert.equal(listed.body.meta.total, 1);

      const accountAfterCreate = await Account.findById(account._id);
      assert.equal(
        (await getAccountFinancials(accountAfterCreate)).currentBalancePaise,
        6000000,
      );

      const invalidFuture = await request("/api/income", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amountPaise: 100,
          occurredAt: "2099-01-01T10:30:00.000Z",
          accountId: account._id,
          paymentMethodId: upi._id,
          category: "Salary",
        }),
      });
      assert.equal(invalidFuture.status, 400);

      const todayAtEnd = new Date();
      todayAtEnd.setHours(23, 59, 0, 0);
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);
      pastDate.setHours(12, 0, 0, 0);
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1);
      futureDate.setHours(12, 0, 0, 0);
      const dateCases = [
        { occurredAt: localDateTimeInput(todayAtEnd), status: 201 },
        { occurredAt: localDateTimeInput(pastDate), status: 201 },
        { occurredAt: localDateTimeInput(futureDate), status: 400 },
      ];
      const dateTransactions = [];
      for (const dateCase of dateCases) {
        const dateResponse = await request("/api/income", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            amountPaise: 100,
            occurredAt: dateCase.occurredAt,
            accountId: account._id,
            paymentMethodId: upi._id,
            category: "Salary",
          }),
        });
        assert.equal(dateResponse.status, dateCase.status);
        if (dateResponse.status === 201) {
          dateTransactions.push(dateResponse.body.transaction);
        }
      }
      assert.equal(dateTransactions.length, 2);
      assert.equal(
        (await getAccountFinancials(await Account.findById(account._id)))
          .currentBalancePaise,
        6000200,
      );
      for (const dateTransaction of dateTransactions) {
        const removeDateTransaction = await request(
          `/api/income/${dateTransaction._id}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        assert.equal(removeDateTransaction.status, 200);
      }

      const futureEdit = await request(
        `/api/income/${create.body.transaction._id}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            amountPaise: 1000000,
            occurredAt: localDateTimeInput(futureDate),
            accountId: account._id,
            paymentMethodId: upi._id,
            category: "Salary",
          }),
        },
      );
      assert.equal(futureEdit.status, 400);

      const update = await request(`/api/income/${create.body.transaction._id}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amountPaise: 800000,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: account._id,
          paymentMethodId: upi._id,
          category: "Business",
          counterparty: "Client",
        }),
      });
      assert.equal(update.status, 200);
      assert.equal(
        (await getAccountFinancials(await Account.findById(account._id)))
          .currentBalancePaise,
        5800000,
      );

      const moveIncome = await request(
        `/api/income/${create.body.transaction._id}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            amountPaise: 800000,
            occurredAt: "2026-11-20T10:30:00.000Z",
            accountId: secondAccount._id,
            paymentMethodId: secondMethodResponse.body.paymentMethod._id,
            category: "Business",
            counterparty: "Client",
          }),
        },
      );
      assert.equal(moveIncome.status, 200);
      assert.equal(
        (await getAccountFinancials(await Account.findById(account._id)))
          .currentBalancePaise,
        5000000,
      );
      assert.equal(
        (await getAccountFinancials(await Account.findById(secondAccount._id)))
          .currentBalancePaise,
        800000,
      );

      const remove = await request(`/api/income/${create.body.transaction._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(remove.status, 200);
      assert.equal(
        (await getAccountFinancials(await Account.findById(secondAccount._id)))
          .currentBalancePaise,
        0,
      );
    });

    await context.test("expenses affect account or card due correctly", async () => {
      const login = await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "income-m3@example.com",
          password: "secret12",
        }),
      });
      const token = login.body.token;

      const accountsResponse = await request("/api/accounts", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const account = accountsResponse.body.items.find(
        (item) => item.bankName === "SBI",
      );
      const methodsResponse = await request(
        `/api/payment-methods?accountId=${account._id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      const debitResponse = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          accountId: account._id,
          type: "debit_card",
          label: "Primary Debit",
          last4: "1234",
        }),
      });
      assert.equal(debitResponse.status, 201);
      const debit = debitResponse.body.paymentMethod;

      const cardResponse = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          accountId: account._id,
          type: "credit_card",
          label: "Primary Card",
          last4: "5678",
          openingDuePaise: 100000,
        }),
      });
      assert.equal(cardResponse.status, 201);
      const card = cardResponse.body.paymentMethod;

      const creditCardIncome = await request("/api/income", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amountPaise: 100,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: account._id,
          paymentMethodId: card._id,
          category: "Salary",
        }),
      });
      assert.equal(creditCardIncome.status, 400);

      const normal = await request("/api/expenses", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amountPaise: 37800,
          occurredAt: "2026-11-20T11:30:00.000Z",
          accountId: account._id,
          paymentMethodId: debit._id,
          category: "Transport",
        }),
      });
      assert.equal(normal.status, 201);

      const futureExpense = await request("/api/expenses", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amountPaise: 100,
          occurredAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          accountId: account._id,
          paymentMethodId: debit._id,
          category: "Food",
        }),
      });
      assert.equal(futureExpense.status, 400);

      const afterNormal = await getAccountFinancials(
        await Account.findById(account._id),
      );
      assert.equal(afterNormal.currentBalancePaise, 4962200);

      const cardExpense = await request("/api/expenses", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amountPaise: 200000,
          occurredAt: "2026-11-20T12:30:00.000Z",
          accountId: account._id,
          paymentMethodId: card._id,
          category: "Shopping",
        }),
      });
      assert.equal(cardExpense.status, 201);
      const afterCard = await getAccountFinancials(
        await Account.findById(account._id),
      );
      assert.equal(afterCard.currentBalancePaise, 4962200);
      assert.equal(afterCard.creditCardDuePaise, 300000);

      const cardEdit = await request(
        `/api/expenses/${cardExpense.body.transaction._id}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            amountPaise: 150000,
            occurredAt: "2026-11-20T12:30:00.000Z",
            accountId: account._id,
            paymentMethodId: card._id,
            category: "Shopping",
          }),
        },
      );
      assert.equal(cardEdit.status, 200);

      const afterEdit = await getAccountFinancials(
        await Account.findById(account._id),
      );
      assert.equal(afterEdit.creditCardDuePaise, 250000);

      const concurrentChanges = await Promise.all([
        request("/api/card-payments", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            amountPaise: 200000,
            occurredAt: "2026-11-20T13:30:00.000Z",
            accountId: account._id,
            creditCardId: card._id,
          }),
        }),
        request(`/api/expenses/${cardExpense.body.transaction._id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      assert.equal(
        concurrentChanges.filter((response) => response.status === 400).length,
        1,
      );
      assert.equal(
        concurrentChanges.filter((response) => [200, 201].includes(response.status))
          .length,
        1,
      );
      const afterConcurrentChanges = await getAccountFinancials(
        await Account.findById(account._id),
      );
      assert.ok([50000, 100000].includes(afterConcurrentChanges.creditCardDuePaise));

      const deleteNormal = await request(
        `/api/expenses/${normal.body.transaction._id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      assert.equal(deleteNormal.status, 200);
    });

    await context.test("ownership and inactive restrictions", async () => {
      const other = await request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "Other User",
          email: "income-m3-other@example.com",
          password: "secret12",
        }),
      });
      assert.equal(other.status, 201);

      const account = await Account.findOne({ bankName: "SBI" });
      const method = await PaymentMethod.findOne({
        accountId: account._id,
        type: "upi",
      });

      const foreign = await request("/api/income", {
        method: "POST",
        headers: { Authorization: `Bearer ${other.body.token}` },
        body: JSON.stringify({
          amountPaise: 100,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: account._id,
          paymentMethodId: method._id,
          category: "Salary",
        }),
      });
      assert.equal(foreign.status, 404);

      await PaymentMethod.updateOne(
        { _id: method._id },
        { $set: { isActive: false } },
      );
      const login = await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "income-m3@example.com",
          password: "secret12",
        }),
      });
      const inactiveMethod = await request("/api/income", {
        method: "POST",
        headers: { Authorization: `Bearer ${login.body.token}` },
        body: JSON.stringify({
          amountPaise: 100,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: account._id,
          paymentMethodId: method._id,
          category: "Salary",
        }),
      });
      assert.equal(inactiveMethod.status, 400);
      await PaymentMethod.updateOne(
        { _id: method._id },
        { $set: { isActive: true } },
      );

      await Account.updateOne(
        { _id: account._id },
        { $set: { isActive: false } },
      );
      const inactive = await request("/api/expenses", {
        method: "POST",
        headers: { Authorization: `Bearer ${login.body.token}` },
        body: JSON.stringify({
          amountPaise: 100,
          occurredAt: "2026-11-20T10:30:00.000Z",
          accountId: account._id,
          paymentMethodId: method._id,
          category: "Food",
        }),
      });
      assert.equal(inactive.status, 400);
    });
  } finally {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
    await new Promise((resolve) => server.close(resolve));
  }
});
