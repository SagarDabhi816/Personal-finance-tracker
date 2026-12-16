const mongoose = require("mongoose");
const Account = require("../models/Account.js");
const Transaction = require("../models/Transaction.js");
const PaymentMethod = require("../models/PaymentMethod.js");
const {
  getDashboardAccountBalanceDeltasPaise,
  getDashboardCardTotalsPaise,
  getDashboardOutstandingLiabilityPaise,
} = require("../services/financialService.js");
const {
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
} = require("../constants/categories.js");

const isValidObjectId = (value) => mongoose.isValidObjectId(value);
const TRANSACTION_TYPES = [
  "income",
  "expense",
  "borrowing",
  "repayment",
  "transfer",
  "card_payment",
  "deposit",
];
const HISTORY_SORT_FIELDS = ["occurredAt", "amountPaise", "type"];
const ISO_INSTANT =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

const parseInstant = (value) => {
  if (typeof value !== "string" || !ISO_INSTANT.test(value)) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const parseDateRange = (fromValue, toValue, { required = false } = {}) => {
  const from = fromValue === undefined ? null : parseInstant(fromValue);
  const to = toValue === undefined ? null : parseInstant(toValue);
  if (
    (fromValue !== undefined && !from) ||
    (toValue !== undefined && !to) ||
    (required && (!from || !to)) ||
    (from && to && from >= to)
  ) {
    return null;
  }
  return { from, to };
};

const summary = async (req, res) => {
  try {
    if (req.query.month !== undefined) {
      return res.status(400).json({
        message: "Use from and to ISO timestamps for dashboard periods.",
      });
    }
    const hasRange =
      req.query.from !== undefined || req.query.to !== undefined;
    const range = hasRange
      ? parseDateRange(req.query.from, req.query.to, { required: true })
      : { from: null, to: null };
    if (!range) {
      return res.status(400).json({
        message: "Provide a valid ISO timestamp range where from is before to.",
      });
    }

    const transactionFilter = {
      userId: req.user._id,
      type: { $in: ["income", "expense"] },
    };
    if (range.from || range.to) {
      transactionFilter.occurredAt = {};
      if (range.from) transactionFilter.occurredAt.$gte = range.from;
      if (range.to) transactionFilter.occurredAt.$lt = range.to;
    }

    const [
      accounts,
      cards,
      periodTotals,
      recentTransactions,
    ] = await Promise.all([
      Account.find({ userId: req.user._id }).sort({ createdAt: -1 }),
      PaymentMethod.find({
        userId: req.user._id,
        type: "credit_card",
      })
        .select("label last4 isActive accountId openingDuePaise")
        .populate("accountId", "name bankName accountLast4 type")
        .lean(),
      Transaction.aggregate([
        { $match: transactionFilter },
        {
          $group: {
            _id: "$type",
            totalPaise: { $sum: "$amountPaise" },
          },
        },
      ]),
      Transaction.find({ userId: req.user._id })
        .populate("accountId", "name bankName accountLast4 type")
        .populate("toAccountId", "name bankName accountLast4 type")
        .populate("fromAccountId", "name bankName accountLast4 type")
        .populate("paymentMethodId", "type label last4")
        .populate("creditCardId", "type label last4")
        .populate("borrowingId", "counterparty amountPaise")
        .sort({ occurredAt: -1, createdAt: -1 })
        .limit(5),
    ]);

    const accountIds = accounts.map((account) => account._id);
    const creditCardIds = cards.map((card) => card._id);
    const [balanceDeltas, cardTotals, outstandingLiabilityPaise] =
      await Promise.all([
        getDashboardAccountBalanceDeltasPaise(
          req.user._id,
          accountIds,
          creditCardIds,
        ),
        getDashboardCardTotalsPaise(req.user._id, creditCardIds),
        getDashboardOutstandingLiabilityPaise(req.user._id),
      ]);

    const periodTotalsByType = new Map(
      periodTotals.map((item) => [item._id, item.totalPaise]),
    );
    const incomePaise = periodTotalsByType.get("income") || 0;
    const expensePaise = periodTotalsByType.get("expense") || 0;
    const cardDueByAccount = new Map();
    const creditCards = [];
    let creditCardDuePaise = 0;

    for (const card of cards) {
      const cardTotalsForMethod = cardTotals.get(card._id.toString());
      const outstandingDuePaise =
        (card.openingDuePaise || 0) +
        (cardTotalsForMethod?.expenseDuePaise || 0) -
        (cardTotalsForMethod?.paidDuePaise || 0);
      creditCardDuePaise += outstandingDuePaise;

      const cardAccountId = card.accountId?._id?.toString();
      if (cardAccountId) {
        cardDueByAccount.set(
          cardAccountId,
          (cardDueByAccount.get(cardAccountId) || 0) + outstandingDuePaise,
        );
      }

      creditCards.push({
        _id: card._id,
        label: card.label,
        last4: card.last4,
        isActive: card.isActive,
        account: card.accountId,
        outstandingDuePaise,
      });
    }

    let availableBalancePaise = 0;
    const accountItems = accounts.map((account) => {
      const accountId = account._id.toString();
      const currentBalancePaise =
        account.openingBalancePaise + (balanceDeltas.get(accountId) || 0);
      const financials = {
        currentBalancePaise,
        creditCardDuePaise: cardDueByAccount.get(accountId) || 0,
      };
      availableBalancePaise += currentBalancePaise;
      return {
        ...account.toObject(),
        ...financials,
      };
    });

    return res.json({
      incomePaise,
      expensePaise,
      netIncomePaise: incomePaise - expensePaise,
      availableBalancePaise,
      outstandingLiabilityPaise,
      creditCardDuePaise,
      creditCards,
      accounts: accountItems,
      recentTransactions,
    });
  } catch (error) {
    console.error("Dashboard summary error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const history = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit || "10", 10), 1),
      100,
    );
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";
    const type =
      typeof req.query.type === "string"
        ? req.query.type
        : "";
    const category =
      typeof req.query.category === "string"
        ? req.query.category
        : "";
    const accountId =
      typeof req.query.accountId === "string"
        ? req.query.accountId
        : "";
    const sortBy =
      typeof req.query.sortBy === "string"
        ? req.query.sortBy
        : "occurredAt";
    const sortOrder =
      typeof req.query.sortOrder === "string"
        ? req.query.sortOrder
        : "DESC";
    const range = parseDateRange(req.query.from, req.query.to);

    if (req.query.type !== undefined && !TRANSACTION_TYPES.includes(type)) {
      return res.status(400).json({ message: "Invalid transaction type." });
    }
    if (
      req.query.category !== undefined &&
      ![...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES].includes(category)
    ) {
      return res.status(400).json({ message: "Invalid transaction category." });
    }
    if (
      req.query.accountId !== undefined &&
      (!isValidObjectId(accountId) ||
        !(await Account.exists({ _id: accountId, userId: req.user._id })))
    ) {
      return res.status(404).json({ message: "Account not found" });
    }
    if (!range) {
      return res.status(400).json({
        message: "Provide valid ISO timestamps where from is before to.",
      });
    }
    if (!HISTORY_SORT_FIELDS.includes(sortBy)) {
      return res.status(400).json({ message: "Invalid transaction sort field." });
    }
    if (!["ASC", "DESC"].includes(sortOrder)) {
      return res.status(400).json({ message: "Invalid transaction sort order." });
    }

    const filter = { userId: req.user._id };
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (range.from || range.to) {
      filter.occurredAt = {};
      if (range.from) filter.occurredAt.$gte = range.from;
      if (range.to) filter.occurredAt.$lt = range.to;
    }

    const clauses = [];
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      clauses.push({
        $or: [
          { category: { $regex: escaped, $options: "i" } },
          { counterparty: { $regex: escaped, $options: "i" } },
          { notes: { $regex: escaped, $options: "i" } },
        ],
      });
    }
    if (accountId) {
      const creditCardIds = await PaymentMethod.find({
        userId: req.user._id,
        accountId,
        type: "credit_card",
      }).distinct("_id");
      const relatedAccountFilters = [
        { accountId },
        { toAccountId: accountId },
        { fromAccountId: accountId },
      ];
      if (creditCardIds.length) {
        relatedAccountFilters.push({ creditCardId: { $in: creditCardIds } });
      }
      clauses.push({ $or: relatedAccountFilters });
    }
    if (clauses.length) filter.$and = clauses;

    const sortDirection = sortOrder === "ASC" ? 1 : -1;
    const total = await Transaction.countDocuments(filter);
    const items = await Transaction.find(filter)
      .populate("accountId", "name bankName accountLast4 type")
      .populate("toAccountId", "name bankName accountLast4 type")
      .populate("fromAccountId", "name bankName accountLast4 type")
      .populate("paymentMethodId", "type label last4")
      .populate("creditCardId", "type label last4")
      .populate("borrowingId", "counterparty amountPaise")
      .sort({
        [sortBy]: sortDirection,
        createdAt: sortDirection,
        _id: sortDirection,
      })
      .skip((page - 1) * limit)
      .limit(limit);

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
    console.error("Transaction history error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const detail = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Transaction not found" });
    }
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      userId: req.user._id,
    })
      .populate("accountId", "name bankName accountLast4 type")
      .populate("toAccountId", "name bankName accountLast4 type")
      .populate("fromAccountId", "name bankName accountLast4 type")
      .populate("paymentMethodId", "type label last4")
      .populate("creditCardId", "type label last4")
      .populate("borrowingId", "counterparty amountPaise");
    if (!transaction) {
      return res.status(404).json({ message: "Transaction not found" });
    }
    return res.json({ transaction });
  } catch (error) {
    console.error("Transaction detail error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  summary,
  history,
  detail,
};
