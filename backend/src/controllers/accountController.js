const mongoose = require("mongoose");
const Account = require("../models/Account.js");
const PaymentMethod = require("../models/PaymentMethod.js");
const {
  getAccountFinancials,
  getAccountBorrowingOutstandingPaise,
  getCardOutstandingDueWithTransactions,
} = require("../services/financialService.js");
const {
  reconcileBankPaymentMethods,
  reconcileUserPaymentMethods,
} = require("../services/paymentMethodService.js");
const {
  withFinancialTransaction,
  sendFinancialError,
} = require("../utils/financialTransaction.js");

const isValidObjectId = (value) => mongoose.isValidObjectId(value);

const sendDuplicateError = (res) => {
  return res.status(400).json({
    message: "An account with this bank name and last four digits already exists",
  });
};

const formatRupees = (paise) => {
  const rupees = (paise / 100).toFixed(2);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(Number(rupees));
};

const serializeAccount = async (account) => {
  const financials = await getAccountFinancials(account);
  return {
    ...account.toObject(),
    ...financials,
  };
};

const serializePaymentMethod = async (method) => {
  const result = method.toObject();
  if (method.type === "credit_card") {
    result.outstandingDuePaise =
      await getCardOutstandingDueWithTransactions(method);
  }
  return result;
};

