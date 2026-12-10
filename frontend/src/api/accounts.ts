import api from "./axios";
import type {
  Account,
  AccountDetailResponse,
} from "../types/account";

export interface CreateAccountInput {
  type: "bank" | "cash" | "other";
  name?: string;
  bankName?: string;
  accountLast4?: string;
  ownerName?: string;
  openingBalancePaise: number;
}

export interface UpdateAccountInput {
  name?: string;
  bankName?: string;
  accountLast4?: string;
  ownerName?: string;
}

export const listAccountsTyped = (status?: "active" | "inactive") =>
  api.get<{ items: Account[] }>("/accounts", {
    params: status ? { status } : undefined,
  });

export const getAccountTyped = (id: string) =>
  api.get<AccountDetailResponse>(`/accounts/${id}`);

export const createAccountTyped = (data: CreateAccountInput) =>
  api.post<{ account: Account }>("/accounts", data);

export const updateAccountTyped = (
  id: string,
  data: UpdateAccountInput,
) => api.put<{ account: Account }>(`/accounts/${id}`, data);
