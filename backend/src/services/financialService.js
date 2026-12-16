const Account = require("../models/Account.js");
const PaymentMethod = require("../models/PaymentMethod.js");
const Transaction = require("../models/Transaction.js");

const getAccountBalancePaise = async (account, session) => {
  let transactionQuery = Transaction.find({
    userId: account.userId,
    $or: [
      { accountId: account._id },
      { toAccountId: account._id },
      { fromAccountId: account._id },
    ],
  });
  if (session) transactionQuery = transactionQuery.session(session);
  const transactions = await transactionQuery.lean();

  let balance = account.openingBalancePaise;
  for (const transaction of transactions) {
    const isPrimaryAccount =
      transaction.accountId?.toString() === account._id.toString();
    const isDestinationAccount =
      transaction.toAccountId?.toString() === account._id.toString();
    const isDepositSource =
      transaction.fromAccountId?.toString() === account._id.toString();

    if (transaction.type === "income" && isPrimaryAccount) {
      balance += transaction.amountPaise;
    } else if (transaction.type === "expense" && isPrimaryAccount) {
      let methodQuery = PaymentMethod.findOne({
        _id: transaction.paymentMethodId,
        userId: account.userId,
      });
      if (session) methodQuery = methodQuery.session(session);
      const method = await methodQuery.lean();
      if (!method || method.type !== "credit_card") {
        balance -= transaction.amountPaise;
      }
    } else if (transaction.type === "borrowing" && isPrimaryAccount) {
      balance += transaction.amountPaise;
    } else if (
      (transaction.type === "repayment" ||
        transaction.type === "card_payment") &&
      isPrimaryAccount
    ) {
      balance -= transaction.amountPaise;
    } else if (transaction.type === "transfer") {
      if (isPrimaryAccount) balance -= transaction.amountPaise;
      if (isDestinationAccount) balance += transaction.amountPaise;
    } else if (transaction.type === "deposit") {
      if (isPrimaryAccount) balance += transaction.amountPaise;
      if (isDepositSource) balance -= transaction.amountPaise;
    }
  }
  return balance;
};

const getCardOutstandingDueWithTransactions = async (method, session) => {
  let transactionsQuery = Transaction.find({
    userId: method.userId,
    paymentMethodId: method._id,
  });
  if (session) transactionsQuery = transactionsQuery.session(session);
  const transactions = await transactionsQuery.lean();

  let cardPaymentsQuery = Transaction.find({
    userId: method.userId,
    creditCardId: method._id,
  });
  if (session) cardPaymentsQuery = cardPaymentsQuery.session(session);
  const cardPayments = await cardPaymentsQuery.lean();

  const expenseDue = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amountPaise, 0);
  const paidDue = cardPayments
    .filter((transaction) => transaction.type === "card_payment")
    .reduce((total, transaction) => total + transaction.amountPaise, 0);

  return (
    (method.openingDuePaise || 0) +
    expenseDue -
    paidDue
  );
};

const getAccountFinancials = async (account, session) => {
  let methodsQuery = PaymentMethod.find({
    userId: account.userId,
    accountId: account._id,
    type: "credit_card",
  });
  if (session) methodsQuery = methodsQuery.session(session);
  const cardMethods = await methodsQuery.lean();

  let creditCardDuePaise = 0;
  for (const method of cardMethods) {
    creditCardDuePaise += await getCardOutstandingDueWithTransactions(
      method,
      session,
    );
  }

  return {
    currentBalancePaise: await getAccountBalancePaise(account, session),
    creditCardDuePaise,
  };
};

const getBorrowingOutstandingPaise = async (borrowing, session) => {
  let repaymentsQuery = Transaction.find({
    userId: borrowing.userId,
    type: "repayment",
    borrowingId: borrowing._id,
  });
  if (session) repaymentsQuery = repaymentsQuery.session(session);
  const repayments = await repaymentsQuery.lean();
  const repaid = repayments.reduce(
    (total, repayment) => total + repayment.amountPaise,
    0,
  );
  return borrowing.amountPaise - repaid;
};

