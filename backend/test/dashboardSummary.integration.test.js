const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { performance } = require("node:perf_hooks");
const mongoose = require("mongoose");
require("dotenv").config();

const app = require("../src/app.js");
const User = require("../src/models/User.js");
const Account = require("../src/models/Account.js");
const PaymentMethod = require("../src/models/PaymentMethod.js");
const Transaction = require("../src/models/Transaction.js");
const RevokedToken = require("../src/models/RevokedToken.js");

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

const registerUser = async (email) => {
  const response = await request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name: "Dashboard Test", email, password: "secret12" }),
  });
  assert.equal(response.status, 201, response.body?.message);
  return response.body;
};

const explainStats = (explain) => {
  const stages = [];
  const indexNames = new Set();
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.stage) stages.push(node.stage);
    if (node.indexName) indexNames.add(node.indexName);
    for (const [key, value] of Object.entries(node)) {
      if (key === "inputStage" || key === "inputStages" || key === "queryPlan") {
        if (Array.isArray(value)) value.forEach(visit);
        else visit(value);
      }
    }
  };
  const queryPlanner =
    explain.queryPlanner ||
    explain.stages?.find((stage) => stage.$cursor)?.$cursor?.queryPlanner;
  const executionStats =
    explain.executionStats ||
    explain.stages?.find((stage) => stage.$cursor)?.$cursor?.executionStats;
  visit(queryPlanner?.winningPlan);
  return {
    executionTimeMillis: executionStats?.executionTimeMillis,
    nReturned: executionStats?.nReturned,
    totalDocsExamined: executionStats?.totalDocsExamined,
    totalKeysExamined: executionStats?.totalKeysExamined,
    stages: [...new Set(stages)],
    indexes: [...indexNames],
  };
};