const createAccount = async (req, res) => {
  try {
    const {
      type,
      name,
      bankName,
      accountLast4,
      ownerName,
      openingBalancePaise,
    } = req.body;

    if (
      typeof openingBalancePaise !== "number" ||
      !Number.isInteger(openingBalancePaise) ||
      openingBalancePaise < 0
    ) {
      return res.status(400).json({
        message: "Opening balance must be a non-negative integer number of paise",
      });
    }
    if (type !== "bank" && (typeof name !== "string" || !name.trim())) {
      return res.status(400).json({
        message: "Account name is required",
      });
    }
    if (
      typeof name === "string" &&
      name.trim().length > 100
    ) {
      return res.status(400).json({
        message: "Account name must be 100 characters or fewer",
      });
    }
    if (
      typeof bankName === "string" &&
      bankName.trim().length > 100
    ) {
      return res.status(400).json({
        message: "Bank name must be 100 characters or fewer",
      });
    }
    if (
      typeof ownerName === "string" &&
      ownerName.trim().length > 100
    ) {
      return res.status(400).json({
        message: "Owner name must be 100 characters or fewer",
      });
    }

    const account = new Account({
      userId: req.user._id,
      type,
      name: type === "bank" ? undefined : name,
      bankName,
      accountLast4,
      ownerName:
        typeof ownerName === "string" && ownerName.trim()
          ? ownerName.trim()
          : undefined,
      openingBalancePaise,
    });

    await account.validate();
    await account.save();

    if (type === "cash" || type === "bank") {
      try {
        await PaymentMethod.create({
          userId: req.user._id,
          accountId: account._id,
          type: type === "cash" ? "cash" : "netbanking",
          label: type === "cash" ? "Cash" : "Netbanking",
          isActive: true,
        });
      } catch (error) {
        console.error("Create automatic payment method error:", error);
        try {
          await PaymentMethod.deleteMany({
            userId: req.user._id,
            accountId: account._id,
          });
          await Account.deleteOne({ _id: account._id });
        } catch (cleanupError) {
          console.error("Roll back account creation error:", cleanupError);
          return res.status(500).json({
            message: "Unable to create the account payment method or roll back the account",
          });
        }
        return res.status(500).json({
          message: "Unable to create the account payment method; account creation was rolled back",
        });
      }
    }

    return res.status(201).json({
      account: await serializeAccount(account),
    });
  } catch (error) {
    if (error.code === 11000) {
      return sendDuplicateError(res);
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: Object.values(error.errors)[0]?.message || "Invalid account data",
      });
    }

    console.error("Create account error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const listAccounts = async (req, res) => {
  try {
    await reconcileUserPaymentMethods(req.user._id);
    const filter = { userId: req.user._id };

    if (req.query.status === "active") filter.isActive = true;
    if (req.query.status === "inactive") filter.isActive = false;

    const accounts = await Account.find(filter).sort({ createdAt: -1 });
    const items = await Promise.all(accounts.map(serializeAccount));

    return res.json({ items });
  } catch (error) {
    console.error("List accounts error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const getAccount = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Account not found" });
    }

    const account = await Account.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }
    await reconcileBankPaymentMethods(account);

    const methods = await PaymentMethod.find({
      accountId: account._id,
      userId: req.user._id,
    }).sort({ type: 1, label: 1 });

    const serialized = await serializeAccount(account);
    return res.json({
      account: serialized,
      paymentMethods: await Promise.all(methods.map(serializePaymentMethod)),
    });
  } catch (error) {
    console.error("Get account error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const updateAccount = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Account not found" });
    }

    if (
      Object.prototype.hasOwnProperty.call(req.body, "type") ||
      Object.prototype.hasOwnProperty.call(req.body, "openingBalancePaise") ||
      Object.prototype.hasOwnProperty.call(req.body, "isActive")
    ) {
      return res.status(400).json({
        message: "Account type, opening balance and status cannot be changed here",
      });
    }

    const account = await Account.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    const allowed =
      account.type === "bank"
        ? ["ownerName", "bankName", "accountLast4"]
        : ["name", "ownerName"];
    for (const field of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        if (
          field === "ownerName" &&
          (typeof req.body[field] !== "string" || !req.body[field].trim())
        ) {
          account[field] = undefined;
        } else {
          account[field] = req.body[field];
        }
      }
    }

    await account.validate();
    await account.save();

    return res.json({
      account: await serializeAccount(account),
    });
  } catch (error) {
    if (error.code === 11000) {
      return sendDuplicateError(res);
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: Object.values(error.errors)[0]?.message || "Invalid account data",
      });
    }

    console.error("Update account error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const deactivateAccount = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Account not found" });
    }
    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const account = await Account.findOne({
          _id: req.params.id,
          userId: req.user._id,
        }).session(session);
        if (!account) {
          return { status: 404, message: "Account not found" };
        }
        if (!account.isActive) {
          return { status: 400, message: "Account is already inactive" };
        }

        const financials = await getAccountFinancials(account, session);
        if (financials.currentBalancePaise !== 0) {
          return {
            status: 400,
            message: `Account balance must be ₹0 before deactivation. Current balance: ${formatRupees(financials.currentBalancePaise)}.`,
          };
        }
        if (financials.creditCardDuePaise !== 0) {
          return {
            status: 400,
            message: `Credit-card due must be ₹0 before deactivation. Current due: ${formatRupees(financials.creditCardDuePaise)}.`,
          };
        }
        const borrowingOutstandingPaise =
          await getAccountBorrowingOutstandingPaise(account, session);
        if (borrowingOutstandingPaise !== 0) {
          return {
            status: 400,
            message: `Borrowing obligations received into this account must be settled before deactivation. Outstanding: ${formatRupees(borrowingOutstandingPaise)}.`,
          };
        }

        account.isActive = false;
        await account.save({ session });
        return { accountId: account._id };
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    const account = await Account.findById(result.accountId);
    return res.json({
      account: await serializeAccount(account),
    });
  } catch (error) {
    return sendFinancialError(res, error, "Deactivate account");
  }
};

const reactivateAccount = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Account not found" });
    }

    const account = await Account.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    if (account.isActive) {
      return res.status(400).json({ message: "Account is already active" });
    }

    account.isActive = true;
    await account.save();

    return res.json({
      account: await serializeAccount(account),
    });
  } catch (error) {
    console.error("Reactivate account error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  createAccount,
  listAccounts,
  getAccount,
  updateAccount,
  deactivateAccount,
  reactivateAccount,
};
