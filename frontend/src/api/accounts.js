import api from "./axios";

export const listAccounts = (status) =>
  api.get("/accounts", { params: status ? { status } : undefined });

export const getAccount = (id) => api.get(`/accounts/${id}`);

export const createAccount = (data) => api.post("/accounts", data);

export const updateAccount = (id, data) =>
  api.put(`/accounts/${id}`, data);

export const deactivateAccount = (id) =>
  api.post(`/accounts/${id}/deactivate`);

export const reactivateAccount = (id) =>
  api.post(`/accounts/${id}/reactivate`);
