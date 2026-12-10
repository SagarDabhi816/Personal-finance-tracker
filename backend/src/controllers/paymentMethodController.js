const mongoose = require("mongoose");
const Account = require("../models/Account.js");
const PaymentMethod = require("../models/PaymentMethod.js");
const {
  getCardOutstandingDueWithTransactions,
} = require("../services/financialService.js");
const { reconcileBankPaymentMethods } = require("../services/paymentMethodService.js");
const {
  withFinancialTransaction,
  sendFinancialError,
} = require("../utils/financialTransaction.js");

const isValidObjectId = (value) => mongoose.isValidObjectId(value);

const serializeMethod = async (method) => {
  const result = method.toObject();
  if (method.type === "credit_card") {
    result.outstandingDuePaise =
      await getCardOutstandingDueWithTransactions(method);
  }
  return result;
};

const formatRupees = (paise) => {
  const rupees = (paise / 100).toFixed(2);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(Number(rupees));
};

const findOwnedAccount = (accountId, userId) => {
  if (!isValidObjectId(accountId)) return null;
  return Account.findOne({ _id: accountId, userId });
};

const createPaymentMethod = async (req, res) => {
  try {
    const { accountId, type, label, last4, openingDuePaise } = req.body;
    if (typeof label === "string" && label.length > 100) {
      return res.status(400).json({
        message: "Label must be 100 characters or fewer",
      });
    }
    if (type === "netbanking") {
      return res.status(400).json({
        message: "Netbanking is created automatically for bank accounts",
      });
    }

    let normalizedOpeningDuePaise = 0;
    if (type === "credit_card") {
      if (
        openingDuePaise !== undefined &&
        openingDuePaise !== null &&
        openingDuePaise !== ""
      ) {
        if (
          typeof openingDuePaise !== "number" ||
          !Number.isInteger(openingDuePaise) ||
          openingDuePaise < 0
        ) {
          return res.status(400).json({
            message: "Opening due must be a non-negative integer number of paise",
          });
        }
        normalizedOpeningDuePaise = openingDuePaise;
      }
    } else if (
      openingDuePaise !== undefined &&
      openingDuePaise !== null &&
      openingDuePaise !== ""
    ) {
      return res.status(400).json({
        message: "Opening due is allowed only for credit cards",
      });
    }

    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const account = isValidObjectId(accountId)
          ? await Account.findOne({
              _id: accountId,
              userId: req.user._id,
            }).session(session)
          : null;
        if (!account) return { status: 404, message: "Account not found" };
        if (!account.isActive) {
          return {
            status: 400,
            message: "Inactive accounts cannot receive new payment methods",
          };
        }
        if (account.type === "other") {
          return {
            status: 400,
            message: "Other accounts cannot have linked payment methods",
          };
        }
        if (account.type === "cash") {
          return {
            status: 400,
            message:
              "Cash accounts have an automatic Cash method and cannot be added manually",
          };
        }

        await reconcileBankPaymentMethods(account, session);

        const existingMethod = await PaymentMethod.findOne({
          accountId: account._id,
          type,
        }).session(session);
        if (existingMethod) {
          return {
            status: 400,
            message: `A ${type.replace("_", " ")} method already exists for this account`,
          };
        }

        if (type === "debit_card" && (!last4 || !/^\d{4}$/.test(last4))) {
          return {
            status: 400,
            message: "Debit Card last 4 digits must contain exactly 4 digits",
          };
        }
        if (type === "credit_card" && (!last4 || !/^\d{4}$/.test(last4))) {
          return {
            status: 400,
            message: "Credit Card last 4 digits must contain exactly 4 digits",
          };
        }

        const defaultLabels = {
          upi: "UPI",
          debit_card: "Debit Card",
          credit_card: "Credit Card",
          bank_transfer: "Bank Transfer",
          netbanking: "Netbanking",
        };
        const method = new PaymentMethod({
          userId: req.user._id,
          accountId: account._id,
          type,
          label:
            type === "debit_card"
              ? "Debit Card"
              : typeof label === "string" && label.trim()
                ? label.trim()
                : defaultLabels[type] || "",
          last4,
          openingDuePaise:
            type === "credit_card" ? normalizedOpeningDuePaise : undefined,
        });
        await method.validate();
        await method.save({ session });
        return { methodId: method._id };
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    const method = await PaymentMethod.findById(result.methodId);
    return res.status(201).json({
      paymentMethod: await serializeMethod(method),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "A payment method with this type and label already exists for the account",
      });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: Object.values(error.errors)[0]?.message || "Invalid payment method data",
      });
    }
    return sendFinancialError(res, error, "Create payment method");
  }
};

