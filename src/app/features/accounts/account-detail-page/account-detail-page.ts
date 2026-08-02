import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Card } from '../../../shared/components/card/card';
import { Badge } from '../../../shared/components/badge/badge';
import { Button } from '../../../shared/components/button/button';
import { AccountApiService } from '../../../core/api/account-api.service';
import { Account, LedgerEntry, accountTypeLabel, maskAccountNumber } from '../../../core/models/account.model';
import { Page } from '../../../core/models/page.model';
import { formatDateTime, formatInr } from '../../../core/utils/format.util';

const PAGE_SIZE = 10;

/** No GET /accounts/{id} exists on the backend (by design -- see
 * AccountController) -- an owner's own account details only ever come back
 * from `GET /accounts` (list mine). This page finds the account in that
 * list by id, so it only ever renders accounts the signed-in user owns. */
@Component({
  selector: 'app-account-detail-page',
  imports: [Card, Badge, Button],
  templateUrl: './account-detail-page.html',
  styleUrl: './account-detail-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountDetailPage {
  readonly id = input.required<string>();

  private readonly accountApi = inject(AccountApiService);
  private readonly router = inject(Router);

  protected readonly account = signal<Account | null>(null);
  protected readonly notFound = signal(false);
  protected readonly loading = signal(true);
  protected readonly ledger = signal<Page<LedgerEntry> | null>(null);
  protected readonly ledgerLoading = signal(false);
  protected readonly ledgerPage = signal(0);

  protected readonly accountTypeLabel = accountTypeLabel;
  protected readonly maskAccountNumber = maskAccountNumber;
  protected readonly formatInr = formatInr;
  protected readonly formatDateTime = formatDateTime;

  constructor() {
    effect(() => {
      const id = this.id();
      this.ledgerPage.set(0);
      this.load(id);
    });
  }

  private load(id: string): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.accountApi.listMine().subscribe({
      next: (accounts) => {
        // Discard if a newer id is now active (e.g. the user navigated to a
        // different account before this in-flight request resolved) --
        // otherwise a slow response for the *previous* account can land last
        // and overwrite the correctly-loaded data for the current one.
        if (this.id() !== id) return;
        const found = accounts.find((a) => a.accountId === id) ?? null;
        this.account.set(found);
        this.notFound.set(!found);
        this.loading.set(false);
        if (found) {
          this.loadLedger(id, 0);
        }
      },
      error: () => {
        if (this.id() !== id) return;
        this.loading.set(false);
        this.notFound.set(true);
      },
    });
  }

  private loadLedger(id: string, page: number): void {
    this.ledgerLoading.set(true);
    this.accountApi.getLedger(id, page, PAGE_SIZE).subscribe({
      next: (result) => {
        if (this.id() !== id) return;
        this.ledger.set(result);
        this.ledgerLoading.set(false);
      },
      error: () => {
        if (this.id() !== id) return;
        this.ledgerLoading.set(false);
      },
    });
  }

  nextPage(): void {
    const ledger = this.ledger();
    if (!ledger || ledger.number + 1 >= ledger.totalPages) return;
    const page = ledger.number + 1;
    this.ledgerPage.set(page);
    this.loadLedger(this.id(), page);
  }

  prevPage(): void {
    const ledger = this.ledger();
    if (!ledger || ledger.number === 0) return;
    const page = ledger.number - 1;
    this.ledgerPage.set(page);
    this.loadLedger(this.id(), page);
  }

  goSend(): void {
    this.router.navigate(['/send'], { queryParams: { senderAccountId: this.id() } });
  }

  goAddMoney(): void {
    this.router.navigate(['/add-money'], { queryParams: { accountId: this.id() } });
  }

  openReceipt(transactionId: string): void {
    this.router.navigateByUrl(`/receipt/${transactionId}`);
  }

  goDashboard(): void {
    this.router.navigateByUrl('/dashboard');
  }
}
