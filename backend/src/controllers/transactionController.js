const mongoose = require("mongoose");
const Transaction = require("../models/Transaction.js");
const Account = require("../models/Account.js");
const PaymentMethod = require("../models/PaymentMethod.js");
const {
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
} = require("../constants/categories.js");
const {
  getCardOutstandingDueWithTransactions,
} = require("../services/financialService.js");
const { isFutureIncomeDate } = require("../utils/incomeDate.js");
const {
  withFinancialTransaction,
  sendFinancialError,
} = require("../utils/financialTransaction.js");

const isValidObjectId = (value) => mongoose.isValidObjectId(value);

const serializeTransaction = (transaction) => {
  return typeof transaction.toObject === "function"
    ? transaction.toObject()
    : transaction;
};

const validateTransactionInput = async ({ req, type, body, session }) => {
  const {
    amountPaise,
    occurredAt,
    accountId,
    paymentMethodId,
    category,
    counterparty,
  } = body;

  if (
    typeof amountPaise !== "number" ||
    !Number.isInteger(amountPaise) ||
    amountPaise < 1
  ) {
    return {
      status: 400,
      message: "Amount must be a positive integer number of paise",
    };
  }
  if (!occurredAt) {
    return { status: 400, message: "Date and time are required" };
  }

  const date = new Date(occurredAt);
  if (Number.isNaN(date.getTime())) {
    return { status: 400, message: "Enter a valid date and time" };
  }
  const isFutureDate =
    type === "income"
      ? isFutureIncomeDate(occurredAt)
      : date.getTime() > Date.now();
  if (isFutureDate === null) {
    return { status: 400, message: "Enter a valid date and time" };
  }
  if (isFutureDate) {
    return { status: 400, message: "Future-dated transactions are not allowed" };
  }
  if (!isValidObjectId(accountId)) {
    return { status: 404, message: "Account not found" };
  }
  if (!isValidObjectId(paymentMethodId)) {
    return { status: 404, message: "Payment method not found" };
  }

  const account = await Account.findOne({
    _id: accountId,
    userId: req.user._id,
  }).session(session);
  if (!account) {
    return { status: 404, message: "Account not found" };
  }
  if (!account.isActive) {
    return {
      status: 400,
      message: "Inactive accounts cannot be used for new transactions",
    };
  }

  const method = await PaymentMethod.findOne({
    _id: paymentMethodId,
    userId: req.user._id,
    accountId: account._id,
  }).session(session);
  if (!method) {
    return { status: 404, message: "Payment method not found" };
  }
  if (!method.isActive) {
    return {
      status: 400,
      message: "Inactive payment methods cannot be used for new transactions",
    };
  }

  const allowedCategories =
    type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  if (typeof category !== "string" || !allowedCategories.includes(category)) {
    return { status: 400, message: `Select a valid ${type} category` };
  }

  if (type === "income" && method.type === "credit_card") {
    return {
      status: 400,
      message: "A credit card cannot be used for income",
    };
  }
  if (account.type === "other") {
    return {
      status: 400,
      message: "Other accounts cannot have linked payment methods",
    };
  }
  if (typeof counterparty === "string" && counterparty.length > 100) {
    return {
      status: 400,
      message: "Description/source must be 100 characters or fewer",
    };
  }

  return { account, method, date };
};

const createTransaction = (type) => async (req, res) => {
  try {
    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const validation = await validateTransactionInput({
          req,
          type,
          body: req.body,
          session,
        });
        if (validation.status) return validation;

        const [transaction] = await Transaction.create(
          [
            {
              userId: req.user._id,
              type,
              amountPaise: req.body.amountPaise,
              occurredAt: validation.date,
              accountId: validation.account._id,
              paymentMethodId: validation.method._id,
              category: req.body.category,
              counterparty:
                typeof req.body.counterparty === "string"
                  ? req.body.counterparty.trim()
                  : undefined,
            },
          ],
          { session },
        );
        return { transactionId: transaction._id };
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }

    const transaction = await Transaction.findById(result.transactionId)
      .populate("accountId", "name bankName accountLast4 type isActive")
      .populate("paymentMethodId", "type label last4 isActive");
    return res.status(201).json({
      transaction: serializeTransaction(transaction),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message:
          Object.values(error.errors)[0]?.message ||
          "Invalid transaction data",
      });
    }
    return sendFinancialError(res, error, `Create ${type}`);
  }
};

const listTransactions = (type) => async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit || "10", 10), 1),
      100,
    );
    const search = typeof req.query.search === "string"
      ? req.query.search.trim()
      : "";
    const sortBy =
      req.query.sortBy === "amountPaise"
        ? "amountPaise"
        : req.query.sortBy === "category"
          ? "category"
          : "occurredAt";
    const sortOrder =
      req.query.sortOrder === "ASC" ? 1 : -1;

    const filter = {
      userId: req.user._id,
      type,
    };
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { category: { $regex: escaped, $options: "i" } },
        { counterparty: { $regex: escaped, $options: "i" } },
      ];
    }

    const total = await Transaction.countDocuments(filter);
    const transactions = await Transaction.find(filter)
      .populate("accountId", "name bankName accountLast4 type isActive")
      .populate("paymentMethodId", "type label last4 isActive")
      .sort({ [sortBy]: sortOrder, createdAt: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit);

    return res.json({
      items: transactions,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(Math.ceil(total / limit), 1),
      },
    });
  } catch (error) {
    console.error(`List ${type} error:`, error);
    return res.status(500).json({ message: "Server error" });
  }
};

