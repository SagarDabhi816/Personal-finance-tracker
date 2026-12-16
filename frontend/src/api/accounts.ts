import api from "./axios";
import type { Account, AccountDetailResponse } from "../types/account";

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

export const listAccounts = (status?: "active" | "inactive") =>
  api.get<{ items: Account[] }>("/accounts", {
    params: status ? { status } : undefined,
  });

export const listAccountsTyped = listAccounts;

export const getAccountTyped = (id: string) =>
  api.get<AccountDetailResponse>(`/accounts/${id}`);

export const getAccount = getAccountTyped;

export const createAccountTyped = (data: CreateAccountInput) =>
  api.post<{ account: Account }>("/accounts", data);

export const createAccount = createAccountTyped;

export const updateAccountTyped = (id: string, data: UpdateAccountInput) =>
  api.put<{ account: Account }>(`/accounts/${id}`, data);

export const updateAccount = updateAccountTyped;

export const deactivateAccount = (id: string) =>
  api.post(`/accounts/${id}/deactivate`);

export const reactivateAccount = (id: string) =>
  api.post(`/accounts/${id}/reactivate`);
