import api from "./axios";

export interface DashboardDateRange {
  from: string;
  to: string;
}

export const dashboardApi = {
  summary: (range: DashboardDateRange) =>
    api.get("/dashboard/summary", {
      params: range,
    }),
  history: (params?: Record<string, string | number>) =>
    api.get("/transactions", { params }),
  detail: (id: string) => api.get(`/transactions/${id}`),
};
