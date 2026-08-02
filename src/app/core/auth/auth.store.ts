import { Injectable, computed, signal } from '@angular/core';
import { AppUser, Role, primaryRole } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  readonly accessToken = signal<string | null>(null);
  readonly user = signal<AppUser | null>(null);
  /** Epoch ms; drives the idle/session-expired flow rather than silent
   * refresh -- no refresh-token rotation implemented, by design. */
  readonly expiresAt = signal<number | null>(null);

  readonly isAuthenticated = computed(() => this.accessToken() !== null && this.user() !== null);
  readonly role = computed<Role | null>(() => {
    const u = this.user();
    return u ? primaryRole(u.roles) : null;
  });

  setSession(accessToken: string, user: AppUser, expiresAt: number): void {
    this.accessToken.set(accessToken);
    this.user.set(user);
    this.expiresAt.set(expiresAt);
  }

  clear(): void {
    this.accessToken.set(null);
    this.user.set(null);
    this.expiresAt.set(null);
  }
}
