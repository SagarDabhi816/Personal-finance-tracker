const PAYMENT_METHOD_TYPES = {
  CASH: "cash",
  UPI: "upi",
  DEBIT_CARD: "debit_card",
  CREDIT_CARD: "credit_card",
  BANK_TRANSFER: "bank_transfer",
  NETBANKING: "netbanking",
};

const PAYMENT_METHOD_TYPE_VALUES = Object.values(PAYMENT_METHOD_TYPES);
const CARD_METHOD_TYPES = ["debit_card", "credit_card"];

module.exports = {
  PAYMENT_METHOD_TYPES,
  PAYMENT_METHOD_TYPE_VALUES,
  CARD_METHOD_TYPES,
};
