const mongoose = require("mongoose");
const {
  PAYMENT_METHOD_TYPE_VALUES,
  CARD_METHOD_TYPES,
} = require("../constants/paymentMethodTypes.js");

const paymentMethodSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
      immutable: true,
    },
    type: {
      type: String,
      enum: PAYMENT_METHOD_TYPE_VALUES,
      required: true,
      immutable: true,
    },
    label: {
      type: String,
      trim: true,
      maxlength: [100, "label must be 100 characters or fewer."],
    },
    last4: {
      type: String,
      match: [/^\d{4}$/, "last4 must contain exactly 4 digits."],
      validate: {
        validator: function (value) {
          return (
            value === undefined ||
            value === null ||
            value === "" ||
            CARD_METHOD_TYPES.includes(this.type)
          );
        },
        message: "last4 is allowed only for debit_card and credit_card methods.",
      },
    },
    openingDuePaise: {
      type: Number,
      immutable: true,
      default: function () {
        return this.type === "credit_card" ? 0 : undefined;
      },
      validate: {
        validator: function (value) {
          return (
            value === undefined ||
            value === null ||
            (Number.isInteger(value) && value >= 0)
          );
        },
        message: "openingDuePaise must be a non-negative integer number of paise.",
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

paymentMethodSchema.pre("validate", async function () {
  if (
    this.type === "debit_card" &&
    (this.last4 === undefined || this.last4 === null || this.last4 === "")
  ) {
    this.invalidate("last4", "Last 4 digits are required for debit cards.");
  }
  if (
    this.type === "credit_card" &&
    (this.last4 === undefined || this.last4 === null || this.last4 === "")
  ) {
    this.invalidate("last4", "Last 4 digits are required for credit cards.");
  }

  if (
    this.last4 !== undefined &&
    this.last4 !== null &&
    this.last4 !== "" &&
    !CARD_METHOD_TYPES.includes(this.type)
  ) {
    this.invalidate("last4", "last4 is allowed only for debit_card and credit_card methods.");
  }

  if (
    this.type !== "credit_card" &&
    this.openingDuePaise !== undefined &&
    this.openingDuePaise !== null
  ) {
    this.invalidate(
      "openingDuePaise",
      "openingDuePaise is allowed only for credit_card methods.",
    );
  }
});

paymentMethodSchema.index({ userId: 1, accountId: 1 });
paymentMethodSchema.index(
  { accountId: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: {
      type: {
        $in: [
          "cash",
          "upi",
          "debit_card",
          "credit_card",
          "bank_transfer",
          "netbanking",
        ],
      },
    },
  },
);

const PaymentMethod = mongoose.model("PaymentMethod", paymentMethodSchema);

module.exports = PaymentMethod;
