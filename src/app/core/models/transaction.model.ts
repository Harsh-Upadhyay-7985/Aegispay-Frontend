export type TransactionStatus =
  | 'INITIATED'
  | 'PROCESSING'
  | 'VERIFICATION_PENDING'
  | 'COMPLETED'
  | 'FAILED'
  | 'COMPENSATED';

/** Mirrors transaction-service's TransactionResponse exactly. */
export interface Transaction {
  transactionId: string;
  status: TransactionStatus;
  senderAccountId: string;
  receiverAccountId: string;
  amount: number;
  note: string | null;
  failureReason: string | null;
  createdAt: string;
}

export interface TransferRequest {
  senderAccountId: string;
  receiverAccountId: string;
  amount: number;
  note?: string;
}

export interface OtpResponse {
  status: string;
  reason: string | null;
  attemptsRemaining: number | null;
}

/** INITIATED/PROCESSING are transient: the sender is already debited but the
 * fraud verdict (and, if approved, the receiver credit) lands later via an
 * async Kafka saga, never inside the original POST /transfer response. Any
 * screen that reads a transaction's status has to treat these two as "keep
 * watching," not as an answer. */
export function isTransactionInFlight(status: TransactionStatus): boolean {
  return status === 'INITIATED' || status === 'PROCESSING';
}

export function transactionStatusLabel(status: TransactionStatus): string {
  switch (status) {
    case 'INITIATED':
    case 'PROCESSING':
      return 'Processing';
    case 'VERIFICATION_PENDING':
      return 'Needs Verification';
    case 'COMPLETED':
      return 'Completed';
    case 'FAILED':
      return 'Failed';
    case 'COMPENSATED':
      return 'Refunded';
  }
}

export function transactionStatusTone(
  status: TransactionStatus,
): 'accent' | 'info' | 'warning' | 'danger' {
  switch (status) {
    case 'COMPLETED':
      return 'accent';
    case 'INITIATED':
    case 'PROCESSING':
      return 'info';
    case 'VERIFICATION_PENDING':
      return 'warning';
    case 'FAILED':
    case 'COMPENSATED':
      return 'danger';
  }
}
