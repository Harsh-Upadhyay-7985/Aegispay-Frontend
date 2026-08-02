import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastHost } from './shared/components/toast/toast';
import { ThemeService } from './core/services/theme.service';
import { AuthService } from './core/auth/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastHost],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  // Injected (not used directly here) so ThemeService's constructor effect
  // runs on app start and sets data-theme before first paint.
  private readonly theme = inject(ThemeService);

  constructor() {
    inject(AuthService).restoreSession();
  }
}
