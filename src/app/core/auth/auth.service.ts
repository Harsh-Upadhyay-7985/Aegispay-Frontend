import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';
import { KEYCLOAK_CLIENT_ID, KEYCLOAK_REALM, KEYCLOAK_URL } from '../config/api.config';
import { decodeJwtPayload } from '../utils/jwt.util';
import { AppUser, Role } from '../models/user.model';
import { AuthStore } from './auth.store';
import { SKIP_AUTH_HEADER, SKIP_ERROR_HANDLING } from './auth.interceptor';

const STORAGE_KEY = 'aegispay-session';

interface KeycloakTokenResponse {
  access_token: string;
  expires_in: number;
}

interface KeycloakClaims {
  sub: string;
  name?: string;
  preferred_username?: string;
  email?: string;
  realm_access?: { roles?: string[] };
}

/**
 * Resource Owner Password Credentials grant against Keycloak's token
 * endpoint directly -- the deliberate choice over an Authorization
 * Code+PKCE redirect, so the custom-built Login page actually does
 * something rather than being dead code in front of a Keycloak-hosted
 * redirect. Same pattern the Postman collection and chaos
 * scripts already use against this exact backend.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);

  login(email: string, password: string): Observable<void> {
    const body = new URLSearchParams({
      grant_type: 'password',
      client_id: KEYCLOAK_CLIENT_ID,
      username: email,
      password,
    });
    const url = `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/token`;
    return this.http
      .post<KeycloakTokenResponse>(url, body.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        // This request goes straight to Keycloak, not the gateway -- never
        // attach whatever stale bearer token might already be in the store,
        // and never let a failed login be treated as an expired session.
        context: new HttpContext().set(SKIP_AUTH_HEADER, true).set(SKIP_ERROR_HANDLING, true),
      })
      .pipe(
        tap((res) => {
          const expiresAt = Date.now() + res.expires_in * 1000;
          const user = this.toUser(res.access_token);
          this.store.setSession(res.access_token, user, expiresAt);
          this.persist(res.access_token, expiresAt);
        }),
        // Callers only care that it succeeded or threw, not the raw token response.
        map(() => void 0),
      );
  }

  logout(): void {
    this.store.clear();
    sessionStorage.removeItem(STORAGE_KEY);
    this.router.navigateByUrl('/');
  }

  /** Called once at app start (see App component) -- restores a still-valid
   * session across a page reload, or clears a stale/expired one. */
  restoreSession(): void {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const { accessToken, expiresAt } = JSON.parse(raw) as { accessToken: string; expiresAt: number };
      if (expiresAt <= Date.now()) {
        sessionStorage.removeItem(STORAGE_KEY);
        return;
      }
      const user = this.toUser(accessToken);
      if (user) {
        this.store.setSession(accessToken, user, expiresAt);
      }
    } catch {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }

  /** True once expiresAt has passed -- ErrorInterceptor and IdleTimeoutService
   * both funnel into this same check before routing to /session-expired. */
  isSessionExpired(): boolean {
    const expiresAt = this.store.expiresAt();
    return expiresAt !== null && expiresAt <= Date.now();
  }

  private persist(accessToken: string, expiresAt: number): void {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ accessToken, expiresAt }));
  }

  private toUser(accessToken: string): AppUser {
    const claims = decodeJwtPayload<KeycloakClaims>(accessToken);
    const roles = (claims?.realm_access?.roles ?? []).filter((r): r is Role =>
      ['USER', 'SUPPORT', 'ADMIN'].includes(r),
    );
    return {
      sub: claims?.sub ?? '',
      name: claims?.name ?? claims?.preferred_username ?? '',
      email: claims?.email ?? '',
      roles,
    };
  }
}
