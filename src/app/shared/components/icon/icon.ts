import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Fixed icon set translated from the design prototype's inline SVGs
 * (stroke="currentColor" throughout, so color follows the surrounding
 * text/CSS color -- no per-icon color prop needed). */
export type IconName =
  | 'shield'
  | 'home'
  | 'send'
  | 'plus'
  | 'search'
  | 'user'
  | 'lock'
  | 'sun'
  | 'moon'
  | 'check-circle'
  | 'x-circle'
  | 'clock'
  | 'check';

@Component({
  selector: 'app-icon',
  templateUrl: './icon.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input(20);
  readonly strokeWidth = input(1.8);
}
