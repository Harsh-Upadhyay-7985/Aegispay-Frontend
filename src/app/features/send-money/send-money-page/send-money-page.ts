import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EMPTY, timer } from 'rxjs';
import { expand, switchMap, take } from 'rxjs/operators';
import { Card } from '../../../shared/components/card/card';
import { Button } from '../../../shared/components/button/button';
import { AccountApiService } from '../../../core/api/account-api.service';
import { TransactionApiService } from '../../../core/api/transaction-api.service';
import { Account, maskAccountNumber } from '../../../core/models/account.model';
import { OtpResponse, Transaction, isTransactionInFlight } from '../../../core/models/transaction.model';
import { formatInr } from '../../../core/utils/format.util';

const POLL_INTERVAL_MS = 700;
/** ~14s of polling -- generous against the worst case of two 500ms outbox
 * cycles (debit-side, then fraud-detection-side) plus processing time. */
const MAX_POLL_ATTEMPTS = 20;

type Step = 'form' | 'review' | 'otp';

@Component({
  selector: 'app-send-money-page',
  imports: [FormsModule, Card, Button],
  templateUrl: './send-money-page.html',
  styleUrl: './send-money-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SendMoneyPage {
  /** Bound from ?senderAccountId=... when arriving from Account Detail's
   * "Send Money" button (withComponentInputBinding). */
  readonly senderAccountId = input<string | undefined>();

  /** Bound from ?resumeTransactionId=... when arriving from the Receipt
   * page's "Enter Verification Code" action for a transfer that's still
   * VERIFICATION_PENDING -- skips straight to the OTP step for that
   * transaction instead of the sender/receiver/amount form. */
  readonly resumeTransactionId = input<string | undefined>();

  private readonly accountApi = inject(AccountApiService);
  private readonly transactionApi = inject(TransactionApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly step = signal<Step>('form');
  protected readonly accounts = signal<Account[]>([]);
  protected readonly accountsLoading = signal(true);

  protected readonly selectedSenderId = signal('');
  protected readonly receiverAccountId = signal('');
  protected readonly amount = signal<number | null>(null);
  protected readonly note = signal('');
  protected readonly formError = signal('');

  protected readonly submitting = signal(false);
  protected readonly submitError = signal('');

  protected readonly transactionId = signal('');
  protected readonly otp = signal('');
  protected readonly otpError = signal('');
  protected readonly verifying = signal(false);
  protected readonly resending = signal(false);
  protected readonly resendMessage = signal('');

  protected readonly maskAccountNumber = maskAccountNumber;
  protected readonly formatInr = formatInr;

  protected readonly selectedSender = computed(() =>
    this.accounts().find((a) => a.accountId === this.selectedSenderId()) ?? null,
  );

  private idempotencyKey = '';

  constructor() {
    const resume = this.resumeTransactionId();
    if (resume) {
      this.transactionId.set(resume);
      this.step.set('otp');
    }

    this.accountApi.listMine().subscribe({
      next: (accounts) => {
        const active = accounts.filter((a) => a.status === 'ACTIVE');
        this.accounts.set(active);
        const preselected = this.senderAccountId();
        if (preselected && active.some((a) => a.accountId === preselected)) {
          this.selectedSenderId.set(preselected);
        } else if (active.length === 1) {
          this.selectedSenderId.set(active[0].accountId);
        }
        this.accountsLoading.set(false);
      },
      error: () => this.accountsLoading.set(false),
    });
  }

  goToReview(): void {
    const sender = this.selectedSender();
    const receiver = this.receiverAccountId().trim();
    const amt = this.amount();

    if (!sender) {
      this.formError.set('Choose an account to send from.');
      return;
    }
    if (!receiver) {
      this.formError.set('Enter the recipient account number.');
      return;
    }
    if (receiver === sender.accountId) {
      this.formError.set("You can't send money to the same account.");
      return;
    }
    if (!amt || amt <= 0) {
      this.formError.set('Enter an amount greater than zero.');
      return;
    }
    if (amt > sender.balance) {
      this.formError.set('That amount exceeds the available balance.');
      return;
    }

    this.formError.set('');
    this.step.set('review');
  }

  backToForm(): void {
    // The user is coming back to change something -- sender, receiver,
    // amount, or note all become a *different* transfer intent. Reusing the
    // old key here would replay whatever the first attempt returned (even a
    // FAILED one) instead of submitting what the user just corrected, since
    // the backend's idempotency replay is keyed only on the header and never
    // compares it against the new request body.
    this.idempotencyKey = '';
    this.step.set('form');
  }

  confirmSend(): void {
    const sender = this.selectedSender();
    const amt = this.amount();
    if (!sender || !amt) return;

    if (!this.idempotencyKey) {
      this.idempotencyKey = crypto.randomUUID();
    }

    this.submitting.set(true);
    this.submitError.set('');
    this.transactionApi
      .transfer(
        {
          senderAccountId: sender.accountId,
          receiverAccountId: this.receiverAccountId().trim(),
          amount: amt,
          note: this.note().trim() || undefined,
        },
        this.idempotencyKey,
      )
      .subscribe({
        next: (transaction) => this.handleTransferResponse(transaction),
        error: (err: unknown) => {
          this.submitting.set(false);
          this.submitError.set(
            err instanceof HttpErrorResponse && err.error?.detail
              ? err.error.detail
              : 'Could not complete the transfer. Please try again.',
          );
        },
      });
  }

  /**
   * The saga debits the sender synchronously but decides fraud/OTP step-up
   * asynchronously over Kafka (transaction-service -> fraud-detection-service
   * -> transaction-service, two outbox poll cycles apart) -- so the POST
   * /transfer response essentially always comes back PROCESSING, even for a
   * transfer that's about to need OTP. Treating that as final and navigating
   * straight to the read-only Receipt page (which has no OTP entry at all)
   * stranded users there mid-verification. Poll until the saga actually
   * resolves before deciding where to send the user.
   */
  private handleTransferResponse(transaction: Transaction): void {
    if (transaction.status === 'VERIFICATION_PENDING') {
      this.submitting.set(false);
      this.transactionId.set(transaction.transactionId);
      this.step.set('otp');
      return;
    }
    if (!isTransactionInFlight(transaction.status)) {
      this.submitting.set(false);
      this.router.navigateByUrl(`/receipt/${transaction.transactionId}`);
      return;
    }
    this.pollUntilResolved(transaction.transactionId);
  }

  private pollUntilResolved(transactionId: string): void {
    let resolved = false;
    this.transactionApi
      .get(transactionId)
      .pipe(
        expand((transaction) =>
          isTransactionInFlight(transaction.status)
            ? timer(POLL_INTERVAL_MS).pipe(switchMap(() => this.transactionApi.get(transactionId)))
            : EMPTY,
        ),
        take(MAX_POLL_ATTEMPTS),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (transaction) => {
          if (isTransactionInFlight(transaction.status)) return;
          resolved = true;
          this.submitting.set(false);
          if (transaction.status === 'VERIFICATION_PENDING') {
            this.transactionId.set(transaction.transactionId);
            this.step.set('otp');
            return;
          }
          this.router.navigateByUrl(`/receipt/${transaction.transactionId}`);
        },
        error: () => {
          resolved = true;
          this.submitting.set(false);
          this.submitError.set(
            'The transfer was submitted but we could not confirm its status. Check Transaction History.',
          );
        },
        complete: () => {
          if (resolved) return;
          // Poll budget exhausted while still PROCESSING -- rather than leave
          // the button stuck on "Sending..." forever, hand off to the Receipt
          // page, which keeps watching this transaction on its own.
          this.submitting.set(false);
          this.router.navigateByUrl(`/receipt/${transactionId}`);
        },
      });
  }

  verifyOtp(): void {
    if (this.otp().length !== 6) {
      this.otpError.set('Enter the 6-digit code.');
      return;
    }
    this.verifying.set(true);
    this.otpError.set('');
    this.transactionApi.verifyOtp(this.transactionId(), this.otp()).subscribe({
      next: () => this.finishOtp(),
      error: (err: unknown) => this.handleOtpOutcome(err),
    });
  }

  private finishOtp(): void {
    this.verifying.set(false);
    this.router.navigateByUrl(`/receipt/${this.transactionId()}`);
  }

  private handleOtpOutcome(err: unknown): void {
    this.verifying.set(false);
    if (!(err instanceof HttpErrorResponse) || !err.error) {
      this.otpError.set('Something went wrong verifying the code. Please try again.');
      return;
    }
    const body = err.error as OtpResponse;
    if (body.status === 'INVALID_OTP') {
      this.otpError.set(
        body.attemptsRemaining !== null
          ? `Incorrect code. ${body.attemptsRemaining} attempt(s) remaining.`
          : 'Incorrect code.',
      );
      return;
    }
    if (body.status === 'COMPENSATED') {
      this.router.navigateByUrl(`/receipt/${this.transactionId()}`);
      return;
    }
    this.otpError.set('Something went wrong verifying the code. Please try again.');
  }

  resendOtp(): void {
    this.resending.set(true);
    this.resendMessage.set('');
    this.otpError.set('');
    this.transactionApi.resendOtp(this.transactionId()).subscribe({
      next: () => {
        this.resending.set(false);
        this.resendMessage.set('A new code has been sent.');
      },
      error: (err: unknown) => {
        this.resending.set(false);
        const body = err instanceof HttpErrorResponse ? (err.error as OtpResponse | null) : null;
        this.otpError.set(
          body?.status === 'RESEND_LIMIT_EXCEEDED'
            ? "You've reached the resend limit for this transfer."
            : 'Could not resend the code. Please try again.',
        );
      },
    });
  }

  cancel(): void {
    this.router.navigateByUrl('/dashboard');
  }
}
