const ACCOUNT_TYPES = {
  BANK: "bank",
  CASH: "cash",
  OTHER: "other",
};

const ACCOUNT_TYPE_VALUES = Object.values(ACCOUNT_TYPES);

// OPEN-06 is resolved: opening balances must be zero or positive.
const MIN_OPENING_BALANCE_PAISE = 0;

module.exports = {
  ACCOUNT_TYPES,
  ACCOUNT_TYPE_VALUES,
  MIN_OPENING_BALANCE_PAISE,
};
