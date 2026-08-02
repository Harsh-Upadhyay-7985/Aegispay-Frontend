import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-card',
  templateUrl: './card.html',
  styleUrl: './card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Card {
  /** 'default' matches every card in the design; 'dense' trims padding for
   * denser layouts (Account Lookup's detail/table cards). */
  readonly padding = input<'default' | 'dense'>('default');
}
