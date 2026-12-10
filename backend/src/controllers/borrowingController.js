const mongoose = require("mongoose");
const Transaction = require("../models/Transaction.js");
const Account = require("../models/Account.js");
const {
  getBorrowingOutstandingPaise,
  getUserBorrowingTotalsPaise,
} = require("../services/financialService.js");
const {
  withFinancialTransaction,
  sendFinancialError,
} = require("../utils/financialTransaction.js");

const isValidObjectId = (value) => mongoose.isValidObjectId(value);

const validateDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date.getTime() > Date.now()) return null;
  return date;
};

const serializeBorrowing = async (borrowing) => {
  const outstandingPaise = await getBorrowingOutstandingPaise(borrowing);
  return {
    ...borrowing.toObject(),
    repaidPaise: borrowing.amountPaise - outstandingPaise,
    outstandingPaise,
  };
};

const getNotesValidation = (notes) => {
  if (notes !== undefined && typeof notes !== "string") {
    return { status: 400, message: "Notes must be text" };
  }
  if (typeof notes === "string" && notes.length > 500) {
    return { status: 400, message: "Notes must be 500 characters or fewer" };
  }
  return {};
};

const getRepaymentNotes = (body) => {
  const value = body.notes !== undefined ? body.notes : body.counterparty;
  return typeof value === "string" ? value.trim() || undefined : undefined;
};

const listBorrowings = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit || "10", 10), 1),
      100,
    );
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";
    const filter = { userId: req.user._id, type: "borrowing" };
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.counterparty = { $regex: escaped, $options: "i" };
    }

    const [total, borrowings, summary] = await Promise.all([
      Transaction.countDocuments(filter),
      Transaction.find(filter)
        .populate("accountId", "name bankName accountLast4 type isActive")
        .sort({ occurredAt: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      getUserBorrowingTotalsPaise(req.user._id),
    ]);

    const items = [];
    for (const borrowing of borrowings) {
      items.push(await serializeBorrowing(borrowing));
    }

    return res.json({
      items,
      summary,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(Math.ceil(total / limit), 1),
      },
    });
  } catch (error) {
    return sendFinancialError(res, error, "List borrowings");
  }
};

const getBorrowing = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Borrowing not found" });
    }
    const borrowing = await Transaction.findOne({
      _id: req.params.id,
      userId: req.user._id,
      type: "borrowing",
    }).populate("accountId", "name bankName accountLast4 type isActive");
    if (!borrowing) {
      return res.status(404).json({ message: "Borrowing not found" });
    }

    const repayments = await Transaction.find({
      userId: req.user._id,
      type: "repayment",
      borrowingId: borrowing._id,
    })
      .populate("accountId", "name bankName accountLast4 type isActive")
      .sort({ occurredAt: -1, createdAt: -1 });

    return res.json({
      borrowing: await serializeBorrowing(borrowing),
      repayments,
    });
  } catch (error) {
    return sendFinancialError(res, error, "Get borrowing");
  }
};

const validateAccountAndAmount = async ({
  req,
  accountId,
  amountPaise,
  session,
}) => {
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
  if (!isValidObjectId(accountId)) {
    return { status: 404, message: "Account not found" };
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
      message: "Inactive accounts cannot be used for borrowings or repayments",
    };
  }
  return { account };
};

const validateLender = (counterparty) => {
  if (typeof counterparty !== "string" || !counterparty.trim()) {
    return { status: 400, message: "Person/lender name is required" };
  }
  if (counterparty.trim().length > 100) {
    return {
      status: 400,
      message: "Person/lender name must be 100 characters or fewer",
    };
  }
  return {};
};

