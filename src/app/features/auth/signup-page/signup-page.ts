import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Icon } from '../../../shared/components/icon/icon';
import { Button } from '../../../shared/components/button/button';
import { ThemeService } from '../../../core/services/theme.service';
import { RegistrationApiService } from '../../../core/api/registration-api.service';
import { AuthService } from '../../../core/auth/auth.service';
import { RegistrationOtpResponse } from '../../../core/models/registration.model';

type Step = 'details' | 'verify';

/**
 * Two steps, same shape as SendMoneyPage's form-then-OTP flow: collect
 * details, initiate (always the same generic ack -- see
 * RegistrationApiService.initiate), then verify the emailed code and choose
 * a password in one step. On success, auto-login with the credentials the
 * customer just chose rather than bouncing them to a separate Login page.
 */
@Component({
  selector: 'app-signup-page',
  imports: [FormsModule, Icon, Button],
  templateUrl: './signup-page.html',
  styleUrl: './signup-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignupPage {
  private readonly registrationApi = inject(RegistrationApiService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly theme = inject(ThemeService);

  protected readonly step = signal<Step>('details');

  protected readonly firstName = signal('');
  protected readonly lastName = signal('');
  protected readonly email = signal('');
  protected readonly phone = signal('');
  protected readonly detailsError = signal('');
  protected readonly submittingDetails = signal(false);

  protected readonly otp = signal('');
  protected readonly password = signal('');
  protected readonly confirmPassword = signal('');
  protected readonly verifyError = signal('');
  protected readonly verifying = signal(false);
  protected readonly resending = signal(false);
  protected readonly resendMessage = signal('');

  submitDetails(): void {
    if (!this.firstName().trim() || !this.lastName().trim()) {
      this.detailsError.set('Enter your first and last name.');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(this.email())) {
      this.detailsError.set('Enter a valid email address.');
      return;
    }

    this.detailsError.set('');
    this.submittingDetails.set(true);
    this.registrationApi
      .initiate({
        firstName: this.firstName().trim(),
        lastName: this.lastName().trim(),
        email: this.email().trim(),
        phone: this.phone().trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.submittingDetails.set(false);
          this.step.set('verify');
        },
        error: () => this.submittingDetails.set(false),
      });
  }

  backToDetails(): void {
    this.step.set('details');
  }

  submitVerify(): void {
    if (this.otp().length !== 6) {
      this.verifyError.set('Enter the 6-digit code.');
      return;
    }
    if (this.password().length < 8) {
      this.verifyError.set('Password must be at least 8 characters.');
      return;
    }
    if (this.password() !== this.confirmPassword()) {
      this.verifyError.set("Passwords don't match.");
      return;
    }

    this.verifyError.set('');
    this.verifying.set(true);
    this.registrationApi
      .complete({
        email: this.email().trim(),
        otp: this.otp(),
        password: this.password(),
        confirmPassword: this.confirmPassword(),
      })
      .subscribe({
        next: () => this.autoLogin(),
        error: (err: unknown) => this.handleVerifyOutcome(err),
      });
  }

  private autoLogin(): void {
    this.authService.login(this.email().trim(), this.password()).subscribe({
      next: () => {
        this.verifying.set(false);
        this.router.navigateByUrl('/dashboard');
      },
      error: () => {
        this.verifying.set(false);
        this.router.navigateByUrl('/login');
      },
    });
  }

  private handleVerifyOutcome(err: unknown): void {
    this.verifying.set(false);
    if (!(err instanceof HttpErrorResponse) || !err.error) {
      this.verifyError.set('Something went wrong. Please try again.');
      return;
    }
    const body = err.error as RegistrationOtpResponse;
    if (body.status === 'INVALID_OTP') {
      this.verifyError.set(
        body.attemptsRemaining !== null
          ? `Incorrect code. ${body.attemptsRemaining} attempt(s) remaining.`
          : 'Incorrect code.',
      );
      return;
    }
    if (body.status === 'CODE_EXPIRED') {
      this.verifyError.set('That code has expired. Request a new one below.');
      return;
    }
    if (body.status === 'ATTEMPTS_EXCEEDED') {
      this.verifyError.set('Too many incorrect attempts. Request a new code below.');
      return;
    }
    if (body.status === 'PASSWORD_MISMATCH') {
      this.verifyError.set("Passwords don't match.");
      return;
    }
    this.verifyError.set('Something went wrong. Please try again.');
  }

  resend(): void {
    this.resending.set(true);
    this.resendMessage.set('');
    this.verifyError.set('');
    this.registrationApi.resend(this.email().trim()).subscribe({
      next: () => {
        this.resending.set(false);
        this.resendMessage.set('A new code has been sent.');
      },
      error: (err: unknown) => {
        this.resending.set(false);
        const body = err instanceof HttpErrorResponse ? (err.error as RegistrationOtpResponse | null) : null;
        this.verifyError.set(
          body?.status === 'RESEND_LIMIT_EXCEEDED'
            ? "You've reached the resend limit. Please try again later."
            : 'Could not resend the code. Please try again.',
        );
      },
    });
  }

  goLogin(): void {
    this.router.navigateByUrl('/login');
  }

  goLanding(): void {
    this.router.navigateByUrl('/');
  }
}
