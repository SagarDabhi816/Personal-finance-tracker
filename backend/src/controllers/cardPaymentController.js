const mongoose = require("mongoose");
const Account = require("../models/Account.js");
const PaymentMethod = require("../models/PaymentMethod.js");
const Transaction = require("../models/Transaction.js");
const {
  getCardOutstandingDueWithTransactions,
} = require("../services/financialService.js");
const {
  withFinancialTransaction,
  sendFinancialError,
} = require("../utils/financialTransaction.js");

const isValidObjectId = (value) => mongoose.isValidObjectId(value);

const populatePayment = (query) =>
  query.populate([
    {
      path: "accountId",
      select: "name bankName accountLast4 type isActive",
    },
    {
      path: "creditCardId",
      select: "type label last4 isActive accountId",
      populate: {
        path: "accountId",
        select: "name bankName accountLast4 type isActive",
      },
    },
  ]);

const validatePaymentInput = async ({ req, body, session }) => {
  if (
    typeof body.amountPaise !== "number" ||
    !Number.isInteger(body.amountPaise) ||
    body.amountPaise < 1
  ) {
    return {
      status: 400,
      message: "Amount must be a positive integer number of paise",
    };
  }
  if (!body.occurredAt) {
    return { status: 400, message: "Date and time are required" };
  }

  const date = new Date(body.occurredAt);
  if (Number.isNaN(date.getTime())) {
    return { status: 400, message: "Enter a valid date and time" };
  }
  if (date.getTime() > Date.now()) {
    return { status: 400, message: "Future-dated transactions are not allowed" };
  }
  if (!isValidObjectId(body.accountId)) {
    return { status: 404, message: "Paying account not found" };
  }
  if (!isValidObjectId(body.creditCardId)) {
    return { status: 404, message: "Credit card not found" };
  }

  const account = await Account.findOne({
    _id: body.accountId,
    userId: req.user._id,
  }).session(session);
  if (!account) {
    return { status: 404, message: "Paying account not found" };
  }
  if (!account.isActive) {
    return {
      status: 400,
      message: "Inactive accounts cannot be used for card payments",
    };
  }

  const card = await PaymentMethod.findOne({
    _id: body.creditCardId,
    userId: req.user._id,
    type: "credit_card",
  }).session(session);
  if (!card) {
    return { status: 404, message: "Credit card not found" };
  }
  if (!card.isActive) {
    return {
      status: 400,
      message: "Inactive credit cards cannot be used for card payments",
    };
  }
  const cardAccount = await Account.findOne({
    _id: card.accountId,
    userId: req.user._id,
  }).session(session);
  if (!cardAccount) {
    return { status: 404, message: "Credit card parent account not found" };
  }
  if (!cardAccount.isActive) {
    return {
      status: 400,
      message: "Credit cards under inactive accounts cannot be paid",
    };
  }

  return { account, card, date };
};

const validateAvailableDue = async ({
  card,
  amountPaise,
  existing,
  session,
}) => {
  const duePaise = await getCardOutstandingDueWithTransactions(card, session);
  const sameCard =
    existing?.creditCardId?.toString() === card._id.toString();
  const availableDuePaise =
    duePaise + (sameCard ? existing.amountPaise : 0);

  if (amountPaise > availableDuePaise) {
    return {
      status: 400,
      message: "Card payment cannot exceed the outstanding due",
    };
  }
  return {};
};

const createCardPayment = async (req, res) => {
  try {
    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const validation = await validatePaymentInput({
          req,
          body: req.body,
          session,
        });
        if (validation.status) return validation;
        const dueValidation = await validateAvailableDue({
          card: validation.card,
          amountPaise: req.body.amountPaise,
          session,
        });
        if (dueValidation.status) return dueValidation;

        const [payment] = await Transaction.create(
          [
            {
              userId: req.user._id,
              type: "card_payment",
              amountPaise: req.body.amountPaise,
              occurredAt: validation.date,
              accountId: validation.account._id,
              creditCardId: validation.card._id,
            },
          ],
          { session },
        );
        return { transactionId: payment._id };
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    const payment = await Transaction.findById(result.transactionId);
    await populatePayment(payment);

    return res.status(201).json({ transaction: payment });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: Object.values(error.errors)[0]?.message || "Invalid card payment",
      });
    }
    return sendFinancialError(res, error, "Create card payment");
  }
};

