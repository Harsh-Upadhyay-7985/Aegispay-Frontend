import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Card } from '../../../shared/components/card/card';
import { Button } from '../../../shared/components/button/button';
import { AccountApiService } from '../../../core/api/account-api.service';
import { PaymentApiService } from '../../../core/api/payment-api.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { Account, maskAccountNumber } from '../../../core/models/account.model';
import { formatInr } from '../../../core/utils/format.util';
import { RAZORPAY_KEY_ID } from '../../../core/config/api.config';
import { RazorpayPaymentResponse, loadRazorpayCheckout, openRazorpayCheckout } from '../../../core/utils/razorpay.util';

type Step = 'form' | 'success';

@Component({
  selector: 'app-add-money-page',
  imports: [FormsModule, Card, Button],
  templateUrl: './add-money-page.html',
  styleUrl: './add-money-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddMoneyPage {
  /** Bound from ?accountId=... when arriving from Account Detail. */
  readonly accountId = input<string | undefined>();

  private readonly accountApi = inject(AccountApiService);
  private readonly paymentApi = inject(PaymentApiService);
  private readonly authStore = inject(AuthStore);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly step = signal<Step>('form');
  protected readonly accounts = signal<Account[]>([]);
  protected readonly accountsLoading = signal(true);

  protected readonly selectedAccountId = signal('');
  protected readonly amount = signal<number | null>(null);
  protected readonly error = signal('');
  protected readonly submitting = signal(false);

  protected readonly maskAccountNumber = maskAccountNumber;
  protected readonly formatInr = formatInr;

  constructor() {
    this.accountApi.listMine().subscribe({
      next: (accounts) => {
        const active = accounts.filter((a) => a.status === 'ACTIVE');
        this.accounts.set(active);
        const preselected = this.accountId();
        if (preselected && active.some((a) => a.accountId === preselected)) {
          this.selectedAccountId.set(preselected);
        } else if (active.length === 1) {
          this.selectedAccountId.set(active[0].accountId);
        }
        this.accountsLoading.set(false);
      },
      error: () => this.accountsLoading.set(false),
    });
  }

  onSubmit(): void {
    const accountId = this.selectedAccountId();
    const amount = this.amount();

    if (!accountId) {
      this.error.set('Choose an account to add money to.');
      return;
    }
    if (!amount || amount <= 0) {
      this.error.set('Enter an amount greater than zero.');
      return;
    }

    this.error.set('');
    this.submitting.set(true);

    this.paymentApi.createOrder({ accountId, amount }).subscribe({
      next: (order) => {
        loadRazorpayCheckout()
          .then(() => {
            this.submitting.set(false);
            const user = this.authStore.user();
            openRazorpayCheckout({
              key: RAZORPAY_KEY_ID,
              amount: Math.round(order.amount * 100),
              currency: order.currency,
              name: 'AegisPay',
              description: `Add money to ${maskAccountNumber(accountId)}`,
              order_id: order.orderId,
              prefill: { name: user?.name, email: user?.email },
              theme: { color: '#00b37e' },
              handler: (_response: RazorpayPaymentResponse) => {
                this.step.set('success');
              },
              modal: {
                ondismiss: () => {
                  this.toast.info('Payment cancelled.');
                },
              },
            });
          })
          .catch((err: Error) => {
            this.submitting.set(false);
            this.error.set(err.message);
          });
      },
      error: () => {
        this.submitting.set(false);
      },
    });
  }

  goDashboard(): void {
    this.router.navigateByUrl('/dashboard');
  }

  goAccount(): void {
    const id = this.selectedAccountId();
    this.router.navigateByUrl(id ? `/accounts/${id}` : '/dashboard');
  }

  addAnother(): void {
    this.amount.set(null);
    this.step.set('form');
  }
}
