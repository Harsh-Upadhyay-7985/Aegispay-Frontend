import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GATEWAY_URL } from '../config/api.config';
import {
  CompleteRegistrationRequest,
  InitiateRegistrationRequest,
  RegistrationAckResponse,
  RegistrationOtpResponse,
} from '../models/registration.model';
import { SKIP_ERROR_HANDLING } from '../auth/auth.interceptor';

const BASE = `${GATEWAY_URL}/api/v1/registrations`;

@Injectable({ providedIn: 'root' })
export class RegistrationApiService {
  private readonly http = inject(HttpClient);

  /** Public, self-serve initiate -- always the same generic ack, whether or
   * not the email is actually eligible (enumeration-safe by design). */
  initiate(request: InitiateRegistrationRequest): Observable<RegistrationAckResponse> {
    return this.http.post<RegistrationAckResponse>(BASE, request);
  }

  /** SUPPORT/ADMIN-only -- same underlying flow as initiate, the customer
   * still completes it themselves via complete(). */
  invite(request: InitiateRegistrationRequest): Observable<RegistrationAckResponse> {
    return this.http.post<RegistrationAckResponse>(`${BASE}/invite`, request);
  }

  /** Error body is OtpResponse-shaped, not ProblemDetail -- same reason
   * TransactionApiService.resendOtp skips the global error interceptor. */
  resend(email: string): Observable<RegistrationAckResponse> {
    return this.http.post<RegistrationAckResponse>(
      `${BASE}/resend`,
      { email },
      { context: new HttpContext().set(SKIP_ERROR_HANDLING, true) },
    );
  }

  complete(request: CompleteRegistrationRequest): Observable<RegistrationOtpResponse> {
    return this.http.post<RegistrationOtpResponse>(`${BASE}/complete`, request, {
      context: new HttpContext().set(SKIP_ERROR_HANDLING, true),
    });
  }
}
