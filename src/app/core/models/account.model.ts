export type AccountType = 'SAVINGS' | 'CURRENT' | 'JOINT';
export type AccountStatus = 'ACTIVE' | 'BLOCKED' | 'FROZEN';

/** Mirrors account-service's AccountResponse exactly. */
export interface Account {
  accountId: string;
  userId: string;
  accountType: AccountType;
  ownerName: string | null;
  ownerEmail: string | null;
  jointHolderName: string | null;
  balance: number;
  status: AccountStatus;
  createdAt: string;
}

export interface BalanceResponse {
  accountId: string;
  balance: number;
  status: AccountStatus;
}

export type LedgerEntryType = 'DEBIT' | 'CREDIT';

/** Mirrors account-service's LedgerEntryResponse. */
export interface LedgerEntry {
  entryId: number;
  transactionId: string;
  entryType: LedgerEntryType;
  amount: number;
  balanceAfter: number;
  createdAt: string;
}

export interface CreateAccountRequest {
  accountType?: AccountType;
  jointHolderName?: string;
  initialDeposit?: number;
}

export function accountTypeLabel(type: AccountType): string {
  switch (type) {
    case 'SAVINGS':
      return 'Savings Account';
    case 'CURRENT':
      return 'Current Account';
    case 'JOINT':
      return 'Joint Account';
  }
}

export function maskAccountNumber(accountId: string): string {
  return '•••• ' + accountId.slice(-4);
}
