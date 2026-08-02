import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { Card } from '../../../shared/components/card/card';
import { Badge } from '../../../shared/components/badge/badge';
import { Icon } from '../../../shared/components/icon/icon';
import { Button } from '../../../shared/components/button/button';
import { AccountApiService } from '../../../core/api/account-api.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { Account, LedgerEntry, accountTypeLabel, maskAccountNumber } from '../../../core/models/account.model';
import { formatDateTime, formatInr } from '../../../core/utils/format.util';

interface ActivityItem {
  accountId: string;
  entry: LedgerEntry;
}

@Component({
  selector: 'app-dashboard-page',
  imports: [Card, Badge, Icon, Button],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage {
  private readonly accountApi = inject(AccountApiService);
  private readonly router = inject(Router);
  protected readonly authStore = inject(AuthStore);

  protected readonly accounts = signal<Account[]>([]);
  protected readonly activity = signal<ActivityItem[]>([]);
  protected readonly loading = signal(true);

  // Display-only aggregate (never sent back to the server) -- rounded to
  // paise so summing several balances can't show a stray fractional artifact
  // from plain IEEE-754 addition (e.g. 0.1 + 0.2), matching this app's
  // money-is-never-raw-float-arithmetic rule even for a read-only total.
  protected readonly totalBalance = computed(
    () => Math.round(this.accounts().reduce((sum, a) => sum + a.balance, 0) * 100) / 100,
  );

  protected readonly accountTypeLabel = accountTypeLabel;
  protected readonly maskAccountNumber = maskAccountNumber;
  protected readonly formatInr = formatInr;
  protected readonly formatDateTime = formatDateTime;

  constructor() {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.accountApi
      .listMine()
      .pipe(
        switchMap((accounts) => {
          this.accounts.set(accounts);
          if (accounts.length === 0) return of([] as ActivityItem[]);
          return forkJoin(
            accounts.map((a) =>
              this.accountApi.getLedger(a.accountId, 0, 5).pipe(
                map((page) => page.content.map((entry) => ({ accountId: a.accountId, entry }) as ActivityItem)),
                catchError(() => of([] as ActivityItem[])),
              ),
            ),
          ).pipe(map((lists) => lists.flat()));
        }),
      )
      .subscribe({
        next: (items) => {
          items.sort((a, b) => b.entry.createdAt.localeCompare(a.entry.createdAt));
          this.activity.set(items.slice(0, 8));
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  openAccount(id: string): void {
    this.router.navigateByUrl(`/accounts/${id}`);
  }

  openReceipt(transactionId: string): void {
    this.router.navigateByUrl(`/receipt/${transactionId}`);
  }

  goNewAccount(): void {
    this.router.navigateByUrl('/accounts/new');
  }

  goSend(): void {
    this.router.navigateByUrl('/send');
  }

  goAddMoney(): void {
    this.router.navigateByUrl('/add-money');
  }
}