const getAccountBorrowingOutstandingPaise = async (account, session) => {
  let borrowingsQuery = Transaction.find({
    userId: account.userId,
    accountId: account._id,
    type: "borrowing",
  });
  if (session) borrowingsQuery = borrowingsQuery.session(session);
  const borrowings = await borrowingsQuery.lean();
  let outstanding = 0;
  for (const borrowing of borrowings) {
    outstanding += await getBorrowingOutstandingPaise(borrowing, session);
  }
  return outstanding;
};

const getUserLiabilityPaise = async (userId, session) => {
  let borrowingsQuery = Transaction.find({
    userId,
    type: "borrowing",
  });
  if (session) borrowingsQuery = borrowingsQuery.session(session);
  const borrowings = await borrowingsQuery.lean();
  let outstanding = 0;
  for (const borrowing of borrowings) {
    outstanding += await getBorrowingOutstandingPaise(borrowing, session);
  }
  return outstanding;
};

const getDashboardAccountBalanceDeltasPaise = async (
  userId,
  accountIds,
  creditCardIds,
) => {
  if (!accountIds.length) return new Map();

  const primaryDeltaPaise = {
    $switch: {
      branches: [
        {
          case: { $eq: ["$type", "income"] },
          then: "$amountPaise",
        },
        {
          case: { $eq: ["$type", "expense"] },
          then: {
            $cond: [
              { $in: ["$paymentMethodId", creditCardIds] },
              0,
              { $multiply: ["$amountPaise", -1] },
            ],
          },
        },
        {
          case: { $eq: ["$type", "borrowing"] },
          then: "$amountPaise",
        },
        {
          case: {
            $in: ["$type", ["repayment", "card_payment", "transfer"]],
          },
          then: { $multiply: ["$amountPaise", -1] },
        },
        {
          case: { $eq: ["$type", "deposit"] },
          then: "$amountPaise",
        },
      ],
      default: 0,
    },
  };

  const rows = await Transaction.aggregate([
    {
      $match: {
        userId,
        $or: [
          { accountId: { $in: accountIds } },
          { toAccountId: { $in: accountIds } },
          { fromAccountId: { $in: accountIds } },
        ],
      },
    },
    {
      $project: {
        movements: {
          $concatArrays: [
            {
              $cond: [
                { $in: ["$accountId", accountIds] },
                [{ accountId: "$accountId", deltaPaise: primaryDeltaPaise }],
                [],
              ],
            },
            {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "transfer"] },
                    { $in: ["$toAccountId", accountIds] },
                  ],
                },
                [
                  {
                    accountId: "$toAccountId",
                    deltaPaise: "$amountPaise",
                  },
                ],
                [],
              ],
            },
            {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "deposit"] },
                    { $in: ["$fromAccountId", accountIds] },
                  ],
                },
                [
                  {
                    accountId: "$fromAccountId",
                    deltaPaise: { $multiply: ["$amountPaise", -1] },
                  },
                ],
                [],
              ],
            },
          ],
        },
      },
    },
    { $unwind: "$movements" },
    {
      $group: {
        _id: "$movements.accountId",
        balanceDeltaPaise: { $sum: "$movements.deltaPaise" },
      },
    },
  ]);

  return new Map(
    rows.map((row) => [row._id.toString(), row.balanceDeltaPaise]),
  );
};

const getDashboardCardTotalsPaise = async (userId, creditCardIds) => {
  if (!creditCardIds.length) return new Map();

  const rows = await Transaction.aggregate([
    {
      $match: {
        userId,
        $or: [
          {
            type: "expense",
            paymentMethodId: { $in: creditCardIds },
          },
          {
            type: "card_payment",
            creditCardId: { $in: creditCardIds },
          },
        ],
      },
    },
    {
      $group: {
        _id: {
          $cond: [
            { $eq: ["$type", "expense"] },
            "$paymentMethodId",
            "$creditCardId",
          ],
        },
        expenseDuePaise: {
          $sum: {
            $cond: [
              { $eq: ["$type", "expense"] },
              "$amountPaise",
              0,
            ],
          },
        },
        paidDuePaise: {
          $sum: {
            $cond: [
              { $eq: ["$type", "card_payment"] },
              "$amountPaise",
              0,
            ],
          },
        },
      },
    },
  ]);

  return new Map(
    rows.map((row) => [
      row._id.toString(),
      {
        expenseDuePaise: row.expenseDuePaise,
        paidDuePaise: row.paidDuePaise,
      },
    ]),
  );
};

