import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GATEWAY_URL } from '../config/api.config';
import { OtpResponse, Transaction, TransferRequest } from '../models/transaction.model';
import { SKIP_ERROR_HANDLING } from '../auth/auth.interceptor';

const BASE = `${GATEWAY_URL}/api/v1/transactions`;

@Injectable({ providedIn: 'root' })
export class TransactionApiService {
  private readonly http = inject(HttpClient);

  transfer(request: TransferRequest, idempotencyKey: string): Observable<Transaction> {
    return this.http.post<Transaction>(`${BASE}/transfer`, request, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
  }

  get(transactionId: string): Observable<Transaction> {
    return this.http.get<Transaction>(`${BASE}/${transactionId}`);
  }

  /** OtpController returns its {status, reason, attemptsRemaining} body on
   * 400/409/429 too, not RFC 9457 ProblemDetail -- callers read err.error
   * themselves rather than the global errorInterceptor's generic toast. */
  verifyOtp(transactionId: string, otp: string): Observable<OtpResponse> {
    return this.http.post<OtpResponse>(
      `${BASE}/${transactionId}/verify-otp`,
      { otp },
      { context: new HttpContext().set(SKIP_ERROR_HANDLING, true) },
    );
  }

  resendOtp(transactionId: string): Observable<OtpResponse> {
    return this.http.post<OtpResponse>(
      `${BASE}/${transactionId}/resend-otp`,
      {},
      { context: new HttpContext().set(SKIP_ERROR_HANDLING, true) },
    );
  }
}