const getTransaction = (type) => async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Transaction not found" });
    }
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      userId: req.user._id,
      type,
    })
      .populate("accountId", "name bankName accountLast4 type isActive")
      .populate("paymentMethodId", "type label last4 isActive");

    if (!transaction) {
      return res.status(404).json({ message: "Transaction not found" });
    }
    return res.json({ transaction });
  } catch (error) {
    console.error(`Get ${type} error:`, error);
    return res.status(500).json({ message: "Server error" });
  }
};

const updateTransaction = (type) => async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Transaction not found" });
    }

    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const existing = await Transaction.findOne({
          _id: req.params.id,
          userId: req.user._id,
          type,
        }).session(session);
        if (!existing) {
          return { status: 404, message: "Transaction not found" };
        }

        const existingAccount = await Account.findOne({
          _id: existing.accountId,
          userId: req.user._id,
        }).session(session);
        const existingMethod = await PaymentMethod.findOne({
          _id: existing.paymentMethodId,
          userId: req.user._id,
        }).session(session);
        if (
          (existingAccount && !existingAccount.isActive) ||
          (existingMethod && !existingMethod.isActive)
        ) {
          return {
            status: 400,
            message:
              "Transactions involving inactive accounts or payment methods cannot be edited",
          };
        }

        const validation = await validateTransactionInput({
          req,
          type,
          body: req.body,
          session,
        });
        if (validation.status) return validation;

        if (type === "expense") {
          if (existingMethod?.type === "credit_card") {
            const oldDue =
              await getCardOutstandingDueWithTransactions(existingMethod, session);
            if (oldDue - existing.amountPaise < 0) {
              return {
                status: 400,
                message: "This change would make the credit-card due negative",
              };
            }
          }
          if (validation.method.type === "credit_card") {
            const targetDue =
              await getCardOutstandingDueWithTransactions(validation.method, session);
            const sameCard =
              existingMethod?._id.toString() ===
              validation.method._id.toString();
            const resultingDue = sameCard
              ? targetDue - existing.amountPaise + req.body.amountPaise
              : targetDue + req.body.amountPaise;
            if (resultingDue < 0) {
              return {
                status: 400,
                message: "This change would make the credit-card due negative",
              };
            }
          }
        }

        existing.amountPaise = req.body.amountPaise;
        existing.occurredAt = validation.date;
        existing.accountId = validation.account._id;
        existing.paymentMethodId = validation.method._id;
        existing.category = req.body.category;
        existing.counterparty =
          typeof req.body.counterparty === "string"
            ? req.body.counterparty.trim()
            : undefined;

        await existing.save({ session });
        return { transactionId: existing._id };
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    const updated = await Transaction.findById(result.transactionId)
      .populate("accountId", "name bankName accountLast4 type isActive")
      .populate("paymentMethodId", "type label last4 isActive");
    return res.json({ transaction: updated });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message:
          Object.values(error.errors)[0]?.message ||
          "Invalid transaction data",
      });
    }
    return sendFinancialError(res, error, `Update ${type}`);
  }
};

const deleteTransaction = (type) => async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Transaction not found" });
    }

    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const existing = await Transaction.findOne({
          _id: req.params.id,
          userId: req.user._id,
          type,
        }).session(session);
        if (!existing) {
          return { status: 404, message: "Transaction not found" };
        }

        const account = await Account.findOne({
          _id: existing.accountId,
          userId: req.user._id,
        }).session(session);
        const method = await PaymentMethod.findOne({
          _id: existing.paymentMethodId,
          userId: req.user._id,
        }).session(session);
        if ((account && !account.isActive) || (method && !method.isActive)) {
          return {
            status: 400,
            message:
              "Transactions involving inactive accounts or payment methods cannot be deleted",
          };
        }

        if (type === "expense" && method?.type === "credit_card") {
          const due = await getCardOutstandingDueWithTransactions(method, session);
          if (due - existing.amountPaise < 0) {
            return {
              status: 400,
              message:
                "Deleting this expense would make the credit-card due negative",
            };
          }
        }

        await Transaction.deleteOne({ _id: existing._id }, { session });
        return {};
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    return res.json({ message: `${type} transaction deleted` });
  } catch (error) {
    return sendFinancialError(res, error, `Delete ${type}`);
  }
};

module.exports = {
  createIncome: createTransaction("income"),
  listIncomes: listTransactions("income"),
  getIncome: getTransaction("income"),
  updateIncome: updateTransaction("income"),
  deleteIncome: deleteTransaction("income"),
  createExpense: createTransaction("expense"),
  listExpenses: listTransactions("expense"),
  getExpense: getTransaction("expense"),
  updateExpense: updateTransaction("expense"),
  deleteExpense: deleteTransaction("expense"),
};
