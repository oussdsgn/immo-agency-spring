import { PasswordReveal } from '../shared/password-reveal';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorKey } from '../core/http';
import { TPipe } from '../core/i18n/t.pipe';
import { AuthLayout } from './layout';

/** Lien reçu par e-mail : /reinitialiser?token=… */
@Component({
  selector: 'app-reset',
  imports: [PasswordReveal, FormsModule, RouterLink, TPipe, AuthLayout],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-layout [title]="'auth.resetTitle' | t" [subtitle]="'auth.resetBody' | t">
      @if (done()) {
        <p class="rounded-card bg-success-soft p-4 text-sm font-semibold text-success-ink" role="status">{{ 'auth.resetDone' | t }}</p>
        <a routerLink="/connexion" class="btn-primary mt-6 w-full">{{ 'auth.signIn' | t }}</a>
      } @else if (!token()) {
        <p class="field-error" role="alert">{{ 'auth.resetInvalid' | t }}</p>
        <a routerLink="/mot-de-passe-oublie" class="btn-secondary mt-6">{{ 'auth.forgotTitle' | t }}</a>
      } @else {
        <form class="space-y-4" (ngSubmit)="submit()">
          <div>
            <label class="label" for="password">{{ 'auth.newPassword' | t }}</label>
            <app-password-reveal><input #pw id="password" class="input" type="password" name="password" autocomplete="new-password" minlength="8" maxlength="128" required [(ngModel)]="password" /></app-password-reveal>
            <p class="hint">{{ 'auth.passwordHint' | t }}</p>
          </div>
          @if (error()) { <p class="field-error" role="alert">{{ error()! | t }}</p> }
          <button type="submit" class="btn-primary w-full" [disabled]="busy()">{{ 'auth.resetSubmit' | t }}</button>
        </form>
      }
    </app-auth-layout>`,
})
export class Reset {
  private readonly auth = inject(AuthService);
  readonly token = input<string>('');
  password = '';
  protected readonly busy = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);
  async submit() {
    if (this.password.length < 8) return this.error.set('validation.passwordTooShort');
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.confirmReset(this.token(), this.password);
      this.done.set(true);
    } catch (e) {
      this.error.set(errorKey(e) === 'errors.validation' ? 'auth.resetInvalid' : errorKey(e));
    } finally {
      this.busy.set(false);
    }
  }
}
