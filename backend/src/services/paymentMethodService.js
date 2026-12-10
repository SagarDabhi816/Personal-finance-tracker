const Account = require("../models/Account.js");
const PaymentMethod = require("../models/PaymentMethod.js");

const SINGLE_TYPE_VALUES = [
  "upi",
  "debit_card",
  "credit_card",
  "bank_transfer",
  "netbanking",
];

const reconcileBankPaymentMethods = async (account, session) => {
  if (account.type !== "bank") return;

  const existingQuery = PaymentMethod.find({
    userId: account.userId,
    accountId: account._id,
  }).sort({ createdAt: 1 });
  if (session) existingQuery.session(session);
  const existing = await existingQuery;

  for (const type of SINGLE_TYPE_VALUES) {
    const matches = existing.filter((method) => method.type === type);
    if (matches.length === 0) {
      if (type === "netbanking") {
        await PaymentMethod.findOneAndUpdate(
          {
            accountId: account._id,
            type: "netbanking",
          },
          {
            $setOnInsert: {
              userId: account.userId,
              accountId: account._id,
              type: "netbanking",
              label: "Netbanking",
              isActive: true,
            },
          },
          {
            upsert: true,
            returnDocument: "after",
            setDefaultsOnInsert: true,
            ...(session ? { session } : {}),
          },
        );
      }
      continue;
    }

    const keeper =
      matches.find((method) => method.isActive) || matches[0];
    for (const duplicate of matches) {
      if (duplicate._id.toString() !== keeper._id.toString()) {
        await PaymentMethod.updateOne(
          { _id: duplicate._id },
          { $set: { isActive: false } },
          session ? { session } : {},
        );
      }
    }
  }
};

const reconcileUserPaymentMethods = async (userId) => {
  const bankAccounts = await Account.find({
    userId,
    type: "bank",
  });
  for (const account of bankAccounts) {
    await reconcileBankPaymentMethods(account);
  }

  const cashAccounts = await Account.find({
    userId,
    type: "cash",
  });
  for (const account of cashAccounts) {
    await PaymentMethod.findOneAndUpdate(
      { accountId: account._id, type: "cash" },
      {
        $setOnInsert: {
          userId,
          accountId: account._id,
          type: "cash",
          label: "Cash",
          isActive: true,
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
  }
};

const reconcileAllPaymentMethods = async () => {
  const accounts = await Account.find({});
  const userIds = [
    ...new Set(accounts.map((account) => account.userId.toString())),
  ];
  for (const userId of userIds) {
    await reconcileUserPaymentMethods(userId);
  }
};

module.exports = {
  reconcileBankPaymentMethods,
  reconcileUserPaymentMethods,
  reconcileAllPaymentMethods,
};
