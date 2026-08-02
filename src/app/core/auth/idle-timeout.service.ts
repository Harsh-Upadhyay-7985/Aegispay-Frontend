import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthStore } from './auth.store';

const WARNING_AFTER_MS = 300_000; // 5 min
const LOGOUT_AFTER_MS = 360_000; // 6 min
const CHECK_INTERVAL_MS = 1_000;
const ACTIVITY_EVENTS = ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'] as const;

/**
 * Started once from AppShell (only relevant once authenticated). Pure UX
 * layer on top of the real session expiry AuthService tracks -- this can
 * only log the user out sooner than the token would anyway, never keep an
 * actually-expired session alive. Signal writes here drive change detection
 * directly (this app is zoneless -- no NgZone dance needed).
 */
@Injectable({ providedIn: 'root' })
export class IdleTimeoutService {
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  readonly idleWarning = signal(false);

  private lastActivity = Date.now();
  private intervalId?: ReturnType<typeof setInterval>;
  private readonly boundMarkActivity = () => this.markActivity();

  start(): void {
    if (this.intervalId) return; // already running
    this.lastActivity = Date.now();
    ACTIVITY_EVENTS.forEach((evt) => window.addEventListener(evt, this.boundMarkActivity));
    this.intervalId = setInterval(() => this.tick(), CHECK_INTERVAL_MS);
  }

  stop(): void {
    ACTIVITY_EVENTS.forEach((evt) => window.removeEventListener(evt, this.boundMarkActivity));
    clearInterval(this.intervalId);
    this.intervalId = undefined;
    this.idleWarning.set(false);
  }

  private markActivity(): void {
    this.lastActivity = Date.now();
    if (this.idleWarning()) {
      this.idleWarning.set(false);
    }
  }

  private tick(): void {
    if (!this.authStore.isAuthenticated()) return;
    const elapsed = Date.now() - this.lastActivity;
    if (elapsed > LOGOUT_AFTER_MS) {
      this.stop();
      this.authStore.clear();
      sessionStorage.removeItem('aegispay-session');
      this.router.navigateByUrl('/session-expired');
    } else if (elapsed > WARNING_AFTER_MS && !this.idleWarning()) {
      this.idleWarning.set(true);
    }
  }
}
