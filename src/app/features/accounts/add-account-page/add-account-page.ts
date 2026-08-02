import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Card } from '../../../shared/components/card/card';
import { Button } from '../../../shared/components/button/button';
import { AccountApiService } from '../../../core/api/account-api.service';
import { ToastService } from '../../../core/services/toast.service';
import { AccountType } from '../../../core/models/account.model';

@Component({
  selector: 'app-add-account-page',
  imports: [FormsModule, Card, Button],
  templateUrl: './add-account-page.html',
  styleUrl: './add-account-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddAccountPage {
  private readonly accountApi = inject(AccountApiService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly accountType = signal<AccountType>('SAVINGS');
  protected readonly jointHolderName = signal('');
  protected readonly initialDeposit = signal<number | null>(null);
  protected readonly submitting = signal(false);
  protected readonly error = signal('');

  onSubmit(): void {
    if (this.accountType() === 'JOINT' && !this.jointHolderName().trim()) {
      this.error.set('Enter the joint holder\'s name.');
      return;
    }
    if (this.initialDeposit() !== null && this.initialDeposit()! < 0) {
      this.error.set('Initial deposit cannot be negative.');
      return;
    }

    this.error.set('');
    this.submitting.set(true);
    this.accountApi
      .create({
        accountType: this.accountType(),
        jointHolderName: this.accountType() === 'JOINT' ? this.jointHolderName().trim() : undefined,
        initialDeposit: this.initialDeposit() ?? undefined,
      })
      .subscribe({
        next: (account) => {
          this.submitting.set(false);
          this.toast.success('Account opened successfully.');
          this.router.navigateByUrl(`/accounts/${account.accountId}`);
        },
        error: () => {
          this.submitting.set(false);
        },
      });
  }

  cancel(): void {
    this.router.navigateByUrl('/dashboard');
  }
}