const listCardPayments = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || "10", 10), 1), 100);
    const sortBy =
      req.query.sortBy === "amountPaise" ? "amountPaise" : "occurredAt";
    const sortOrder = req.query.sortOrder === "ASC" ? 1 : -1;
    const filter = { userId: req.user._id, type: "card_payment" };
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const [accounts, cards] = await Promise.all([
        Account.find({
          userId: req.user._id,
          $or: [
            { name: { $regex: escaped, $options: "i" } },
            { bankName: { $regex: escaped, $options: "i" } },
            { accountLast4: { $regex: escaped, $options: "i" } },
          ],
        })
          .select("_id")
          .lean(),
        PaymentMethod.find({
          userId: req.user._id,
          type: "credit_card",
          $or: [
            { label: { $regex: escaped, $options: "i" } },
            { last4: { $regex: escaped, $options: "i" } },
          ],
        })
          .select("_id")
          .lean(),
      ]);
      filter.$or = [
        { accountId: { $in: accounts.map((account) => account._id) } },
        { creditCardId: { $in: cards.map((card) => card._id) } },
      ];
    }

    const total = await Transaction.countDocuments(filter);
    const items = await populatePayment(
      Transaction.find(filter)
        .sort({ [sortBy]: sortOrder, createdAt: sortOrder })
        .skip((page - 1) * limit)
        .limit(limit),
    );

    return res.json({
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(Math.ceil(total / limit), 1),
      },
    });
  } catch (error) {
    console.error("List card payments error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const getCardPayment = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Card payment not found" });
    }
    const payment = await populatePayment(
      Transaction.findOne({
        _id: req.params.id,
        userId: req.user._id,
        type: "card_payment",
      }),
    );
    if (!payment) {
      return res.status(404).json({ message: "Card payment not found" });
    }
    return res.json({ transaction: payment });
  } catch (error) {
    console.error("Get card payment error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const updateCardPayment = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Card payment not found" });
    }
    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const payment = await Transaction.findOne({
          _id: req.params.id,
          userId: req.user._id,
          type: "card_payment",
        }).session(session);
        if (!payment) {
          return { status: 404, message: "Card payment not found" };
        }

        const existingAccount = await Account.findOne({
          _id: payment.accountId,
          userId: req.user._id,
        }).session(session);
        const existingCard = await PaymentMethod.findOne({
          _id: payment.creditCardId,
          userId: req.user._id,
          type: "credit_card",
        }).session(session);
        if (!existingAccount || !existingCard) {
          return {
            status: 404,
            message: "Card payment records not found",
          };
        }
        const existingCardAccount = await Account.findOne({
          _id: existingCard.accountId,
          userId: req.user._id,
        }).session(session);
        if (
          !existingAccount.isActive ||
          !existingCard.isActive ||
          !existingCardAccount?.isActive
        ) {
          return {
            status: 400,
            message:
              "Card payments involving inactive accounts or cards cannot be edited",
          };
        }

        const validation = await validatePaymentInput({
          req,
          body: req.body,
          session,
        });
        if (validation.status) return validation;
        const dueValidation = await validateAvailableDue({
          card: validation.card,
          amountPaise: req.body.amountPaise,
          existing: payment,
          session,
        });
        if (dueValidation.status) return dueValidation;

        payment.amountPaise = req.body.amountPaise;
        payment.occurredAt = validation.date;
        payment.accountId = validation.account._id;
        payment.creditCardId = validation.card._id;
        await payment.save({ session });
        return { transactionId: payment._id };
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    const payment = await Transaction.findById(result.transactionId);
    await populatePayment(payment);
    return res.json({ transaction: payment });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: Object.values(error.errors)[0]?.message || "Invalid card payment",
      });
    }
    return sendFinancialError(res, error, "Update card payment");
  }
};

const deleteCardPayment = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Card payment not found" });
    }
    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const payment = await Transaction.findOne({
          _id: req.params.id,
          userId: req.user._id,
          type: "card_payment",
        }).session(session);
        if (!payment) {
          return { status: 404, message: "Card payment not found" };
        }

        const account = await Account.findOne({
          _id: payment.accountId,
          userId: req.user._id,
        }).session(session);
        const card = await PaymentMethod.findOne({
          _id: payment.creditCardId,
          userId: req.user._id,
          type: "credit_card",
        }).session(session);
        const cardAccount = card
          ? await Account.findOne({
              _id: card.accountId,
              userId: req.user._id,
            }).session(session)
          : null;
        if (!account || !card || !cardAccount) {
          return {
            status: 404,
            message: "Card payment records not found",
          };
        }
        if (!account.isActive || !card.isActive || !cardAccount.isActive) {
          return {
            status: 400,
            message:
              "Card payments involving inactive accounts or cards cannot be deleted",
          };
        }
        await Transaction.deleteOne(
          { _id: payment._id, userId: req.user._id },
          { session },
        );
        return {};
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    return res.json({ message: "Card payment deleted" });
  } catch (error) {
    return sendFinancialError(res, error, "Delete card payment");
  }
};

module.exports = {
  createCardPayment,
  listCardPayments,
  getCardPayment,
  updateCardPayment,
  deleteCardPayment,
};
