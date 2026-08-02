import { ChangeDetectionStrategy, Component, OnDestroy, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from '../sidebar/sidebar';
import { Topbar } from '../topbar/topbar';
import { BottomNav } from '../bottom-nav/bottom-nav';
import { IdleTimeoutService } from '../../../core/auth/idle-timeout.service';

/** Authenticated layout: desktop sidebar / mobile topbar+bottom-nav, both
 * always in the DOM and toggled with CSS media queries (simpler and more
 * robust than JS resize-listening) so there's no layout flash on resize.
 * Also owns the idle-timeout watcher's lifecycle: it only runs while an
 * authenticated layout is on screen. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, Sidebar, Topbar, BottomNav],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppShell implements OnDestroy {
  protected readonly idleTimeout = inject(IdleTimeoutService);

  constructor() {
    this.idleTimeout.start();
  }

  ngOnDestroy(): void {
    this.idleTimeout.stop();
  }
}
