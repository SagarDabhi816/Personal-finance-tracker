const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Account = require("../src/models/Account.js");
const PaymentMethod = require("../src/models/PaymentMethod.js");

test("bank account validation and immutability remain intact", () => {
  const userId = new mongoose.Types.ObjectId();
  const valid = new Account({
    userId,
    type: "bank",
    name: "Primary",
    bankName: " SBI ",
    accountLast4: "1234",
    ownerName: "Sagar",
    openingBalancePaise: 5000000,
  });

  test("bank account name is optional and owner name is optional", () => {
    const account = new Account({
      userId: new mongoose.Types.ObjectId(),
      type: "bank",
      bankName: "Bank of Baroda",
      accountLast4: "8293",
      openingBalancePaise: 0,
    });

    assert.equal(account.validateSync(), undefined);
    assert.equal(account.ownerName, undefined);
  });

  assert.equal(valid.validateSync(), undefined);
  assert.equal(valid.bankName, "SBI");
  assert.equal(valid.isActive, true);
  assert.equal(Account.schema.path("type").options.immutable, true);
  assert.equal(
    Account.schema.path("openingBalancePaise").options.immutable,
    true,
  );
});

test("account opening balance rejects negative and fractional paise", () => {
  const userId = new mongoose.Types.ObjectId();

  for (const openingBalancePaise of [-1, 10.5]) {
    const account = new Account({
      userId,
      type: "cash",
      name: "Wallet",
      openingBalancePaise,
    });

    assert.ok(account.validateSync());
  }
});

test("credit card opening due defaults to zero and is immutable", () => {
  const userId = new mongoose.Types.ObjectId();
  const accountId = new mongoose.Types.ObjectId();
  const card = new PaymentMethod({
    userId,
    accountId,
    type: "credit_card",
    label: "Primary card",
  });

  assert.equal(card.validateSync(), undefined);
  assert.equal(card.openingDuePaise, 0);
  assert.equal(
    PaymentMethod.schema.path("openingDuePaise").options.immutable,
    true,
  );
});

test("credit card opening due accepts a positive integer paise value", () => {
  const card = new PaymentMethod({
    userId: new mongoose.Types.ObjectId(),
    accountId: new mongoose.Types.ObjectId(),
    type: "credit_card",
    label: "Existing card",
    openingDuePaise: 125000,
  });

  assert.equal(card.validateSync(), undefined);
  assert.equal(card.openingDuePaise, 125000);
});

test("credit card opening due rejects negative and fractional values", () => {
  for (const openingDuePaise of [-1, 10.5]) {
    const card = new PaymentMethod({
      userId: new mongoose.Types.ObjectId(),
      accountId: new mongoose.Types.ObjectId(),
      type: "credit_card",
      label: "Existing card",
      openingDuePaise,
    });

    assert.ok(card.validateSync());
  }
});

test("opening due is absent and invalid for non-credit-card methods", async () => {
  for (const type of ["upi", "debit_card", "bank_transfer", "cash"]) {
    const method = new PaymentMethod({
      userId: new mongoose.Types.ObjectId(),
      accountId: new mongoose.Types.ObjectId(),
      type,
      label: "Test method",
      openingDuePaise: 100,
    });

    await assert.rejects(method.validate());
  }
});

test("other accounts reject linked payment methods only through application rules", () => {
  const account = new Account({
    userId: new mongoose.Types.ObjectId(),
    type: "other",
    name: "Wallet",
    openingBalancePaise: 0,
  });

  assert.equal(account.validateSync(), undefined);
});