const createBorrowing = async (req, res) => {
  try {
    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const validation = await validateAccountAndAmount({
          req,
          accountId: req.body.accountId,
          amountPaise: req.body.amountPaise,
          session,
        });
        if (validation.status) return validation;

        const date = validateDate(req.body.occurredAt);
        if (!date) {
          return {
            status: 400,
            message: "Enter a valid date and time that is not in the future",
          };
        }
        const lenderValidation = validateLender(req.body.counterparty);
        if (lenderValidation.status) return lenderValidation;
        const notesValidation = getNotesValidation(req.body.notes);
        if (notesValidation.status) return notesValidation;

        const [borrowing] = await Transaction.create(
          [
            {
              userId: req.user._id,
              type: "borrowing",
              amountPaise: req.body.amountPaise,
              occurredAt: date,
              accountId: validation.account._id,
              counterparty: req.body.counterparty.trim(),
              notes: req.body.notes?.trim() || undefined,
            },
          ],
          { session },
        );
        return { borrowingId: borrowing._id };
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    const borrowing = await Transaction.findById(result.borrowingId);
    return res.status(201).json({
      borrowing: await serializeBorrowing(borrowing),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message:
          Object.values(error.errors)[0]?.message || "Invalid borrowing data",
      });
    }
    return sendFinancialError(res, error, "Create borrowing");
  }
};

const updateBorrowing = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Borrowing not found" });
    }
    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const borrowing = await Transaction.findOne({
          _id: req.params.id,
          userId: req.user._id,
          type: "borrowing",
        }).session(session);
        if (!borrowing) {
          return { status: 404, message: "Borrowing not found" };
        }

        const oldAccount = await Account.findOne({
          _id: borrowing.accountId,
          userId: req.user._id,
        }).session(session);
        if (oldAccount && !oldAccount.isActive) {
          return {
            status: 400,
            message: "Transactions involving inactive accounts cannot be edited",
          };
        }

        const validation = await validateAccountAndAmount({
          req,
          accountId: req.body.accountId,
          amountPaise: req.body.amountPaise,
          session,
        });
        if (validation.status) return validation;
        const date = validateDate(req.body.occurredAt);
        if (!date) {
          return {
            status: 400,
            message: "Enter a valid date and time that is not in the future",
          };
        }
        const lenderValidation = validateLender(req.body.counterparty);
        if (lenderValidation.status) return lenderValidation;
        const notesValidation = getNotesValidation(req.body.notes);
        if (notesValidation.status) return notesValidation;

        const repayments = await Transaction.find({
          userId: req.user._id,
          type: "repayment",
          borrowingId: borrowing._id,
        })
          .session(session)
          .lean();
        const repaid = repayments.reduce(
          (total, repayment) => total + repayment.amountPaise,
          0,
        );
        if (req.body.amountPaise < repaid) {
          return {
            status: 400,
            message:
              "Borrowing amount cannot be less than the amount already repaid",
          };
        }
        if (repayments.some((repayment) => repayment.occurredAt < date)) {
          return {
            status: 400,
            message:
              "Borrowing date cannot be later than an existing repayment",
          };
        }

        borrowing.amountPaise = req.body.amountPaise;
        borrowing.occurredAt = date;
        borrowing.accountId = validation.account._id;
        borrowing.counterparty = req.body.counterparty.trim();
        borrowing.notes = req.body.notes?.trim() || undefined;
        await borrowing.save({ session });
        return { borrowingId: borrowing._id };
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    const borrowing = await Transaction.findById(result.borrowingId);
    return res.json({ borrowing: await serializeBorrowing(borrowing) });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message:
          Object.values(error.errors)[0]?.message || "Invalid borrowing data",
      });
    }
    return sendFinancialError(res, error, "Update borrowing");
  }
};

const deleteBorrowing = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Borrowing not found" });
    }
    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const borrowing = await Transaction.findOne({
          _id: req.params.id,
          userId: req.user._id,
          type: "borrowing",
        }).session(session);
        if (!borrowing) {
          return { status: 404, message: "Borrowing not found" };
        }
        const account = await Account.findOne({
          _id: borrowing.accountId,
          userId: req.user._id,
        }).session(session);
        if (account && !account.isActive) {
          return {
            status: 400,
            message:
              "Transactions involving inactive accounts cannot be deleted",
          };
        }
        const repaymentCount = await Transaction.countDocuments({
          userId: req.user._id,
          type: "repayment",
          borrowingId: borrowing._id,
        }).session(session);
        if (repaymentCount > 0) {
          return {
            status: 400,
            message: "Borrowing cannot be deleted while repayments exist",
          };
        }
        await Transaction.deleteOne({ _id: borrowing._id }, { session });
        return {};
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    return res.json({ message: "Borrowing deleted" });
  } catch (error) {
    return sendFinancialError(res, error, "Delete borrowing");
  }
};

