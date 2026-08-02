import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Icon } from '../../../shared/components/icon/icon';
import { Button } from '../../../shared/components/button/button';
import { AuthStore } from '../../../core/auth/auth.store';

@Component({
  selector: 'app-access-denied-page',
  imports: [Icon, Button],
  templateUrl: './access-denied-page.html',
  styleUrl: '../status-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccessDeniedPage {
  private readonly router = inject(Router);
  private readonly authStore = inject(AuthStore);

  goHome(): void {
    if (!this.authStore.isAuthenticated()) {
      this.router.navigateByUrl('/');
      return;
    }
    switch (this.authStore.role()) {
      case 'SUPPORT':
      case 'ADMIN':
        this.router.navigateByUrl('/lookup');
        break;
      default:
        this.router.navigateByUrl('/dashboard');
    }
  }
}
