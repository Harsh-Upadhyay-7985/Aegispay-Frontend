import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GATEWAY_URL } from '../config/api.config';
import { Account, BalanceResponse, CreateAccountRequest, LedgerEntry } from '../models/account.model';
import { Page } from '../models/page.model';

const BASE = `${GATEWAY_URL}/api/v1/accounts`;

@Injectable({ providedIn: 'root' })
export class AccountApiService {
  private readonly http = inject(HttpClient);

  create(request?: CreateAccountRequest): Observable<Account> {
    return this.http.post<Account>(BASE, request ?? {});
  }

  listMine(): Observable<Account[]> {
    return this.http.get<Account[]>(BASE);
  }

  search(query: string, page = 0, size = 20): Observable<Page<Account>> {
    const params = new HttpParams().set('q', query).set('page', page).set('size', size);
    return this.http.get<Page<Account>>(`${BASE}/search`, { params });
  }

  getBalance(accountId: string): Observable<BalanceResponse> {
    return this.http.get<BalanceResponse>(`${BASE}/${accountId}/balance`);
  }

  getLedger(accountId: string, page = 0, size = 20): Observable<Page<LedgerEntry>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<Page<LedgerEntry>>(`${BASE}/${accountId}/ledger`, { params });
  }

  block(accountId: string): Observable<Account> {
    return this.http.post<Account>(`${BASE}/${accountId}/block`, {});
  }

  unblock(accountId: string): Observable<Account> {
    return this.http.post<Account>(`${BASE}/${accountId}/unblock`, {});
  }
}
