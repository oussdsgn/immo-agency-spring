import { PasswordReveal } from '../shared/password-reveal';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorKey } from '../core/http';
import { ServerWake } from '../core/server-wake';
import { TPipe } from '../core/i18n/t.pipe';
import { AuthLayout } from './layout';

@Component({
  selector: 'app-sign-in',
  imports: [PasswordReveal, FormsModule, RouterLink, TPipe, AuthLayout],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-layout [title]="'auth.signInTitle' | t" [subtitle]="'auth.body' | t">
      <form class="space-y-4" (ngSubmit)="submit()" novalidate>
        <div>
          <label class="label" for="email">{{ 'auth.email' | t }}</label>
          <input id="email" class="input" type="email" name="email" autocomplete="email" inputmode="email" required [(ngModel)]="email" />
        </div>
        <div>
          <div class="flex items-baseline justify-between">
            <label class="label" for="password">{{ 'auth.password' | t }}</label>
            <a routerLink="/mot-de-passe-oublie" class="text-xs link">{{ 'auth.forgot' | t }}</a>
          </div>
          <app-password-reveal><input #pw id="password" class="input" type="password" name="password" autocomplete="current-password" required [(ngModel)]="password" /></app-password-reveal>
        </div>
        @if (error()) { <p class="field-error" role="alert">{{ error()! | t }}</p> }
        <button type="submit" class="btn-primary w-full" [disabled]="busy() || !email || !password">{{ (busy() ? 'common.loading' : 'auth.signIn') | t }}</button>
        @if (busy() && wake.waking()) { <p class="text-center text-sm text-muted" role="status">{{ 'auth.serverWaking' | t }}</p> }
      </form>
      <p class="mt-6 text-center text-sm text-muted">{{ 'auth.noAccount' | t }}
        <a routerLink="/inscription" class="font-bold text-brand-ink hover:underline">{{ 'auth.createAccount' | t }}</a></p>
      <p class="mt-3 text-center text-xs text-muted">{{ 'auth.staffLink' | t }}
        <a routerLink="/agence/connexion" class="font-semibold text-ink-soft underline">{{ 'auth.staffSpace' | t }}</a></p>
    </app-auth-layout>`,
})
export class SignIn {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly wake = inject(ServerWake);
  email = '';
  password = '';
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  async submit() {
    if (!this.email || !this.password) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      const user = await this.auth.login({ email: this.email.trim(), password: this.password });
      void this.router.navigateByUrl(this.auth.home(user));
    } catch (e) {
      const k = errorKey(e);
      this.error.set(k === 'errors.validation' ? 'auth.invalidCredentials' : k);
    } finally {
      this.busy.set(false);
    }
  }
}
