import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Card } from '../../../shared/components/card/card';
import { Button } from '../../../shared/components/button/button';
import { RegistrationApiService } from '../../../core/api/registration-api.service';

/** ADMIN/SUPPORT-only half of the unified registration flow -- this only
 * ever sends the invite; the customer completes their own registration via
 * the public Sign-Up page's verify step, same as self-serve. */
@Component({
  selector: 'app-onboard-page',
  imports: [FormsModule, Card, Button],
  templateUrl: './onboard-page.html',
  styleUrl: './onboard-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OnboardPage {
  private readonly registrationApi = inject(RegistrationApiService);

  protected readonly firstName = signal('');
  protected readonly lastName = signal('');
  protected readonly email = signal('');
  protected readonly phone = signal('');
  protected readonly error = signal('');
  protected readonly submitting = signal(false);
  protected readonly invitedEmail = signal('');

  onSubmit(): void {
    if (!this.firstName().trim() || !this.lastName().trim()) {
      this.error.set("Enter the customer's first and last name.");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(this.email())) {
      this.error.set('Enter a valid email address.');
      return;
    }

    this.error.set('');
    this.submitting.set(true);
    const email = this.email().trim();
    this.registrationApi
      .invite({
        firstName: this.firstName().trim(),
        lastName: this.lastName().trim(),
        email,
        phone: this.phone().trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.invitedEmail.set(email);
        },
        error: () => this.submitting.set(false),
      });
  }

  sendAnother(): void {
    this.firstName.set('');
    this.lastName.set('');
    this.email.set('');
    this.phone.set('');
    this.invitedEmail.set('');
  }
}
