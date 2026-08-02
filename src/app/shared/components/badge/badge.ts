import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Status pills throughout the app (transaction status, account status,
 * role labels) -- all the same shape, different color pairing. */
export type BadgeTone = 'accent' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy';

@Component({
  selector: 'app-badge',
  templateUrl: './badge.html',
  styleUrl: './badge.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Badge {
  readonly tone = input<BadgeTone>('neutral');
}
