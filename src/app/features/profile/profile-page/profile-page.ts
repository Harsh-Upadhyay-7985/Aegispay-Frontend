import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Card } from '../../../shared/components/card/card';
import { Badge } from '../../../shared/components/badge/badge';
import { Avatar } from '../../../shared/components/avatar/avatar';
import { Button } from '../../../shared/components/button/button';
import { AuthStore } from '../../../core/auth/auth.store';
import { AuthService } from '../../../core/auth/auth.service';
import { roleLabel } from '../../../core/models/user.model';
import { KEYCLOAK_REALM, KEYCLOAK_URL } from '../../../core/config/api.config';

/**
 * There's no PATCH /profile endpoint on any service (a deliberate
 * omission): identity fields come entirely from the JWT that
 * Keycloak issues, so the one real "edit profile" action is Keycloak's own
 * self-service account console, not a form this app owns.
 */
@Component({
  selector: 'app-profile-page',
  imports: [Card, Badge, Avatar, Button],
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePage {
  protected readonly authStore = inject(AuthStore);
  private readonly authService = inject(AuthService);

  protected readonly accountConsoleUrl = `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}/account`;
  protected readonly roleLabel = roleLabel;

  logout(): void {
    this.authService.logout();
  }
}
