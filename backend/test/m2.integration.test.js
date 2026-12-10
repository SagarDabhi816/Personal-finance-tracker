const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const mongoose = require("mongoose");
require("dotenv").config();

const app = require("../src/app.js");
const Account = require("../src/models/Account.js");
const PaymentMethod = require("../src/models/PaymentMethod.js");
const User = require("../src/models/User.js");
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

test("M2 account and payment-method HTTP integration", async (context) => {
  const baseMongoUrl = process.env.MONGODB_URL;
  assert.ok(baseMongoUrl, "MONGODB_URL is required");

  const testDatabaseName = "finance_m2_test_" + crypto.randomBytes(6).toString("hex");
  const testMongoUrl =
    baseMongoUrl.replace(/\?.*$/, "") +
    (baseMongoUrl.replace(/\?.*$/, "").endsWith("/") ? "" : "/") +
    testDatabaseName +
    (baseMongoUrl.includes("?") ? baseMongoUrl.slice(baseMongoUrl.indexOf("?")) : "");

  await mongoose.connect(testMongoUrl);
  await Promise.all([
    User.init(),
    Account.init(),
    PaymentMethod.init(),
    RevokedToken.init(),
  ]);

  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    await context.test("authentication and account isolation", async () => {
      const userA = await request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "User A",
          email: "m2-a@example.com",
          password: "secret12",
        }),
      });
      assert.equal(userA.status, 201);

      const userB = await request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "User B",
          email: "m2-b@example.com",
          password: "secret12",
        }),
      });
      assert.equal(userB.status, 201);

      const bankA = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${userA.body.token}` },
        body: JSON.stringify({
          type: "bank",
          name: "Primary",
          bankName: "SBI",
          accountLast4: "8293",
          ownerName: "User A",
          openingBalancePaise: 5000000,
        }),
      });
      assert.equal(bankA.status, 201);
      assert.equal(bankA.body.account.currentBalancePaise, 5000000);

      const missingBankDigits = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${userA.body.token}` },
        body: JSON.stringify({
          type: "bank",
          bankName: "HDFC",
          openingBalancePaise: 0,
        }),
      });
      assert.equal(missingBankDigits.status, 400);

      const bankWithDifferentDigits = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${userA.body.token}` },
        body: JSON.stringify({
          type: "bank",
          bankName: "SBI",
          accountLast4: "5820",
          openingBalancePaise: 250000,
        }),
      });
      assert.equal(bankWithDifferentDigits.status, 201);

      const cashA = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${userA.body.token}` },
        body: JSON.stringify({
          type: "cash",
          name: "Wallet",
          openingBalancePaise: 100000,
        }),
      });
      assert.equal(cashA.status, 201);

      const cashWithBankDetails = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${userA.body.token}` },
        body: JSON.stringify({
          type: "cash",
          name: "Invalid Cash",
          bankName: "SBI",
          openingBalancePaise: 100,
        }),
      });
      assert.equal(cashWithBankDetails.status, 400);

      const fractionalOpeningBalance = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${userA.body.token}` },
        body: JSON.stringify({
          type: "cash",
          name: "Fractional Wallet",
          openingBalancePaise: 10.5,
        }),
      });
      assert.equal(fractionalOpeningBalance.status, 400);

      const negativeOpeningBalance = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${userA.body.token}` },
        body: JSON.stringify({
          type: "cash",
          name: "Negative Wallet",
          openingBalancePaise: -1,
        }),
      });
      assert.equal(negativeOpeningBalance.status, 400);

      const otherA = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${userA.body.token}` },
        body: JSON.stringify({
          type: "other",
          name: "Pocket",
          openingBalancePaise: 0,
        }),
      });
      assert.equal(otherA.status, 201);

      const duplicate = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${userA.body.token}` },
        body: JSON.stringify({
          type: "bank",
          name: "Duplicate",
          bankName: " sbi ",
          accountLast4: "8293",
          ownerName: "User A",
          openingBalancePaise: 0,
        }),
      });
      assert.equal(duplicate.status, 400);

      const bankB = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${userB.body.token}` },
        body: JSON.stringify({
          type: "bank",
          name: "Primary",
          bankName: "SBI",
          accountLast4: "8293",
          ownerName: "User B",
          openingBalancePaise: 250000,
        }),
      });
      assert.equal(bankB.status, 201);

      const foreignDetail = await request(
        `/api/accounts/${bankA.body.account._id}`,
        {
          headers: { Authorization: `Bearer ${userB.body.token}` },
        },
      );
      assert.equal(foreignDetail.status, 404);

      const listA = await request("/api/accounts", {
        headers: { Authorization: `Bearer ${userA.body.token}` },
      });
      assert.equal(listA.status, 200);
      assert.equal(listA.body.items.length, 4);

      const cashMethods = await request(
        `/api/payment-methods?accountId=${cashA.body.account._id}`,
        {
          headers: { Authorization: `Bearer ${userA.body.token}` },
        },
      );
      assert.equal(cashMethods.status, 200);
      assert.equal(cashMethods.body.items.length, 1);
      assert.equal(cashMethods.body.items[0].type, "cash");

      const immutableAttempt = await request(
        `/api/accounts/${bankA.body.account._id}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${userA.body.token}` },
          body: JSON.stringify({
            openingBalancePaise: 1,
            type: "cash",
          }),
        },
      );
      assert.equal(immutableAttempt.status, 400);
    });

    await context.test("automatic payment-method failure rolls back account creation", async () => {
      const login = await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "m2-a@example.com",
          password: "secret12",
        }),
      });
      const originalCreate = PaymentMethod.create;
      PaymentMethod.create = async () => {
        throw new Error("simulated automatic method failure");
      };

      let failedCreate;
      try {
        failedCreate = await request("/api/accounts", {
          method: "POST",
          headers: { Authorization: `Bearer ${login.body.token}` },
          body: JSON.stringify({
            type: "cash",
            name: "Rollback Wallet",
            openingBalancePaise: 100,
          }),
        });
      } finally {
        PaymentMethod.create = originalCreate;
      }

      assert.equal(failedCreate.status, 500);
      assert.equal(
        await Account.countDocuments({ name: "Rollback Wallet" }),
        0,
      );
    });

    await context.test("payment-method validation and opening due", async () => {
      const loginA = await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "m2-a@example.com",
          password: "secret12",
        }),
      });
      const loginB = await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "m2-b@example.com",
          password: "secret12",
        }),
      });

      const accounts = await request("/api/accounts", {
        headers: { Authorization: `Bearer ${loginA.body.token}` },
      });
      const bank = accounts.body.items.find(
        (item) => item.openingBalancePaise === 5000000,
      );
      const other = accounts.body.items.find((item) => item.type === "other");
      const cash = accounts.body.items.find((item) => item.type === "cash");

      const bankMethods = await request(
        `/api/payment-methods?accountId=${bank._id}`,
        {
          headers: { Authorization: `Bearer ${loginA.body.token}` },
        },
      );
      assert.equal(bankMethods.status, 200);
      assert.equal(
        bankMethods.body.items.some((item) => item.type === "netbanking"),
        true,
      );

      const netbankingDirect = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginA.body.token}` },
        body: JSON.stringify({
          accountId: bank._id,
          type: "netbanking",
          label: "Manual Netbanking",
        }),
      });
      assert.equal(netbankingDirect.status, 400);

      const bankTransfer = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginA.body.token}` },
        body: JSON.stringify({
          accountId: bank._id,
          type: "bank_transfer",
          label: "NEFT",
        }),
      });
      assert.equal(bankTransfer.status, 201);
      const duplicateBankTransfer = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginA.body.token}` },
        body: JSON.stringify({
          accountId: bank._id,
          type: "bank_transfer",
          label: "RTGS",
        }),
      });
      assert.equal(duplicateBankTransfer.status, 400);

      const invalidDebitCard = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginA.body.token}` },
        body: JSON.stringify({
          accountId: bank._id,
          type: "debit_card",
          label: "Debit",
        }),
      });
      assert.equal(invalidDebitCard.status, 400);

      const upi = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginA.body.token}` },
        body: JSON.stringify({
          accountId: bank._id,
          type: "upi",
        }),
      });
      assert.equal(upi.status, 201);
      const savedUpi = await PaymentMethod.findById(
        upi.body.paymentMethod._id,
      ).lean();
      assert.ok(savedUpi, JSON.stringify(upi.body));
      assert.equal(savedUpi.userId.toString(), loginA.body.user._id);
      const getUpi = await request(
        `/api/payment-methods/${upi.body.paymentMethod._id}`,
        { headers: { Authorization: `Bearer ${loginA.body.token}` } },
      );
      assert.equal(getUpi.status, 200, JSON.stringify(getUpi.body));

      const updateAccount = await request(`/api/accounts/${bank._id}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${loginA.body.token}` },
        body: JSON.stringify({
          bankName: "SBI Updated",
          accountLast4: "8294",
          ownerName: "Updated Owner",
        }),
      });
      assert.equal(updateAccount.status, 200);
      assert.equal(updateAccount.body.account.openingBalancePaise, 5000000);

      const updateUpi = await request(
        `/api/payment-methods/${upi.body.paymentMethod._id}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${loginA.body.token}` },
          body: JSON.stringify({ label: "Main UPI" }),
        },
      );
      assert.equal(updateUpi.status, 200, JSON.stringify(updateUpi.body));
      assert.equal(updateUpi.body.paymentMethod.label, "Main UPI");

      const deactivateUpi = await request(
        `/api/payment-methods/${upi.body.paymentMethod._id}/deactivate`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${loginA.body.token}` },
        },
      );
      assert.equal(deactivateUpi.status, 200);

      const duplicateUpi = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginA.body.token}` },
        body: JSON.stringify({
          accountId: bank._id,
          type: "upi",
          label: "Second UPI",
        }),
      });
      assert.equal(duplicateUpi.status, 400);

      const reactivateUpi = await request(
        `/api/payment-methods/${upi.body.paymentMethod._id}/reactivate`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${loginA.body.token}` },
        },
      );
      assert.equal(reactivateUpi.status, 200);

      const card = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginA.body.token}` },
        body: JSON.stringify({
          accountId: bank._id,
          type: "credit_card",
          label: "Primary Card",
          last4: "1234",
          openingDuePaise: 125000,
        }),
      });
      assert.equal(card.status, 201);
      assert.equal(card.body.paymentMethod.openingDuePaise, 125000);
      assert.equal(card.body.paymentMethod.outstandingDuePaise, 125000);

      const cardExpense = await request("/api/expenses", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginA.body.token}` },
        body: JSON.stringify({
          amountPaise: 25000,
          occurredAt: "2026-11-20T12:30:00.000Z",
          accountId: bank._id,
          paymentMethodId: card.body.paymentMethod._id,
          category: "Shopping",
        }),
      });
      assert.equal(cardExpense.status, 201);

      await PaymentMethod.collection.updateOne(
        { _id: new mongoose.Types.ObjectId(card.body.paymentMethod._id) },
        { $set: { openingDuePaise: 0 } },
      );
      const purchaseDueMethod = await request(
        `/api/payment-methods/${card.body.paymentMethod._id}`,
        { headers: { Authorization: `Bearer ${loginA.body.token}` } },
      );
      assert.equal(purchaseDueMethod.body.paymentMethod.outstandingDuePaise, 25000);
      const accountWithCardDue = await request(
        `/api/accounts/${bank._id}`,
        { headers: { Authorization: `Bearer ${loginA.body.token}` } },
      );
      assert.equal(
        accountWithCardDue.body.paymentMethods.find(
          (method) => method.type === "credit_card",
        ).outstandingDuePaise,
        25000,
      );
      const purchaseDueDeactivate = await request(
        `/api/payment-methods/${card.body.paymentMethod._id}/deactivate`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${loginA.body.token}` },
        },
      );
      assert.equal(purchaseDueDeactivate.status, 400);
      await PaymentMethod.collection.updateOne(
        { _id: new mongoose.Types.ObjectId(card.body.paymentMethod._id) },
        { $set: { openingDuePaise: 125000 } },
      );

      const oversizedPayment = await request("/api/card-payments", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginA.body.token}` },
        body: JSON.stringify({
          amountPaise: 150001,
          occurredAt: new Date(Date.now() - 60_000).toISOString(),
          accountId: bank._id,
          creditCardId: card.body.paymentMethod._id,
        }),
      });
      assert.equal(oversizedPayment.status, 400);

      const payment = await request("/api/card-payments", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginA.body.token}` },
        body: JSON.stringify({
          amountPaise: 50000,
          occurredAt: new Date(Date.now() - 60_000).toISOString(),
          accountId: bank._id,
          creditCardId: card.body.paymentMethod._id,
        }),
      });
      assert.equal(payment.status, 201, JSON.stringify(payment.body));
      assert.equal(payment.body.transaction.type, "card_payment");

      const listPayments = await request("/api/card-payments", {
        headers: { Authorization: `Bearer ${loginA.body.token}` },
      });
      assert.equal(listPayments.status, 200);
      assert.equal(listPayments.body.meta.total, 1);
      const paymentDetails = await request(
        `/api/card-payments/${payment.body.transaction._id}`,
        { headers: { Authorization: `Bearer ${loginA.body.token}` } },
      );
      assert.equal(paymentDetails.status, 200);
      assert.equal(paymentDetails.body.transaction.creditCardId.type, "credit_card");
      const dashboardAfterPayment = await request("/api/dashboard/summary", {
        headers: { Authorization: `Bearer ${loginA.body.token}` },
      });
      assert.equal(dashboardAfterPayment.body.incomePaise, 0);
      assert.equal(dashboardAfterPayment.body.expensePaise, 25000);
      const cardAfterPayment = await request(
        `/api/payment-methods/${card.body.paymentMethod._id}`,
        { headers: { Authorization: `Bearer ${loginA.body.token}` } },
      );
      assert.equal(cardAfterPayment.body.paymentMethod.outstandingDuePaise, 100000);
      const bankAfterPayment = await request(
        `/api/accounts/${bank._id}`,
        { headers: { Authorization: `Bearer ${loginA.body.token}` } },
      );
      assert.equal(bankAfterPayment.body.account.currentBalancePaise, 4950000);

      const foreignCardPayment = await request("/api/card-payments", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginB.body.token}` },
        body: JSON.stringify({
          amountPaise: 100,
          occurredAt: new Date(Date.now() - 60_000).toISOString(),
          accountId: bank._id,
          creditCardId: card.body.paymentMethod._id,
        }),
      });
      assert.equal(foreignCardPayment.status, 404);

      const updatedPayment = await request(
        `/api/card-payments/${payment.body.transaction._id}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${loginA.body.token}` },
          body: JSON.stringify({
            amountPaise: 100000,
            occurredAt: new Date(Date.now() - 30_000).toISOString(),
            accountId: bank._id,
            creditCardId: card.body.paymentMethod._id,
          }),
        },
      );
      assert.equal(updatedPayment.status, 200, JSON.stringify(updatedPayment.body));
      const cardAfterEdit = await request(
        `/api/payment-methods/${card.body.paymentMethod._id}`,
        { headers: { Authorization: `Bearer ${loginA.body.token}` } },
      );
      assert.equal(cardAfterEdit.body.paymentMethod.outstandingDuePaise, 50000);

      const removePayment = await request(
        `/api/card-payments/${payment.body.transaction._id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${loginA.body.token}` },
        },
      );
      assert.equal(removePayment.status, 200);
      const cardAfterDelete = await request(
        `/api/payment-methods/${card.body.paymentMethod._id}`,
        { headers: { Authorization: `Bearer ${loginA.body.token}` } },
      );
      assert.equal(cardAfterDelete.body.paymentMethod.outstandingDuePaise, 150000);
      const bankAfterDelete = await request(
        `/api/accounts/${bank._id}`,
        { headers: { Authorization: `Bearer ${loginA.body.token}` } },
      );
      assert.equal(bankAfterDelete.body.account.currentBalancePaise, 5000000);

      const removeCardExpense = await request(
        `/api/expenses/${cardExpense.body.transaction._id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${loginA.body.token}` },
        },
      );
      assert.equal(removeCardExpense.status, 200);

      const cardDuplicate = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginA.body.token}` },
        body: JSON.stringify({
          accountId: bank._id,
          type: "credit_card",
          label: "primary card",
          last4: "5678",
          openingDuePaise: 0,
        }),
      });
      assert.equal(cardDuplicate.status, 400);

      const invalidOther = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginA.body.token}` },
        body: JSON.stringify({
          accountId: other._id,
          type: "upi",
          label: "Other UPI",
        }),
      });
      assert.equal(invalidOther.status, 400);

      const invalidCash = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginA.body.token}` },
        body: JSON.stringify({
          accountId: cash._id,
          type: "cash",
          label: "Second Cash",
        }),
      });
      assert.equal(invalidCash.status, 400);

      const foreignMethod = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${loginB.body.token}` },
        body: JSON.stringify({
          accountId: bank._id,
          type: "upi",
          label: "Foreign UPI",
        }),
      });
      assert.equal(foreignMethod.status, 404);

      const immutableDue = await request(
        `/api/payment-methods/${card.body.paymentMethod._id}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${loginA.body.token}` },
          body: JSON.stringify({
            openingDuePaise: 1,
          }),
        },
      );
      assert.equal(immutableDue.status, 400);

      const blockedCardDeactivate = await request(
        `/api/payment-methods/${card.body.paymentMethod._id}/deactivate`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${loginA.body.token}` },
        },
      );
      assert.equal(blockedCardDeactivate.status, 400);

      const blockedAccountDeactivate = await request(
        `/api/accounts/${bank._id}/deactivate`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${loginA.body.token}` },
        },
      );
      assert.equal(blockedAccountDeactivate.status, 400);
    });

    await context.test("account and card due closure at zero", async () => {
      const login = await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "m2-a@example.com",
          password: "secret12",
        }),
      });

      const bankResponse = await request("/api/accounts", {
        method: "POST",
        headers: { Authorization: `Bearer ${login.body.token}` },
        body: JSON.stringify({
          type: "bank",
          bankName: "Zero Balance Bank",
          accountLast4: "9998",
          openingBalancePaise: 0,
        }),
      });
      assert.equal(bankResponse.status, 201);
      const bank = bankResponse.body.account;

      const card = await request("/api/payment-methods", {
        method: "POST",
        headers: { Authorization: `Bearer ${login.body.token}` },
        body: JSON.stringify({
          accountId: bank._id,
          type: "credit_card",
          label: "Zero Due Card",
          last4: "0000",
          openingDuePaise: 0,
        }),
      });
      assert.equal(card.status, 201);

      const cardResult = await request(
        `/api/payment-methods/${card.body.paymentMethod._id}/deactivate`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${login.body.token}` },
        },
      );
      assert.equal(cardResult.status, 200, JSON.stringify(cardResult.body));

      const accountResult = await request(
        `/api/accounts/${bank._id}/deactivate`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${login.body.token}` },
        },
      );
      assert.equal(accountResult.status, 200, JSON.stringify(accountResult.body));

      const reactivate = await request(
        `/api/accounts/${bank._id}/reactivate`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${login.body.token}` },
        },
      );
      assert.equal(reactivate.status, 200);

      const reactivateCard = await request(
        `/api/payment-methods/${card.body.paymentMethod._id}/reactivate`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${login.body.token}` },
        },
      );
      assert.equal(reactivateCard.status, 200);
    });
  } finally {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
    await new Promise((resolve) => server.close(resolve));
  }
});