const listPaymentMethods = async (req, res) => {
  try {
    const filter = { userId: req.user._id };

    if (req.query.accountId) {
      const account = await findOwnedAccount(req.query.accountId, req.user._id);
      if (!account) {
        return res.status(404).json({ message: "Account not found" });
      }
      await reconcileBankPaymentMethods(account);
      filter.accountId = account._id;
    }
    if (req.query.isActive === "true") filter.isActive = true;
    if (req.query.isActive === "false") filter.isActive = false;

    const methods = await PaymentMethod.find(filter).sort({ type: 1, label: 1 });
    return res.json({
      items: await Promise.all(methods.map(serializeMethod)),
    });
  } catch (error) {
    console.error("List payment methods error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const getPaymentMethod = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Payment method not found" });
    }

    const method = await PaymentMethod.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!method) {
      return res.status(404).json({ message: "Payment method not found" });
    }

    return res.json({ paymentMethod: await serializeMethod(method) });
  } catch (error) {
    console.error("Get payment method error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const updatePaymentMethod = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Payment method not found" });
    }

    if (
      Object.prototype.hasOwnProperty.call(req.body, "accountId") ||
      Object.prototype.hasOwnProperty.call(req.body, "type") ||
      Object.prototype.hasOwnProperty.call(req.body, "openingDuePaise") ||
      Object.prototype.hasOwnProperty.call(req.body, "isActive")
    ) {
      return res.status(400).json({
        message: "Account, type, opening due and status cannot be changed here",
      });
    }

    const method = await PaymentMethod.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!method) {
      return res.status(404).json({ message: "Payment method not found" });
    }
    if (method.type === "cash") {
      return res.status(400).json({
        message: "The automatic Cash method cannot be edited",
      });
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "label")) {
      method.label = req.body.label;
    }
    if (Object.prototype.hasOwnProperty.call(req.body, "last4")) {
      method.last4 = req.body.last4;
    }

    await method.validate();
    await method.save();

    return res.json({ paymentMethod: await serializeMethod(method) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "A payment method with this type and label already exists for the account",
      });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: Object.values(error.errors)[0]?.message || "Invalid payment method data",
      });
    }
    console.error("Update payment method error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const deactivatePaymentMethod = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Payment method not found" });
    }

    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const method = await PaymentMethod.findOne({
          _id: req.params.id,
          userId: req.user._id,
        }).session(session);
        if (!method) {
          return { status: 404, message: "Payment method not found" };
        }
        if (method.type === "cash") {
          return {
            status: 400,
            message:
              "The automatic Cash method cannot be deactivated independently",
          };
        }
        if (!method.isActive) {
          return {
            status: 400,
            message: "Payment method is already inactive",
          };
        }
        const duePaise =
          method.type === "credit_card"
            ? await getCardOutstandingDueWithTransactions(method, session)
            : 0;
        if (method.type === "credit_card" && duePaise > 0) {
          return {
            status: 400,
            message: `Credit-card due must be ₹0 before deactivation. Current due: ${formatRupees(duePaise)}.`,
          };
        }

        method.isActive = false;
        await method.save({ session });
        return { methodId: method._id };
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    const method = await PaymentMethod.findById(result.methodId);
    return res.json({ paymentMethod: await serializeMethod(method) });
  } catch (error) {
    return sendFinancialError(res, error, "Deactivate payment method");
  }
};

const reactivatePaymentMethod = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Payment method not found" });
    }

    const method = await PaymentMethod.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!method) {
      return res.status(404).json({ message: "Payment method not found" });
    }
    const account = await Account.findOne({
      _id: method.accountId,
      userId: req.user._id,
    });
    if (!account) {
      return res.status(404).json({ message: "Parent account not found" });
    }
    if (!account.isActive) {
      return res.status(400).json({
        message: "Payment methods cannot be reactivated while the parent account is inactive",
      });
    }
    if (method.type === "cash") {
      return res.status(400).json({
        message: "The automatic Cash method cannot be reactivated independently",
      });
    }
    if (method.isActive) {
      return res.status(400).json({ message: "Payment method is already active" });
    }

    method.isActive = true;
    await method.save();

    return res.json({ paymentMethod: await serializeMethod(method) });
  } catch (error) {
    console.error("Reactivate payment method error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  createPaymentMethod,
  listPaymentMethods,
  getPaymentMethod,
  updatePaymentMethod,
  deactivatePaymentMethod,
  reactivatePaymentMethod,
};
