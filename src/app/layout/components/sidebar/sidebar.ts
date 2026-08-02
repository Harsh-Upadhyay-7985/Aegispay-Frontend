import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icon } from '../../../shared/components/icon/icon';
import { Avatar } from '../../../shared/components/avatar/avatar';
import { AuthStore } from '../../../core/auth/auth.store';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { roleLabel } from '../../../core/models/user.model';
import { NAV_ITEMS } from '../../nav-items';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, Icon, Avatar],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sidebar {
  protected readonly authStore = inject(AuthStore);
  protected readonly theme = inject(ThemeService);
  private readonly authService = inject(AuthService);

  protected readonly items = computed(() => {
    const role = this.authStore.role();
    if (!role) return [];
    return NAV_ITEMS.filter((item) => item.roles.includes(role));
  });

  protected readonly roleText = computed(() => roleLabel(this.authStore.role()));

  logout(): void {
    this.authService.logout();
  }
}
