import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { Card } from '../../../shared/components/card/card';
import { AccountApiService } from '../../../core/api/account-api.service';
import { Account, LedgerEntry, maskAccountNumber } from '../../../core/models/account.model';
import { formatDateTime, formatInr } from '../../../core/utils/format.util';

interface ActivityItem {
  accountId: string;
  entry: LedgerEntry;
}

const ALL_ACCOUNTS = 'ALL';
const PAGE_SIZE = 10;
/** How many rows to pull per account when merging across accounts for the
 * "All accounts" view -- there's no cross-account ledger endpoint (each
 * account's ledger is fetched and sorted client-side), so this caps how far
 * back that merge looks. */
const ALL_ACCOUNTS_FETCH_SIZE = 50;

@Component({
  selector: 'app-transaction-history-page',
  imports: [FormsModule, Card],
  templateUrl: './transaction-history-page.html',
  styleUrl: './transaction-history-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionHistoryPage {
  private readonly accountApi = inject(AccountApiService);
  private readonly router = inject(Router);

  protected readonly accounts = signal<Account[]>([]);
  protected readonly selectedAccountId = signal<string>(ALL_ACCOUNTS);
  protected readonly loading = signal(true);

  protected readonly allItems = signal<ActivityItem[]>([]);
  protected readonly clientPage = signal(0);

  protected readonly serverPage = signal<{ items: ActivityItem[]; number: number; totalPages: number } | null>(null);

  protected readonly maskAccountNumber = maskAccountNumber;
  protected readonly formatInr = formatInr;
  protected readonly formatDateTime = formatDateTime;
  protected readonly ALL_ACCOUNTS = ALL_ACCOUNTS;

  protected readonly visibleItems = computed<ActivityItem[]>(() => {
    if (this.selectedAccountId() === ALL_ACCOUNTS) {
      const start = this.clientPage() * PAGE_SIZE;
      return this.allItems().slice(start, start + PAGE_SIZE);
    }
    return this.serverPage()?.items ?? [];
  });

  protected readonly totalClientPages = computed(() =>
    Math.max(1, Math.ceil(this.allItems().length / PAGE_SIZE)),
  );

  constructor() {
    this.accountApi.listMine().subscribe({
      next: (accounts) => {
        this.accounts.set(accounts);
        this.loadAll();
      },
      error: () => this.loading.set(false),
    });
  }

  onAccountChange(accountId: string): void {
    this.selectedAccountId.set(accountId);
    if (accountId === ALL_ACCOUNTS) {
      this.clientPage.set(0);
      if (this.allItems().length === 0) this.loadAll();
      return;
    }
    this.loadAccountPage(accountId, 0);
  }

  private loadAll(): void {
    const accounts = this.accounts();
    if (accounts.length === 0) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    forkJoin(
      accounts.map((a) =>
        this.accountApi.getLedger(a.accountId, 0, ALL_ACCOUNTS_FETCH_SIZE).pipe(
          map((page) => page.content.map((entry) => ({ accountId: a.accountId, entry }) as ActivityItem)),
          catchError(() => of([] as ActivityItem[])),
        ),
      ),
    ).subscribe((lists) => {
      const items = lists.flat();
      items.sort((a, b) => b.entry.createdAt.localeCompare(a.entry.createdAt));
      this.allItems.set(items);
      this.clientPage.set(0);
      this.loading.set(false);
    });
  }

  private loadAccountPage(accountId: string, page: number): void {
    this.loading.set(true);
    this.accountApi.getLedger(accountId, page, PAGE_SIZE).subscribe({
      next: (result) => {
        // Discard if the selected account (or page) has since moved on --
        // otherwise switching the dropdown quickly can leave one account's
        // rows showing under a different one.
        if (this.selectedAccountId() !== accountId) return;
        this.serverPage.set({
          items: result.content.map((entry) => ({ accountId, entry })),
          number: result.number,
          totalPages: result.totalPages,
        });
        this.loading.set(false);
      },
      error: () => {
        if (this.selectedAccountId() !== accountId) return;
        this.loading.set(false);
      },
    });
  }

  nextPage(): void {
    if (this.selectedAccountId() === ALL_ACCOUNTS) {
      if (this.clientPage() + 1 >= this.totalClientPages()) return;
      this.clientPage.update((p) => p + 1);
      return;
    }
    const page = this.serverPage();
    if (!page || page.number + 1 >= page.totalPages) return;
    this.loadAccountPage(this.selectedAccountId(), page.number + 1);
  }

  prevPage(): void {
    if (this.selectedAccountId() === ALL_ACCOUNTS) {
      if (this.clientPage() === 0) return;
      this.clientPage.update((p) => p - 1);
      return;
    }
    const page = this.serverPage();
    if (!page || page.number === 0) return;
    this.loadAccountPage(this.selectedAccountId(), page.number - 1);
  }

  currentPageLabel(): string {
    if (this.selectedAccountId() === ALL_ACCOUNTS) {
      return `Page ${this.clientPage() + 1} of ${this.totalClientPages()}`;
    }
    const page = this.serverPage();
    return page ? `Page ${page.number + 1} of ${page.totalPages || 1}` : 'Page 1';
  }

  hasNext(): boolean {
    if (this.selectedAccountId() === ALL_ACCOUNTS) {
      return this.clientPage() + 1 < this.totalClientPages();
    }
    const page = this.serverPage();
    return !!page && page.number + 1 < page.totalPages;
  }

  hasPrev(): boolean {
    if (this.selectedAccountId() === ALL_ACCOUNTS) {
      return this.clientPage() > 0;
    }
    return (this.serverPage()?.number ?? 0) > 0;
  }

  openReceipt(transactionId: string): void {
    this.router.navigateByUrl(`/receipt/${transactionId}`);
  }
}
