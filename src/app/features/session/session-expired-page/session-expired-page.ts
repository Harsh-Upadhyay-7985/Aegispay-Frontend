import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Icon } from '../../../shared/components/icon/icon';
import { Button } from '../../../shared/components/button/button';

@Component({
  selector: 'app-session-expired-page',
  imports: [Icon, Button],
  templateUrl: './session-expired-page.html',
  styleUrl: '../status-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SessionExpiredPage {
  private readonly router = inject(Router);

  goLogin(): void {
    this.router.navigateByUrl('/login');
  }
}
