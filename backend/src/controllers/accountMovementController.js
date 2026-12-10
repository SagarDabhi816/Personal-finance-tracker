const mongoose = require("mongoose");
const Account = require("../models/Account.js");
const Transaction = require("../models/Transaction.js");
const {
  withFinancialTransaction,
  sendFinancialError,
} = require("../utils/financialTransaction.js");
const DEPOSIT_SOURCES = ["friend", "cash_deposit", "unknown"];

const isValidObjectId = (value) => mongoose.isValidObjectId(value);

const accountFields = "name bankName accountLast4 type isActive";

const populateMovement = (query) =>
  query.populate([
    { path: "accountId", select: accountFields },
    { path: "toAccountId", select: accountFields },
    { path: "fromAccountId", select: accountFields },
  ]);

const validateMovement = async ({ req, type, body, session }) => {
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
  if (typeof body.notes === "string" && body.notes.length > 500) {
    return { status: 400, message: "Notes must be 500 characters or fewer" };
  }
  if (body.notes !== undefined && typeof body.notes !== "string") {
    return { status: 400, message: "Notes must be text" };
  }

  const primaryAccountId = body.accountId;
  if (!isValidObjectId(primaryAccountId)) {
    return {
      status: 404,
      message: type === "transfer" ? "Source account not found" : "Target account not found",
    };
  }
  const account = await Account.findOne({
    _id: primaryAccountId,
    userId: req.user._id,
  }).session(session);
  if (!account) {
    return {
      status: 404,
      message: type === "transfer" ? "Source account not found" : "Target account not found",
    };
  }
  if (!account.isActive) {
    return {
      status: 400,
      message: "Inactive accounts cannot be used for new transactions",
    };
  }

  if (type === "transfer") {
    if (!isValidObjectId(body.toAccountId)) {
      return { status: 404, message: "Destination account not found" };
    }
    if (account._id.toString() === body.toAccountId.toString()) {
      return {
        status: 400,
        message: "Source and destination accounts must differ",
      };
    }
    const destinationAccount = await Account.findOne({
      _id: body.toAccountId,
      userId: req.user._id,
    }).session(session);
    if (!destinationAccount) {
      return { status: 404, message: "Destination account not found" };
    }
    if (!destinationAccount.isActive) {
      return {
        status: 400,
        message: "Inactive accounts cannot be used for new transactions",
      };
    }
    if (body.fromAccountId !== undefined || body.depositSource !== undefined) {
      return { status: 400, message: "Invalid transfer fields" };
    }
    return { account, destinationAccount, date };
  }

  if (!DEPOSIT_SOURCES.includes(body.depositSource)) {
    return { status: 400, message: "Select a valid deposit source" };
  }
  if (body.toAccountId !== undefined) {
    return { status: 400, message: "Invalid deposit fields" };
  }

  let sourceAccount = null;
  if (body.depositSource === "cash_deposit") {
    if (!isValidObjectId(body.fromAccountId)) {
      return { status: 404, message: "Source Cash account not found" };
    }
    if (account.type !== "bank") {
      return {
        status: 400,
        message: "Cash deposits must be made into a Bank account",
      };
    }
    if (account._id.toString() === body.fromAccountId.toString()) {
      return { status: 400, message: "Source and target accounts must differ" };
    }
    sourceAccount = await Account.findOne({
      _id: body.fromAccountId,
      userId: req.user._id,
      type: "cash",
    }).session(session);
    if (!sourceAccount) {
      return { status: 404, message: "Source Cash account not found" };
    }
    if (!sourceAccount.isActive) {
      return {
        status: 400,
        message: "Inactive accounts cannot be used for new transactions",
      };
    }
  } else if (body.fromAccountId !== undefined) {
    return {
      status: 400,
      message: "A source account is only valid for a Cash deposit to Bank",
    };
  }

  return { account, sourceAccount, date };
};

const isLinkedAccountActive = async ({
  transaction,
  type,
  userId,
  session,
}) => {
  const accountIds =
    type === "transfer"
      ? [transaction.accountId, transaction.toAccountId]
      : [transaction.accountId, transaction.fromAccountId].filter(Boolean);
  const query = Account.find({
    _id: { $in: accountIds },
    userId,
  }).select("_id isActive");
  if (session) query.session(session);
  const accounts = await query;
  if (accounts.length !== accountIds.length) return "missing";
  return accounts.every((account) => account.isActive) ? "active" : "inactive";
};

const serializeMovement = async (movement) => {
  await populateMovement(movement);
  return movement;
};

