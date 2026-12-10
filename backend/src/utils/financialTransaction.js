const mongoose = require("mongoose");
const User = require("../models/User.js");

const isTransactionSupportError = (error) =>
  error?.code === 20 ||
  /Transaction numbers are only allowed|does not support transactions|replica set/i.test(
    error?.message || "",
  );

const withFinancialTransaction = async (userId, operation) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(
      async () => {
        const guardUpdate = await User.updateOne(
          { _id: userId },
          { $inc: { financialRevision: 1 } },
          { session },
        );
        if (guardUpdate.matchedCount !== 1) {
          throw new Error("Authenticated user no longer exists");
        }
        result = await operation(session);
      },
      {
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
        readPreference: "primary",
      },
    );
    return result;
  } catch (error) {
    if (isTransactionSupportError(error)) {
      const requiredError = new Error(
        "Financial operations require MongoDB replica-set or sharded-cluster transaction support.",
      );
      requiredError.code = "FINANCIAL_TRANSACTIONS_REQUIRED";
      requiredError.cause = error;
      throw requiredError;
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

const sendFinancialError = (res, error, operation) => {
  console.error(`${operation} error:`, error);
  if (error.code === "FINANCIAL_TRANSACTIONS_REQUIRED") {
    return res.status(503).json({ message: error.message });
  }
  return res.status(500).json({ message: "Server error" });
};

module.exports = {
  withFinancialTransaction,
  sendFinancialError,
};
