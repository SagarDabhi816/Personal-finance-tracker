const TRANSACTION_TYPES = {
  INCOME: "income",
  EXPENSE: "expense",
  TRANSFER: "transfer",
  BORROWING: "borrowing",
  REPAYMENT: "repayment",
  CARD_PAYMENT: "card_payment",
  DEPOSIT: "deposit",
};

const TRANSACTION_TYPE_VALUES = Object.values(TRANSACTION_TYPES);

module.exports = {
  TRANSACTION_TYPES,
  TRANSACTION_TYPE_VALUES,
};
