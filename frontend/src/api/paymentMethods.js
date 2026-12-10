import api from "./axios";

export const listPaymentMethods = (accountId) =>
  api.get("/payment-methods", { params: accountId ? { accountId } : undefined });

export const createPaymentMethod = (data) =>
  api.post("/payment-methods", data);

export const updatePaymentMethod = (id, data) =>
  api.put(`/payment-methods/${id}`, data);

export const deactivatePaymentMethod = (id) =>
  api.post(`/payment-methods/${id}/deactivate`);

export const reactivatePaymentMethod = (id) =>
  api.post(`/payment-methods/${id}/reactivate`);