const createRepayment = async (req, res) => {
  try {
    if (!isValidObjectId(req.body.borrowingId)) {
      return res.status(404).json({ message: "Borrowing not found" });
    }
    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const borrowing = await Transaction.findOne({
          _id: req.body.borrowingId,
          userId: req.user._id,
          type: "borrowing",
        }).session(session);
        if (!borrowing) {
          return { status: 404, message: "Borrowing not found" };
        }
        const borrowingAccount = await Account.findOne({
          _id: borrowing.accountId,
          userId: req.user._id,
        }).session(session);
        if (!borrowingAccount) {
          return { status: 404, message: "Borrowing account not found" };
        }
        if (!borrowingAccount.isActive) {
          return {
            status: 400,
            message:
              "Repayments for borrowings in an inactive account cannot be changed until reactivation",
          };
        }

        const validation = await validateAccountAndAmount({
          req,
          accountId: req.body.accountId,
          amountPaise: req.body.amountPaise,
          session,
        });
        if (validation.status) return validation;
        const date = validateDate(req.body.occurredAt);
        if (!date) {
          return {
            status: 400,
            message: "Enter a valid date and time that is not in the future",
          };
        }
        if (date < borrowing.occurredAt) {
          return {
            status: 400,
            message: "Repayment date cannot be earlier than the borrowing date",
          };
        }
        const notesValidation = getNotesValidation(
          req.body.notes !== undefined ? req.body.notes : req.body.counterparty,
        );
        if (notesValidation.status) return notesValidation;

        const outstanding = await getBorrowingOutstandingPaise(
          borrowing,
          session,
        );
        if (req.body.amountPaise > outstanding) {
          return {
            status: 400,
            message:
              "Repayment cannot exceed the remaining outstanding amount",
          };
        }

        const [repayment] = await Transaction.create(
          [
            {
              userId: req.user._id,
              type: "repayment",
              amountPaise: req.body.amountPaise,
              occurredAt: date,
              accountId: validation.account._id,
              borrowingId: borrowing._id,
              notes: getRepaymentNotes(req.body),
            },
          ],
          { session },
        );
        return { repaymentId: repayment._id, borrowingId: borrowing._id };
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    const repayment = await Transaction.findById(result.repaymentId).populate(
      "accountId",
      "name bankName accountLast4 type isActive",
    );
    const borrowing = await Transaction.findById(result.borrowingId);
    return res.status(201).json({
      repayment,
      borrowing: await serializeBorrowing(borrowing),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message:
          Object.values(error.errors)[0]?.message || "Invalid repayment data",
      });
    }
    return sendFinancialError(res, error, "Create repayment");
  }
};

