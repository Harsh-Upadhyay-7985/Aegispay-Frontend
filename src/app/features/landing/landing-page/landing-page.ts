import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Icon } from '../../../shared/components/icon/icon';
import { ThemeService } from '../../../core/services/theme.service';

interface Feature {
  icon: 'send' | 'lock' | 'check-circle' | 'home';
  title: string;
  body: string;
}

@Component({
  selector: 'app-landing-page',
  imports: [Icon],
  templateUrl: './landing-page.html',
  styleUrl: './landing-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingPage {
  private readonly router = inject(Router);
  protected readonly theme = inject(ThemeService);

  protected readonly trustItems = ['256-bit encryption', 'RBI-aligned safeguards', '24/7 fraud monitoring'];

  protected readonly features: Feature[] = [
    {
      icon: 'send',
      title: 'Instant Transfers',
      body: 'Send money to anyone in seconds, with a clear review step before anything moves.',
    },
    {
      icon: 'lock',
      title: 'Real-Time Fraud Protection',
      body: 'Unusual transfers are held and reviewed automatically, before money ever leaves your account.',
    },
    {
      icon: 'check-circle',
      title: 'Bank-Grade Security',
      body: "Sensitive transfers require a one-time verification code, so it's always really you.",
    },
    {
      icon: 'home',
      title: 'Clear Transaction History',
      body: 'Every credit and debit, laid out simply, so you always know where your money went.',
    },
  ];

  goLogin(): void {
    this.router.navigateByUrl('/login');
  }

  goSignup(): void {
    this.router.navigateByUrl('/signup');
  }
}