const getDashboardOutstandingLiabilityPaise = async (userId) => {
  const [summary] = await Transaction.aggregate([
    {
      $match: {
        userId,
        type: { $in: ["borrowing", "repayment"] },
      },
    },
    {
      $group: {
        _id: {
          $cond: [
            { $eq: ["$type", "borrowing"] },
            "$_id",
            "$borrowingId",
          ],
        },
        borrowedPaise: {
          $sum: {
            $cond: [
              { $eq: ["$type", "borrowing"] },
              "$amountPaise",
              0,
            ],
          },
        },
        repaidPaise: {
          $sum: {
            $cond: [
              { $eq: ["$type", "repayment"] },
              "$amountPaise",
              0,
            ],
          },
        },
        hasBorrowing: {
          $max: {
            $cond: [{ $eq: ["$type", "borrowing"] }, 1, 0],
          },
        },
      },
    },
    { $match: { hasBorrowing: 1 } },
    {
      $group: {
        _id: null,
        outstandingPaise: {
          $sum: { $subtract: ["$borrowedPaise", "$repaidPaise"] },
        },
      },
    },
  ]);

  return summary?.outstandingPaise || 0;
};

const getUserBorrowingTotalsPaise = async (userId, session) => {
  let borrowingsQuery = Transaction.find({
    userId,
    type: "borrowing",
  });
  let repaymentsQuery = Transaction.find({
    userId,
    type: "repayment",
  });
  if (session) {
    borrowingsQuery = borrowingsQuery.session(session);
    repaymentsQuery = repaymentsQuery.session(session);
  }
  const [borrowings, repayments] = await Promise.all([
    borrowingsQuery.select("amountPaise").lean(),
    repaymentsQuery.select("amountPaise").lean(),
  ]);
  const totalBorrowedPaise = borrowings.reduce(
    (total, borrowing) => total + borrowing.amountPaise,
    0,
  );
  const totalRepaidPaise = repayments.reduce(
    (total, repayment) => total + repayment.amountPaise,
    0,
  );
  return {
    totalBorrowedPaise,
    totalRepaidPaise,
    totalOutstandingPaise: totalBorrowedPaise - totalRepaidPaise,
  };
};

const getFinancialSummary = async (userId) => {
  const [accounts, transactions, cardMethods] = await Promise.all([
    Account.find({ userId }).lean(),
    Transaction.find({ userId }).lean(),
    PaymentMethod.find({ userId, type: "credit_card" }).lean(),
  ]);

  let incomePaise = 0;
  let expensePaise = 0;
  let availableBalancePaise = 0;
  for (const transaction of transactions) {
    if (transaction.type === "income") incomePaise += transaction.amountPaise;
    else if (transaction.type === "expense") expensePaise += transaction.amountPaise;
  }
  for (const account of accounts) {
    const accountDocument = await Account.findById(account._id);
    availableBalancePaise += await getAccountBalancePaise(accountDocument);
  }
  let creditCardDuePaise = 0;
  for (const cardMethod of cardMethods) {
    creditCardDuePaise +=
      await getCardOutstandingDueWithTransactions(cardMethod);
  }
  const outstandingLiabilityPaise =
    await getUserLiabilityPaise(userId);
  return {
    incomePaise,
    expensePaise,
    availableBalancePaise,
    outstandingLiabilityPaise,
    creditCardDuePaise,
  };
};

module.exports = {
  getAccountBalancePaise,
  getCardOutstandingDueWithTransactions,
  getBorrowingOutstandingPaise,
  getAccountBorrowingOutstandingPaise,
  getUserLiabilityPaise,
  getUserBorrowingTotalsPaise,
  getDashboardAccountBalanceDeltasPaise,
  getDashboardCardTotalsPaise,
  getDashboardOutstandingLiabilityPaise,
  getFinancialSummary,
  getAccountFinancials,
};
