import api from "./axios";

export interface BorrowingInput {
  counterparty: string;
  amountPaise: number;
  occurredAt: string;
  accountId: string;
  notes?: string;
}

export interface RepaymentInput {
  borrowingId: string;
  amountPaise: number;
  occurredAt: string;
  accountId: string;
  notes?: string;
  /** Accepted for compatibility with older clients; new clients use notes. */
  counterparty?: string;
}

export interface BorrowingSummary {
  totalBorrowedPaise: number;
  totalRepaidPaise: number;
  totalOutstandingPaise: number;
  outstandingPaise?: number;
}

export const borrowingApi = {
  summary: () => api.get<BorrowingSummary>("/borrowings/summary"),
  list: (params?: Record<string, string | number>) =>
    api.get<{ items: any[]; meta: any; summary: BorrowingSummary }>(
      "/borrowings",
      { params },
    ),
  detail: (id: string) =>
    api.get<{ borrowing: any; repayments: any[] }>(`/borrowings/${id}`),
  create: (data: BorrowingInput) => api.post("/borrowings", data),
  update: (id: string, data: BorrowingInput) =>
    api.put(`/borrowings/${id}`, data),
  delete: (id: string) => api.delete(`/borrowings/${id}`),
  repaymentCreate: (data: RepaymentInput) =>
    api.post("/repayments", data),
  repaymentUpdate: (id: string, data: RepaymentInput) =>
    api.put(`/repayments/${id}`, data),
  repaymentDelete: (id: string) => api.delete(`/repayments/${id}`),
};
