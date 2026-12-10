export type AccountType = "bank" | "cash" | "other";

export interface Account {
  _id: string;
  userId: string;
  type: AccountType;
  name?: string;
  bankName?: string;
  accountLast4?: string;
  ownerName?: string;
  openingBalancePaise: number;
  currentBalancePaise: number;
  creditCardDuePaise: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type PaymentMethodType =
  | "cash"
  | "upi"
  | "debit_card"
  | "credit_card"
  | "bank_transfer"
  | "netbanking";

export interface PaymentMethod {
  _id: string;
  userId: string;
  accountId: string;
  type: PaymentMethodType;
  label: string;
  last4?: string;
  openingDuePaise?: number;
  outstandingDuePaise?: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AccountDetailResponse {
  account: Account;
  paymentMethods: PaymentMethod[];
}