const updateRepayment = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Repayment not found" });
    }
    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const repayment = await Transaction.findOne({
          _id: req.params.id,
          userId: req.user._id,
          type: "repayment",
        }).session(session);
        if (!repayment) {
          return { status: 404, message: "Repayment not found" };
        }
        const payingAccount = await Account.findOne({
          _id: repayment.accountId,
          userId: req.user._id,
        }).session(session);
        const borrowing = await Transaction.findOne({
          _id: repayment.borrowingId,
          userId: req.user._id,
          type: "borrowing",
        }).session(session);
        if (!payingAccount || !borrowing) {
          return { status: 404, message: "Linked financial record not found" };
        }
        if (!payingAccount.isActive) {
          return {
            status: 400,
            message:
              "Transactions involving inactive accounts cannot be edited",
          };
        }
        const borrowingAccount = await Account.findOne({
          _id: borrowing.accountId,
          userId: req.user._id,
        }).session(session);
        if (!borrowingAccount) {
          return { status: 404, message: "Borrowing account not found" };
        }
        if (!borrowingAccount.isActive) {
          return {
            status: 400,
            message:
              "Repayments for borrowings in an inactive account cannot be changed until reactivation",
          };
        }

        const validation = await validateAccountAndAmount({
          req,
          accountId: req.body.accountId,
          amountPaise: req.body.amountPaise,
          session,
        });
        if (validation.status) return validation;
        const date = validateDate(req.body.occurredAt);
        if (!date) {
          return {
            status: 400,
            message: "Enter a valid date and time that is not in the future",
          };
        }
        if (date < borrowing.occurredAt) {
          return {
            status: 400,
            message: "Repayment date cannot be earlier than the borrowing date",
          };
        }
        const notesValidation = getNotesValidation(
          req.body.notes !== undefined ? req.body.notes : req.body.counterparty,
        );
        if (notesValidation.status) return notesValidation;

        const repayments = await Transaction.find({
          userId: req.user._id,
          type: "repayment",
          borrowingId: borrowing._id,
        })
          .session(session)
          .lean();
        const otherRepaid = repayments
          .filter((item) => item._id.toString() !== repayment._id.toString())
          .reduce((total, item) => total + item.amountPaise, 0);
        if (otherRepaid + req.body.amountPaise > borrowing.amountPaise) {
          return {
            status: 400,
            message: "Repayment total cannot exceed the borrowing amount",
          };
        }

        repayment.amountPaise = req.body.amountPaise;
        repayment.occurredAt = date;
        repayment.accountId = validation.account._id;
        repayment.notes = getRepaymentNotes(req.body);
        repayment.counterparty = undefined;
        await repayment.save({ session });
        return { repaymentId: repayment._id, borrowingId: borrowing._id };
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    const repayment = await Transaction.findById(result.repaymentId).populate(
      "accountId",
      "name bankName accountLast4 type isActive",
    );
    const borrowing = await Transaction.findById(result.borrowingId);
    return res.json({
      repayment,
      borrowing: await serializeBorrowing(borrowing),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message:
          Object.values(error.errors)[0]?.message || "Invalid repayment data",
      });
    }
    return sendFinancialError(res, error, "Update repayment");
  }
};

const deleteRepayment = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Repayment not found" });
    }
    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const repayment = await Transaction.findOne({
          _id: req.params.id,
          userId: req.user._id,
          type: "repayment",
        }).session(session);
        if (!repayment) {
          return { status: 404, message: "Repayment not found" };
        }
        const payingAccount = await Account.findOne({
          _id: repayment.accountId,
          userId: req.user._id,
        }).session(session);
        if (!payingAccount) {
          return { status: 404, message: "Paying account not found" };
        }
        if (!payingAccount.isActive) {
          return {
            status: 400,
            message:
              "Transactions involving inactive accounts cannot be deleted",
          };
        }
        const borrowing = await Transaction.findOne({
          _id: repayment.borrowingId,
          userId: req.user._id,
          type: "borrowing",
        }).session(session);
        if (!borrowing) {
          return { status: 404, message: "Borrowing not found" };
        }
        const borrowingAccount = await Account.findOne({
          _id: borrowing.accountId,
          userId: req.user._id,
        }).session(session);
        if (!borrowingAccount) {
          return { status: 404, message: "Borrowing account not found" };
        }
        if (!borrowingAccount.isActive) {
          return {
            status: 400,
            message:
              "Repayments for borrowings in an inactive account cannot be changed until reactivation",
          };
        }
        await Transaction.deleteOne({ _id: repayment._id }, { session });
        return {};
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    return res.json({ message: "Repayment deleted" });
  } catch (error) {
    return sendFinancialError(res, error, "Delete repayment");
  }
};

const liabilitySummary = async (req, res) => {
  try {
    const summary = await getUserBorrowingTotalsPaise(req.user._id);
    return res.json({
      ...summary,
      outstandingPaise: summary.totalOutstandingPaise,
    });
  } catch (error) {
    return sendFinancialError(res, error, "Liability summary");
  }
};

module.exports = {
  listBorrowings,
  getBorrowing,
  createBorrowing,
  updateBorrowing,
  deleteBorrowing,
  createRepayment,
  updateRepayment,
  deleteRepayment,
  liabilitySummary,
};
