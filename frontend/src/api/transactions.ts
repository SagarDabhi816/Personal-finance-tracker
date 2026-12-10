import api from "./axios";

export interface TransactionInput {
  amountPaise: number;
  occurredAt: string;
  accountId: string;
  paymentMethodId: string;
  category: string;
  counterparty?: string;
}

export interface TransactionRecord {
  _id: string;
  type: "income" | "expense";
  amountPaise: number;
  occurredAt: string;
  accountId: {
    _id: string;
    name?: string;
    bankName?: string;
    accountLast4?: string;
    type: "bank" | "cash" | "other";
  };
  paymentMethodId: {
    _id: string;
    type: string;
    label: string;
    last4?: string;
  };
  category: string;
  counterparty?: string;
}

export interface MovementInput {
  amountPaise: number;
  occurredAt: string;
  accountId: string;
  toAccountId?: string;
  fromAccountId?: string;
  depositSource?: "friend" | "cash_deposit" | "unknown";
  notes?: string;
}

export interface MovementRecord {
  _id: string;
  type: "transfer" | "deposit";
  amountPaise: number;
  occurredAt: string;
  accountId: TransactionRecord["accountId"];
  toAccountId?: TransactionRecord["accountId"];
  fromAccountId?: TransactionRecord["accountId"];
  depositSource?: "friend" | "cash_deposit" | "unknown";
  notes?: string;
}

const createMovementApi = (kind: "transfers" | "deposits") => ({
  create: (data: MovementInput) =>
    api.post<{ transaction: MovementRecord }>(`/${kind}`, data),
  list: (params?: Record<string, string | number>) =>
    api.get<{
      items: MovementRecord[];
      meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(`/${kind}`, { params }),
  get: (id: string) =>
    api.get<{ transaction: MovementRecord }>(`/${kind}/${id}`),
  update: (id: string, data: MovementInput) =>
    api.put<{ transaction: MovementRecord }>(`/${kind}/${id}`, data),
  delete: (id: string) => api.delete(`/${kind}/${id}`),
});

export const transferApi = createMovementApi("transfers");
export const depositApi = createMovementApi("deposits");

const createTransaction = (kind: "income" | "expenses", data: TransactionInput) =>
  api.post<{ transaction: TransactionRecord }>(`/${kind}`, data);

const listTransactions = (
  kind: "income" | "expenses",
  params?: Record<string, string | number>,
) =>
  api.get<{
    items: TransactionRecord[];
    meta: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }>(`/${kind}`, { params });

const getTransaction = (kind: "income" | "expenses", id: string) =>
  api.get<{ transaction: TransactionRecord }>(`/${kind}/${id}`);

const updateTransaction = (
  kind: "income" | "expenses",
  id: string,
  data: TransactionInput,
) => api.put<{ transaction: TransactionRecord }>(`/${kind}/${id}`, data);

const deleteTransaction = (kind: "income" | "expenses", id: string) =>
  api.delete(`/${kind}/${id}`);

export const incomeApi = {
  create: (data: TransactionInput) => createTransaction("income", data),
  list: (params?: Record<string, string | number>) =>
    listTransactions("income", params),
  get: (id: string) => getTransaction("income", id),
  update: (id: string, data: TransactionInput) =>
    updateTransaction("income", id, data),
  delete: (id: string) => deleteTransaction("income", id),
};

export const expenseApi = {
  create: (data: TransactionInput) => createTransaction("expenses", data),
  list: (params?: Record<string, string | number>) =>
    listTransactions("expenses", params),
  get: (id: string) => getTransaction("expenses", id),
  update: (id: string, data: TransactionInput) =>
    updateTransaction("expenses", id, data),
  delete: (id: string) => deleteTransaction("expenses", id),
};
