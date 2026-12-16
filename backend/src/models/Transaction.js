const mongoose = require("mongoose");
const {
  TRANSACTION_TYPE_VALUES,
  TRANSACTION_TYPES,
} = require("../constants/transactionTypes.js");
const DEPOSIT_SOURCES = ["friend", "cash_deposit", "unknown"];
const {
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
} = require("../constants/categories.js");

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    type: {
      type: String,
      enum: TRANSACTION_TYPE_VALUES,
      required: true,
      immutable: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      validate: {
        validator: (value) => Number.isInteger(value) && value >= 1,
        message: "amountPaise must be a positive integer number of paise.",
      },
    },
    occurredAt: {
      type: Date,
      required: true,
    },
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
    },
    toAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
    },
    fromAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
    },
    paymentMethodId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PaymentMethod",
    },
    creditCardId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PaymentMethod",
    },
    category: {
      type: String,
    },
    counterparty: {
      type: String,
      trim: true,
      maxlength: [100, "counterparty must be 100 characters or fewer."],
    },
    borrowingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
    },
    depositSource: {
      type: String,
      enum: DEPOSIT_SOURCES,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "notes must be 500 characters or fewer."],
    },
  },
  { timestamps: true },
);

transactionSchema.pre("validate", async function () {
  if (this.type === TRANSACTION_TYPES.INCOME) {
    if (
      typeof this.category !== "string" ||
      !INCOME_CATEGORIES.includes(this.category)
    ) {
      this.invalidate("category", "Select a valid income category.");
    }
  } else if (this.type === TRANSACTION_TYPES.EXPENSE) {
    if (
      typeof this.category !== "string" ||
      !EXPENSE_CATEGORIES.includes(this.category)
    ) {
      this.invalidate("category", "Select a valid expense category.");
    }
  } else if (this.type === TRANSACTION_TYPES.BORROWING) {
    if (
      typeof this.counterparty !== "string" ||
      !this.counterparty.trim()
    ) {
      this.invalidate("counterparty", "Lender name is required for borrowing.");
    }
  } else if (this.type === TRANSACTION_TYPES.REPAYMENT) {
    if (!this.borrowingId) {
      this.invalidate("borrowingId", "Borrowing is required for repayment.");
    }
  } else if (this.type === TRANSACTION_TYPES.CARD_PAYMENT) {
    if (!this.creditCardId) {
      this.invalidate("creditCardId", "Credit card is required for a card payment.");
    }
  } else if (this.type === TRANSACTION_TYPES.TRANSFER) {
    if (!this.toAccountId) {
      this.invalidate("toAccountId", "Destination account is required for a transfer.");
    }
    if (
      this.toAccountId &&
      this.accountId?.toString() === this.toAccountId.toString()
    ) {
      this.invalidate("toAccountId", "Source and destination accounts must differ.");
    }
  } else if (this.type === TRANSACTION_TYPES.DEPOSIT) {
    if (!this.depositSource) {
      this.invalidate("depositSource", "Deposit source is required.");
    }
    if (
      this.depositSource === "cash_deposit" &&
      !this.fromAccountId
    ) {
      this.invalidate("fromAccountId", "Cash account is required for a cash deposit.");
    }
    if (
      this.depositSource !== "cash_deposit" &&
      this.fromAccountId
    ) {
      this.invalidate("fromAccountId", "A source account is only valid for a cash deposit.");
    }
  }

  if (
    ![
      TRANSACTION_TYPES.INCOME,
      TRANSACTION_TYPES.EXPENSE,
    ].includes(this.type) &&
    this.category !== undefined &&
    this.category !== null
  ) {
    this.invalidate("category", "category is only valid for income and expense.");
  }

  if (
    this.type !== TRANSACTION_TYPES.TRANSFER &&
    this.toAccountId
  ) {
    this.invalidate("toAccountId", "toAccountId is only valid for transfers.");
  }
  if (
    this.type !== TRANSACTION_TYPES.DEPOSIT &&
    this.fromAccountId
  ) {
    this.invalidate("fromAccountId", "fromAccountId is only valid for cash deposits.");
  }
  if (
    this.type !== TRANSACTION_TYPES.DEPOSIT &&
    this.depositSource
  ) {
    this.invalidate("depositSource", "depositSource is only valid for deposits.");
  }
  if (
    this.type !== TRANSACTION_TYPES.REPAYMENT &&
    this.borrowingId
  ) {
    this.invalidate("borrowingId", "borrowingId is only valid for repayments.");
  }

  if (
    this.type !== TRANSACTION_TYPES.CARD_PAYMENT &&
    this.creditCardId
  ) {
    this.invalidate("creditCardId", "creditCardId is only valid for card payments.");
  }

  // Income endpoints enforce the calendar-date rule in the request's offset.
  if (
    this.type !== TRANSACTION_TYPES.INCOME &&
    this.type !== TRANSACTION_TYPES.EXPENSE
  ) {
    if (this.paymentMethodId) {
      this.invalidate("paymentMethodId", "paymentMethodId is only valid for income and expense.");
    }
  } else if (!this.paymentMethodId) {
    this.invalidate("paymentMethodId", "paymentMethodId is required for income and expense.");
  }

  if (
    this.type !== TRANSACTION_TYPES.INCOME &&
    this.occurredAt &&
    this.occurredAt.getTime() > Date.now()
  ) {
    this.invalidate("occurredAt", "Future-dated transactions are not allowed.");
  }
});

transactionSchema.index({ userId: 1, occurredAt: -1, _id: -1 });
transactionSchema.index({
  userId: 1,
  occurredAt: -1,
  createdAt: -1,
  _id: -1,
});
transactionSchema.index({ userId: 1, type: 1, occurredAt: -1 });
transactionSchema.index(
  { userId: 1, type: 1, paymentMethodId: 1 },
  { partialFilterExpression: { paymentMethodId: { $exists: true } } },
);
transactionSchema.index(
  { userId: 1, type: 1, creditCardId: 1 },
  { partialFilterExpression: { creditCardId: { $exists: true } } },
);
transactionSchema.index({ userId: 1, accountId: 1, occurredAt: -1 });
transactionSchema.index(
  { userId: 1, toAccountId: 1, occurredAt: -1 },
  { partialFilterExpression: { toAccountId: { $exists: true } } },
);
transactionSchema.index(
  { userId: 1, fromAccountId: 1, occurredAt: -1 },
  { partialFilterExpression: { fromAccountId: { $exists: true } } },
);

const Transaction = mongoose.model("Transaction", transactionSchema);

module.exports = Transaction;
