import { Injectable, signal } from '@angular/core';
import { Toast, ToastKind } from '../models/toast.model';

const AUTO_DISMISS_MS = 3200;

/** Single active toast at a time, matching the design's behavior -- a new
 * one replaces whatever's showing rather than queuing. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly current = signal<Toast | null>(null);

  private nextId = 1;
  private timer?: ReturnType<typeof setTimeout>;

  show(message: string, kind: ToastKind = 'info'): void {
    clearTimeout(this.timer);
    this.current.set({ id: this.nextId++, message, kind });
    this.timer = setTimeout(() => this.current.set(null), AUTO_DISMISS_MS);
  }

  success(message: string): void {
    this.show(message, 'success');
  }

  danger(message: string): void {
    this.show(message, 'danger');
  }

  info(message: string): void {
    this.show(message, 'info');
  }

  dismiss(): void {
    clearTimeout(this.timer);
    this.current.set(null);
  }
}
