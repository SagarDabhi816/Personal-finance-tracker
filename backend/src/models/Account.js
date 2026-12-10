const mongoose = require("mongoose");
const {
  ACCOUNT_TYPE_VALUES,
  MIN_OPENING_BALANCE_PAISE,
} = require("../constants/accountTypes.js");

const accountSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    type: {
      type: String,
      enum: ACCOUNT_TYPE_VALUES,
      required: true,
      immutable: true,
    },
    name: {
      type: String,
      required: function () {
        return this.type !== "bank";
      },
      trim: true,
      maxlength: [100, "name must be 100 characters or fewer."],
    },
    bankName: {
      type: String,
      required: function () {
        return this.type === "bank";
      },
      trim: true,
      maxlength: [100, "bankName must be 100 characters or fewer."],
      validate: {
        validator: function (value) {
          return this.type === "bank" || value === undefined || value === null || value === "";
        },
        message: "bankName must be absent for non-bank accounts.",
      },
    },
    accountLast4: {
      type: String,
      required: function () {
        return this.type === "bank";
      },
      match: [/^\d{4}$/, "accountLast4 must contain exactly 4 digits."],
      validate: {
        validator: function (value) {
          return this.type === "bank" || value === undefined || value === null || value === "";
        },
        message: "accountLast4 must be absent for non-bank accounts.",
      },
    },
    ownerName: {
      type: String,
      trim: true,
      maxlength: [100, "ownerName must be 100 characters or fewer."],
      validate: {
        validator: function (value) {
          return this.type === "bank" || value === undefined || value === null || value === "";
        },
        message: "ownerName must be absent for non-bank accounts.",
      },
    },
    openingBalancePaise: {
      type: Number,
      required: true,
      immutable: true,
      validate: {
        validator: function (value) {
          return (
            Number.isInteger(value) &&
            value >= MIN_OPENING_BALANCE_PAISE
          );
        },
        message: "openingBalancePaise must be a non-negative integer number of paise.",
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

accountSchema.pre("validate", async function () {
  if (this.type === "bank") return;

  if (this.bankName !== undefined && this.bankName !== null && this.bankName !== "") {
    this.invalidate("bankName", "bankName must be absent for non-bank accounts.");
  }
  if (
    this.accountLast4 !== undefined &&
    this.accountLast4 !== null &&
    this.accountLast4 !== ""
  ) {
    this.invalidate("accountLast4", "accountLast4 must be absent for non-bank accounts.");
  }
  if (this.ownerName !== undefined && this.ownerName !== null && this.ownerName !== "") {
    this.invalidate("ownerName", "ownerName must be absent for non-bank accounts.");
  }
});

accountSchema.index(
  { userId: 1, isActive: 1 },
);
accountSchema.index(
  { userId: 1, bankName: 1, accountLast4: 1 },
  {
    unique: true,
    partialFilterExpression: { type: "bank" },
    collation: { locale: "en", strength: 2 },
  },
);
// Duplicate checks must rely on this unique index (E11000), or use the same collation.

const Account = mongoose.model("Account", accountSchema);

module.exports = Account;