test("dashboard summary preserves empty and high-volume financial totals", async () => {
  const baseMongoUrl = process.env.MONGODB_URL;
  assert.ok(baseMongoUrl, "MONGODB_URL is required");
  const dbName = `finance_dashboard_${crypto.randomBytes(6).toString("hex")}`;
  const baseMongoUrlWithoutQuery = baseMongoUrl.replace(/\?.*$/, "");
  const testMongoUrl =
    baseMongoUrlWithoutQuery +
    (baseMongoUrlWithoutQuery.endsWith("/") ? "" : "/") +
    dbName +
    (baseMongoUrl.includes("?")
      ? baseMongoUrl.slice(baseMongoUrl.indexOf("?"))
      : "");

  await mongoose.connect(testMongoUrl, { monitorCommands: true });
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
    const emptyUser = await registerUser(
      `dashboard-empty-${crypto.randomBytes(6).toString("hex")}@example.com`,
    );
    const emptySummary = await request("/api/dashboard/summary", {
      headers: { Authorization: `Bearer ${emptyUser.token}` },
    });
    assert.equal(emptySummary.status, 200);
    assert.equal(emptySummary.body.incomePaise, 0);
    assert.equal(emptySummary.body.expensePaise, 0);
    assert.equal(emptySummary.body.availableBalancePaise, 0);
    assert.equal(emptySummary.body.outstandingLiabilityPaise, 0);
    assert.equal(emptySummary.body.creditCardDuePaise, 0);
    assert.deepEqual(emptySummary.body.accounts, []);
    assert.deepEqual(emptySummary.body.creditCards, []);
    assert.deepEqual(emptySummary.body.recentTransactions, []);

    const user = await registerUser(
      `dashboard-volume-${crypto.randomBytes(6).toString("hex")}@example.com`,
    );
    const userId = user.user._id;
    const accounts = await Promise.all(
      Array.from({ length: 6 }, (_, index) =>
        Account.create({
          userId,
          type: "cash",
          name: `Wallet ${index}`,
          openingBalancePaise: 100_000,
        }),
      ),
    );
    const methods = await Promise.all(
      accounts.map(async (account, index) => {
        const [cash, card] = await Promise.all([
          PaymentMethod.create({
            userId,
            accountId: account._id,
            type: "cash",
          }),
          PaymentMethod.create({
            userId,
            accountId: account._id,
            type: "credit_card",
            label: `Card ${index}`,
            last4: String(index).padStart(4, "0"),
            openingDuePaise: 1_000,
          }),
        ]);
        return { cash, card };
      }),
    );

    const transactions = [];
    const expectedBalances = accounts.map(() => 100_000);
    let expectedIncomePaise = 0;
    let expectedExpensePaise = 0;
    const expectedCardDueByAccount = accounts.map(() => 1_000);
    let expectedOutstandingLiabilityPaise = 0;
    const occurredAt = (index) => new Date(Date.UTC(2026, 0, 1, 0, 0, index));

    for (let index = 0; index < 120; index += 1) {
      const accountIndex = index % accounts.length;
      const account = accounts[accountIndex];
      const method = methods[accountIndex];
      const incomeAmountPaise = 1_000 + index;
      const cashExpensePaise = 200 + index;
      const cardExpensePaise = 50 + index;
      expectedIncomePaise += incomeAmountPaise;
      expectedExpensePaise += cashExpensePaise + cardExpensePaise;
      expectedBalances[accountIndex] += incomeAmountPaise - cashExpensePaise;
      expectedCardDueByAccount[accountIndex] += cardExpensePaise;

      transactions.push(
        {
          userId,
          type: "income",
          amountPaise: incomeAmountPaise,
          occurredAt: occurredAt(index),
          accountId: account._id,
          paymentMethodId: method.cash._id,
          category: "Salary",
        },
        {
          userId,
          type: "expense",
          amountPaise: cashExpensePaise,
          occurredAt: occurredAt(index),
          accountId: account._id,
          paymentMethodId: method.cash._id,
          category: "Food",
        },
        {
          userId,
          type: "expense",
          amountPaise: cardExpensePaise,
          occurredAt: occurredAt(index),
          accountId: account._id,
          paymentMethodId: method.card._id,
          category: "Food",
        },
      );
    }

    for (let index = 0; index < 24; index += 1) {
      const accountIndex = index % accounts.length;
      const borrowingId = new mongoose.Types.ObjectId();
      const amountPaise = 10_000 + index;
      transactions.push({
        _id: borrowingId,
        userId,
        type: "borrowing",
        amountPaise,
        occurredAt: occurredAt(index),
        accountId: accounts[accountIndex]._id,
        counterparty: `Lender ${index}`,
      });
      expectedBalances[accountIndex] += amountPaise;
      expectedOutstandingLiabilityPaise += amountPaise;

      if (index % 2 === 0) {
        const repaymentPaise = 3_000;
        transactions.push({
          userId,
          type: "repayment",
          amountPaise: repaymentPaise,
          occurredAt: occurredAt(index),
          accountId: accounts[accountIndex]._id,
          borrowingId,
        });
        expectedBalances[accountIndex] -= repaymentPaise;
        expectedOutstandingLiabilityPaise -= repaymentPaise;
      }
    }

    for (let index = 0; index < accounts.length; index += 1) {
      const amountPaise = 2_000 + index;
      transactions.push({
        userId,
        type: "card_payment",
        amountPaise,
        occurredAt: occurredAt(200 + index),
        accountId: accounts[index]._id,
        creditCardId: methods[index].card._id,
      });
      expectedBalances[index] -= amountPaise;
      expectedCardDueByAccount[index] -= amountPaise;

      const transferAmountPaise = 500 + index;
      const destinationIndex = (index + 1) % accounts.length;
      transactions.push({
        userId,
        type: "transfer",
        amountPaise: transferAmountPaise,
        occurredAt: occurredAt(220 + index),
        accountId: accounts[index]._id,
        toAccountId: accounts[destinationIndex]._id,
      });
      expectedBalances[index] -= transferAmountPaise;
      expectedBalances[destinationIndex] += transferAmountPaise;

      const depositAmountPaise = 300 + index;
      const isCashDeposit = index % 2 === 1;
      const depositSourceIndex = (index + 3) % accounts.length;
      transactions.push({
        userId,
        type: "deposit",
        amountPaise: depositAmountPaise,
        occurredAt: occurredAt(240 + index),
        accountId: accounts[index]._id,
        depositSource: isCashDeposit ? "cash_deposit" : "friend",
        ...(isCashDeposit
          ? { fromAccountId: accounts[depositSourceIndex]._id }
          : {}),
      });
      expectedBalances[index] += depositAmountPaise;
      if (isCashDeposit) {
        expectedBalances[depositSourceIndex] -= depositAmountPaise;
      }
    }

    await Transaction.insertMany(transactions);

    const range = `?from=${encodeURIComponent("2026-01-01T00:00:00.000Z")}&to=${encodeURIComponent("2027-01-01T00:00:00.000Z")}`;
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const transactionPlans = await Promise.all([
      Transaction.find({
        userId: userObjectId,
        type: { $in: ["income", "expense"] },
        occurredAt: {
          $gte: new Date("2026-01-01T00:00:00.000Z"),
          $lt: new Date("2027-01-01T00:00:00.000Z"),
        },
      })
        .select("type amountPaise")
        .explain("executionStats"),
      Transaction.find({
        userId: userObjectId,
        paymentMethodId: methods[0].card._id,
      }).explain("executionStats"),
      Transaction.find({
        userId: userObjectId,
        type: "expense",
        paymentMethodId: { $in: methods.map((method) => method.card._id) },
      }).explain("executionStats"),
      Transaction.find({
        userId: userObjectId,
        type: "card_payment",
        creditCardId: methods.map((method) => method.card._id),
      }).explain("executionStats"),
      Transaction.find({
        userId: userObjectId,
        $or: [
          { accountId: { $in: accounts.map((account) => account._id) } },
          { toAccountId: { $in: accounts.map((account) => account._id) } },
          { fromAccountId: { $in: accounts.map((account) => account._id) } },
        ],
      }).explain("executionStats"),
      Transaction.find({ userId: userObjectId })
        .sort({ occurredAt: -1, createdAt: -1 })
        .limit(5)
        .explain("executionStats"),
    ]);
    console.log(
      "Dashboard query explain:",
      JSON.stringify(transactionPlans.map(explainStats)),
    );

    const client = mongoose.connection.getClient();
    const commandStarts = new Map();
    const commandStats = new Map();
    const onCommandStarted = (event) => {
      const collection =
        event.command.find ||
        event.command.aggregate ||
        event.command.getMore ||
        event.command.count ||
        "other";
      commandStarts.set(event.requestId, {
        key: `${event.commandName}:${collection}`,
        startedAt: performance.now(),
      });
    };
    const onCommandSucceeded = (event) => {
      const started = commandStarts.get(event.requestId);
      if (!started) return;
      commandStarts.delete(event.requestId);
      const stats = commandStats.get(started.key) || { count: 0, durationMs: 0 };
      stats.count += 1;
      stats.durationMs += event.duration;
      commandStats.set(started.key, stats);
    };
    client.on("commandStarted", onCommandStarted);
    client.on("commandSucceeded", onCommandSucceeded);
    const startedAt = performance.now();
    const summary = await request(`/api/dashboard/summary${range}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    const elapsedMs = performance.now() - startedAt;
    client.off("commandStarted", onCommandStarted);
    client.off("commandSucceeded", onCommandSucceeded);
    const responseTimesMs = [elapsedMs];
    for (let sample = 0; sample < 3; sample += 1) {
      const sampleStartedAt = performance.now();
      const repeatedSummary = await request(`/api/dashboard/summary${range}`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      responseTimesMs.push(performance.now() - sampleStartedAt);
      assert.equal(repeatedSummary.status, 200);
      assert.deepEqual(repeatedSummary.body, summary.body);
    }

    assert.equal(summary.status, 200, summary.body?.message);
    assert.equal(summary.body.incomePaise, expectedIncomePaise);
    assert.equal(summary.body.expensePaise, expectedExpensePaise);
    assert.equal(
      summary.body.availableBalancePaise,
      expectedBalances.reduce((total, balance) => total + balance, 0),
    );
    assert.equal(
      summary.body.outstandingLiabilityPaise,
      expectedOutstandingLiabilityPaise,
    );
    const expectedCardDuePaise = expectedCardDueByAccount.reduce(
      (total, due) => total + due,
      0,
    );
    assert.equal(summary.body.creditCardDuePaise, expectedCardDuePaise);
    assert.equal(summary.body.accounts.length, accounts.length);
    assert.equal(summary.body.creditCards.length, accounts.length);
    assert.equal(summary.body.recentTransactions.length, 5);
    for (let index = 0; index < accounts.length; index += 1) {
      const accountSummary = summary.body.accounts.find(
        (item) => item._id === accounts[index]._id.toString(),
      );
      assert.equal(accountSummary.currentBalancePaise, expectedBalances[index]);
      assert.equal(
        accountSummary.creditCardDuePaise,
        expectedCardDueByAccount[index],
      );
    }

    const isolatedSummary = await request("/api/dashboard/summary", {
      headers: { Authorization: `Bearer ${emptyUser.token}` },
    });
    assert.equal(isolatedSummary.status, 200);
    assert.equal(isolatedSummary.body.incomePaise, 0);
    assert.equal(isolatedSummary.body.expensePaise, 0);
    assert.equal(isolatedSummary.body.availableBalancePaise, 0);
    assert.equal(isolatedSummary.body.outstandingLiabilityPaise, 0);
    assert.equal(isolatedSummary.body.creditCardDuePaise, 0);
    assert.deepEqual(isolatedSummary.body.accounts, []);
    assert.deepEqual(isolatedSummary.body.creditCards, []);
    assert.deepEqual(isolatedSummary.body.recentTransactions, []);
    const sortedResponseTimesMs = [...responseTimesMs].sort(
      (left, right) => left - right,
    );
    const medianResponseTimeMs = sortedResponseTimesMs[1] + sortedResponseTimesMs[2];
    console.log(
      `Dashboard summary (${transactions.length} transactions, 6 accounts, 6 cards): ${responseTimesMs.map((time) => time.toFixed(1)).join(", ")} ms; median ${(medianResponseTimeMs / 2).toFixed(1)} ms`,
    );
    console.log(
      "MongoDB command profile:",
      JSON.stringify(
        [...commandStats.entries()]
          .map(([operation, stats]) => ({
            operation,
            count: stats.count,
            totalMs: Number(stats.durationMs.toFixed(1)),
            avgMs: Number((stats.durationMs / stats.count).toFixed(1)),
          }))
          .sort((left, right) => right.totalMs - left.totalMs),
      ),
    );
  } finally {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
    await new Promise((resolve) => server.close(resolve));
  }
});
