import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Icon } from '../../../shared/components/icon/icon';
import { ThemeService } from '../../../core/services/theme.service';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthStore } from '../../../core/auth/auth.store';

interface KeycloakErrorBody {
  error?: string;
  error_description?: string;
}

/**
 * Resource Owner Password grant straight against Keycloak's token endpoint
 * -- the deliberate choice so this page actually logs
 * a user in rather than redirecting away to a Keycloak-hosted form.
 */
@Component({
  selector: 'app-login-page',
  imports: [FormsModule, Icon],
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly authStore = inject(AuthStore);
  protected readonly theme = inject(ThemeService);

  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly error = signal('');
  protected readonly submitting = signal(false);

  onSubmit(): void {
    if (!this.email() || !/\S+@\S+\.\S+/.test(this.email())) {
      this.error.set('Enter a valid email address.');
      return;
    }
    if (!this.password()) {
      this.error.set('Enter your password.');
      return;
    }

    this.error.set('');
    this.submitting.set(true);
    this.authService.login(this.email(), this.password()).subscribe({
      next: () => {
        this.submitting.set(false);
        this.router.navigateByUrl(this.landingRouteForRole());
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.error.set(this.toMessage(err));
      },
    });
  }

  goLanding(): void {
    this.router.navigateByUrl('/');
  }

  goSignup(): void {
    this.router.navigateByUrl('/signup');
  }

  private landingRouteForRole(): string {
    switch (this.authStore.role()) {
      case 'SUPPORT':
      case 'ADMIN':
        return '/lookup';
      case 'USER':
      default:
        return '/dashboard';
    }
  }

  private toMessage(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error as KeycloakErrorBody | null;
      if (body?.error === 'invalid_grant') {
        return 'Incorrect email or password.';
      }
      if (err.status === 0) {
        return 'Could not reach the authentication server. Check your connection and try again.';
      }
      return body?.error_description || 'Login failed. Please try again.';
    }
    return 'Login failed. Please try again.';
  }
}
