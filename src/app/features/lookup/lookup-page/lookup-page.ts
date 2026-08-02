import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Card } from '../../../shared/components/card/card';
import { Badge } from '../../../shared/components/badge/badge';
import { Button } from '../../../shared/components/button/button';
import { Icon } from '../../../shared/components/icon/icon';
import { AccountApiService } from '../../../core/api/account-api.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { Account, LedgerEntry, accountTypeLabel, maskAccountNumber } from '../../../core/models/account.model';
import { Page } from '../../../core/models/page.model';
import { formatDateTime, formatInr } from '../../../core/utils/format.util';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-lookup-page',
  imports: [FormsModule, Card, Badge, Button, Icon],
  templateUrl: './lookup-page.html',
  styleUrl: './lookup-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LookupPage {
  private readonly accountApi = inject(AccountApiService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  protected readonly authStore = inject(AuthStore);

  protected readonly query = signal('');
  protected readonly results = signal<Page<Account> | null>(null);
  protected readonly searching = signal(false);
  protected readonly searchError = signal('');
  protected readonly hasSearched = signal(false);

  protected readonly selected = signal<Account | null>(null);
  protected readonly ledger = signal<Page<LedgerEntry> | null>(null);
  protected readonly ledgerLoading = signal(false);
  protected readonly blockActionPending = signal(false);

  protected readonly accountTypeLabel = accountTypeLabel;
  protected readonly maskAccountNumber = maskAccountNumber;
  protected readonly formatInr = formatInr;
  protected readonly formatDateTime = formatDateTime;

  search(page = 0): void {
    if (this.searching()) return; // Enter-key resubmission isn't blocked by the button's [disabled]
    const q = this.query().trim();
    if (!q) {
      this.searchError.set('Enter an account number, name, or email to search.');
      return;
    }
    this.searchError.set('');
    this.searching.set(true);
    this.accountApi.search(q, page, PAGE_SIZE).subscribe({
      next: (result) => {
        this.results.set(result);
        this.searching.set(false);
        this.hasSearched.set(true);
      },
      error: () => {
        this.searching.set(false);
        this.hasSearched.set(true);
      },
    });
  }

  nextPage(): void {
    const r = this.results();
    if (!r || r.number + 1 >= r.totalPages) return;
    this.search(r.number + 1);
  }

  prevPage(): void {
    const r = this.results();
    if (!r || r.number === 0) return;
    this.search(r.number - 1);
  }

  select(account: Account): void {
    this.selected.set(account);
    this.loadLedger(account.accountId);
  }

  closeDetail(): void {
    this.selected.set(null);
    this.ledger.set(null);
  }

  private loadLedger(accountId: string): void {
    this.ledgerLoading.set(true);
    this.accountApi.getLedger(accountId, 0, 10).subscribe({
      next: (result) => {
        // Discard if a different account is now selected -- otherwise
        // clicking quickly between two search results can leave the first
        // account's ledger showing under the second account's detail header.
        if (this.selected()?.accountId !== accountId) return;
        this.ledger.set(result);
        this.ledgerLoading.set(false);
      },
      error: () => {
        if (this.selected()?.accountId !== accountId) return;
        this.ledgerLoading.set(false);
      },
    });
  }

  toggleBlock(): void {
    const account = this.selected();
    if (!account) return;
    this.blockActionPending.set(true);
    const call = account.status === 'BLOCKED' ? this.accountApi.unblock(account.accountId) : this.accountApi.block(account.accountId);
    call.subscribe({
      next: (updated) => {
        this.blockActionPending.set(false);
        this.selected.set(updated);
        this.patchResult(updated);
        this.toast.success(updated.status === 'BLOCKED' ? 'Account frozen.' : 'Account unfrozen.');
      },
      error: () => this.blockActionPending.set(false),
    });
  }

  private patchResult(updated: Account): void {
    const r = this.results();
    if (!r) return;
    this.results.set({
      ...r,
      content: r.content.map((a) => (a.accountId === updated.accountId ? updated : a)),
    });
  }

  openReceipt(transactionId: string): void {
    this.router.navigateByUrl(`/receipt/${transactionId}`);
  }
}
