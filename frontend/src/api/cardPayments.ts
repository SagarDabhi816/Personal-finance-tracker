import api from "./axios";
import type { Account, PaymentMethod } from "../types/account";

export interface CardPaymentInput {
  amountPaise: number;
  occurredAt: string;
  accountId: string;
  creditCardId: string;
}

export interface CardPaymentRecord {
  _id: string;
  amountPaise: number;
  occurredAt: string;
  accountId: Pick<
    Account,
    "_id" | "name" | "bankName" | "accountLast4" | "type" | "isActive"
  >;
  creditCardId: Pick<
    PaymentMethod,
    "_id" | "label" | "last4" | "type" | "isActive"
  > & {
    accountId: Pick<
      Account,
      "_id" | "name" | "bankName" | "accountLast4" | "type" | "isActive"
    >;
  };
}

export const cardPaymentApi = {
  create: (data: CardPaymentInput) =>
    api.post<{ transaction: CardPaymentRecord }>("/card-payments", data),
  list: (params?: Record<string, string | number>) =>
    api.get<{
      items: CardPaymentRecord[];
      meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>("/card-payments", { params }),
  get: (id: string) =>
    api.get<{ transaction: CardPaymentRecord }>(`/card-payments/${id}`),
  update: (id: string, data: CardPaymentInput) =>
    api.put<{ transaction: CardPaymentRecord }>(`/card-payments/${id}`, data),
  delete: (id: string) => api.delete(`/card-payments/${id}`),
};
