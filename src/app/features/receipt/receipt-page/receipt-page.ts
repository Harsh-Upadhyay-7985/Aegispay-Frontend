import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { timer } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { Card } from '../../../shared/components/card/card';
import { Badge } from '../../../shared/components/badge/badge';
import { Icon, IconName } from '../../../shared/components/icon/icon';
import { Button } from '../../../shared/components/button/button';
import { TransactionApiService } from '../../../core/api/transaction-api.service';
import {
  Transaction,
  TransactionStatus,
  isTransactionInFlight,
  transactionStatusLabel,
  transactionStatusTone,
} from '../../../core/models/transaction.model';
import { maskAccountNumber } from '../../../core/models/account.model';
import { formatDateTime, formatInr } from '../../../core/utils/format.util';

const POLL_INTERVAL_MS = 2000;
function isWaitingOnSaga(status: TransactionStatus): boolean {
  return isTransactionInFlight(status) || status === 'VERIFICATION_PENDING';
}

@Component({
  selector: 'app-receipt-page',
  imports: [Card, Badge, Icon, Button],
  templateUrl: './receipt-page.html',
  styleUrl: './receipt-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReceiptPage {
  readonly txId = input.required<string>();

  private readonly transactionApi = inject(TransactionApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly transaction = signal<Transaction | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);

  protected readonly maskAccountNumber = maskAccountNumber;
  protected readonly formatInr = formatInr;
  protected readonly formatDateTime = formatDateTime;
  protected readonly transactionStatusLabel = transactionStatusLabel;
  protected readonly transactionStatusTone = transactionStatusTone;

  constructor() {
    effect(() => {
      const txId = this.txId();
      this.loading.set(true);
      this.notFound.set(false);
      this.transactionApi.get(txId).subscribe({
        next: (transaction) => {
          // Discard if a newer txId is now active -- a slow response for a
          // receipt the user already navigated away from must not overwrite
          // the one currently on screen.
          if (this.txId() !== txId) return;
          this.transaction.set(transaction);
          this.loading.set(false);
          this.watch(txId, transaction.status);
        },
        error: () => {
          if (this.txId() !== txId) return;
          this.loading.set(false);
          this.notFound.set(true);
        },
      });
    });
  }

  /**
   * A receipt can be opened while the saga is still mid-flight -- the sender
   * is debited synchronously, so its ledger entry (and this receipt link) is
   * visible from Dashboard/Transaction History well before the async fraud
   * verdict and OTP step land. Without this, a receipt opened at that moment
   * shows a stale status forever unless the user manually reloads. Keep
   * refetching until the transaction reaches a terminal state.
   */
  private watch(txId: string, status: TransactionStatus): void {
    if (!isWaitingOnSaga(status)) return;
    timer(POLL_INTERVAL_MS)
      .pipe(
        switchMap(() => this.transactionApi.get(txId)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (transaction) => {
          if (this.txId() !== txId) return;
          this.transaction.set(transaction);
          this.watch(txId, transaction.status);
        },
        error: () => {
          // Transient poll failure -- keep the last known status on screen
          // and try again next tick rather than flipping to notFound.
          if (this.txId() !== txId) return;
          this.watch(txId, status);
        },
      });
  }

  statusIcon(): IconName {
    const status = this.transaction()?.status;
    switch (status) {
      case 'COMPLETED':
        return 'check-circle';
      case 'FAILED':
      case 'COMPENSATED':
        return 'x-circle';
      default:
        return 'clock';
    }
  }

  goDashboard(): void {
    this.router.navigateByUrl('/dashboard');
  }

  goSendAnother(): void {
    this.router.navigateByUrl('/send');
  }

  resumeVerification(transactionId: string): void {
    this.router.navigateByUrl(`/send?resumeTransactionId=${transactionId}`);
  }
}
