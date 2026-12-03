import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorKey } from '../core/http';
import { TPipe } from '../core/i18n/t.pipe';
import { AuthLayout } from './layout';

@Component({
  selector: 'app-forgot',
  imports: [FormsModule, RouterLink, TPipe, AuthLayout],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-layout [title]="'auth.forgotTitle' | t" [subtitle]="'auth.forgotBody' | t">
      @if (sent()) {
        <p class="rounded-card bg-success-soft p-4 text-sm font-semibold text-success-ink" role="status">{{ 'auth.resetSent' | t }}</p>
      } @else {
        <form class="space-y-4" (ngSubmit)="submit()">
          <div>
            <label class="label" for="email">{{ 'auth.email' | t }}</label>
            <input id="email" class="input" type="email" name="email" autocomplete="email" required [(ngModel)]="email" />
          </div>
          @if (error()) { <p class="field-error" role="alert">{{ error()! | t }}</p> }
          <button type="submit" class="btn-primary w-full" [disabled]="busy() || !email">{{ 'auth.sendReset' | t }}</button>
        </form>
      }
      <a routerLink="/connexion" class="btn-ghost mt-6">{{ 'auth.backToSignIn' | t }}</a>
    </app-auth-layout>`,
})
export class Forgot {
  private readonly auth = inject(AuthService);
  email = '';
  protected readonly busy = signal(false);
  protected readonly sent = signal(false);
  protected readonly error = signal<string | null>(null);
  async submit() {
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.requestReset(this.email.trim());
      this.sent.set(true); // même message que le compte existe ou non
    } catch (e) {
      this.error.set(errorKey(e) === 'errors.validation' ? 'validation.emailInvalid' : errorKey(e));
    } finally {
      this.busy.set(false);
    }
  }
}