const listMovements = (type) => async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || "10", 10), 1), 100);
    const filter = { userId: req.user._id, type };
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { notes: { $regex: escaped, $options: "i" } },
        { depositSource: { $regex: escaped, $options: "i" } },
      ];
    }
    const sortBy =
      req.query.sortBy === "amountPaise" ? "amountPaise" : "occurredAt";
    const sortOrder = req.query.sortOrder === "ASC" ? 1 : -1;
    const total = await Transaction.countDocuments(filter);
    const items = await populateMovement(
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
    console.error(`List ${type}s error:`, error);
    return res.status(500).json({ message: "Server error" });
  }
};

const getMovement = (type) => async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: `${type} not found` });
    }
    const movement = await populateMovement(
      Transaction.findOne({
        _id: req.params.id,
        userId: req.user._id,
        type,
      }),
    );
    if (!movement) {
      return res.status(404).json({ message: `${type} not found` });
    }
    return res.json({ transaction: movement });
  } catch (error) {
    console.error(`Get ${type} error:`, error);
    return res.status(500).json({ message: "Server error" });
  }
};

const createMovement = (type) => async (req, res) => {
  try {
    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const validation = await validateMovement({
          req,
          type,
          body: req.body,
          session,
        });
        if (validation.status) return validation;
        const [movement] = await Transaction.create(
          [
            {
              userId: req.user._id,
              type,
              amountPaise: req.body.amountPaise,
              occurredAt: validation.date,
              accountId: validation.account._id,
              toAccountId: validation.destinationAccount?._id,
              fromAccountId: validation.sourceAccount?._id,
              depositSource:
                type === "deposit" ? req.body.depositSource : undefined,
              notes: req.body.notes?.trim() || undefined,
            },
          ],
          { session },
        );
        return { movementId: movement._id };
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    const movement = await Transaction.findById(result.movementId);
    return res.status(201).json({
      transaction: await serializeMovement(movement),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: Object.values(error.errors)[0]?.message || "Invalid transaction data",
      });
    }
    return sendFinancialError(res, error, `Create ${type}`);
  }
};

const updateMovement = (type) => async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: `${type} not found` });
    }
    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const movement = await Transaction.findOne({
          _id: req.params.id,
          userId: req.user._id,
          type,
        }).session(session);
        if (!movement) {
          return { status: 404, message: `${type} not found` };
        }

        const currentStatus = await isLinkedAccountActive({
          transaction: movement,
          type,
          userId: req.user._id,
          session,
        });
        if (currentStatus === "missing") {
          return { status: 404, message: "Linked account not found" };
        }
        if (currentStatus === "inactive") {
          return {
            status: 400,
            message:
              "Transactions involving inactive accounts cannot be edited",
          };
        }

        const validation = await validateMovement({
          req,
          type,
          body: req.body,
          session,
        });
        if (validation.status) return validation;
        movement.amountPaise = req.body.amountPaise;
        movement.occurredAt = validation.date;
        movement.accountId = validation.account._id;
        movement.toAccountId = validation.destinationAccount?._id;
        movement.fromAccountId = validation.sourceAccount?._id;
        movement.depositSource =
          type === "deposit" ? req.body.depositSource : undefined;
        movement.notes = req.body.notes?.trim() || undefined;
        await movement.save({ session });
        return { movementId: movement._id };
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    const movement = await Transaction.findById(result.movementId);
    return res.json({ transaction: await serializeMovement(movement) });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: Object.values(error.errors)[0]?.message || "Invalid transaction data",
      });
    }
    return sendFinancialError(res, error, `Update ${type}`);
  }
};

const deleteMovement = (type) => async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: `${type} not found` });
    }
    const result = await withFinancialTransaction(
      req.user._id,
      async (session) => {
        const movement = await Transaction.findOne({
          _id: req.params.id,
          userId: req.user._id,
          type,
        }).session(session);
        if (!movement) {
          return { status: 404, message: `${type} not found` };
        }
        const status = await isLinkedAccountActive({
          transaction: movement,
          type,
          userId: req.user._id,
          session,
        });
        if (status === "missing") {
          return { status: 404, message: "Linked account not found" };
        }
        if (status === "inactive") {
          return {
            status: 400,
            message:
              "Transactions involving inactive accounts cannot be deleted",
          };
        }
        await Transaction.deleteOne(
          { _id: movement._id, userId: req.user._id },
          { session },
        );
        return {};
      },
    );
    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }
    return res.json({ message: `${type} deleted` });
  } catch (error) {
    return sendFinancialError(res, error, `Delete ${type}`);
  }
};

const createRoutes = (type) => ({
  create: createMovement(type),
  list: listMovements(type),
  get: getMovement(type),
  update: updateMovement(type),
  delete: deleteMovement(type),
});

module.exports = {
  transfer: createRoutes("transfer"),
  deposit: createRoutes("deposit"),
};
