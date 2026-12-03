import { PasswordReveal } from '../shared/password-reveal';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorKey, problem } from '../core/http';
import { TPipe } from '../core/i18n/t.pipe';
import { Occupancy } from '../core/models';
import { AuthLayout } from './layout';

@Component({
  selector: 'app-sign-up',
  imports: [PasswordReveal, FormsModule, RouterLink, TPipe, AuthLayout],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-layout [title]="'auth.signUpTitle' | t">
      <form class="space-y-4" (ngSubmit)="submit()" novalidate>
        <div>
          <label class="label" for="name">{{ 'auth.fullName' | t }}</label>
          <input id="name" class="input" name="name" autocomplete="name" maxlength="120" required [(ngModel)]="fullName" />
        </div>
        <div>
          <label class="label" for="email">{{ 'auth.email' | t }}</label>
          <input id="email" class="input" type="email" name="email" autocomplete="email" inputmode="email" maxlength="254" required [(ngModel)]="email"
            [attr.aria-invalid]="fieldErr('email') ? true : null" />
          @if (fieldErr('email')) { <p class="field-error">{{ 'validation.emailInvalid' | t }}</p> }
        </div>
        <div>
          <label class="label" for="phone">{{ 'auth.phone' | t }} <span class="font-normal text-muted">({{ 'common.optional' | t }})</span></label>
          <input id="phone" class="input" type="tel" name="phone" autocomplete="tel" inputmode="tel" maxlength="30" [(ngModel)]="phone"
            [attr.aria-invalid]="fieldErr('phone') ? true : null" />
          @if (fieldErr('phone')) { <p class="field-error">{{ 'validation.phoneInvalid' | t }}</p> }
        </div>
        <div>
          <label class="label" for="password">{{ 'auth.password' | t }}</label>
          <app-password-reveal><input #pw id="password" class="input" type="password" name="password" autocomplete="new-password" minlength="8" maxlength="128" required [(ngModel)]="password" /></app-password-reveal>
          <p class="hint">{{ 'auth.passwordHint' | t }}</p>
        </div>
        <div>
          <label class="label" for="code">{{ 'auth.unitCode' | t }} <span class="font-normal text-muted">({{ 'common.optional' | t }})</span></label>
          <input id="code" class="input font-mono tracking-[0.2em] uppercase" name="code" maxlength="8" autocomplete="off" autocapitalize="characters" [(ngModel)]="code"
            [attr.aria-invalid]="codeError() ? true : null" />
          <p class="hint">{{ 'auth.unitCodeHint' | t }}</p>
          @if (codeError()) { <p class="field-error">{{ codeError()! | t }}</p> }
        </div>
        @if (code) {
          <fieldset>
            <legend class="label">{{ 'auth.occupancy' | t }}</legend>
            <div class="flex gap-2">
              @for (o of occupancies; track o) {
                <button type="button" class="chip" [attr.aria-pressed]="occupancy === o" (click)="occupancy = o">{{ 'properties.role.' + o.toLowerCase() | t }}</button>
              }
            </div>
          </fieldset>
        }
        @if (error()) { <p class="field-error" role="alert">{{ error()! | t }}</p> }
        <button type="submit" class="btn-primary w-full" [disabled]="busy()">{{ (busy() ? 'common.loading' : 'auth.createAccount') | t }}</button>
      </form>
      <p class="mt-6 text-center text-sm text-muted">{{ 'auth.haveAccount' | t }}
        <a routerLink="/connexion" class="font-bold text-brand-ink hover:underline">{{ 'auth.signIn' | t }}</a></p>
    </app-auth-layout>`,
})
export class SignUp {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly occupancies: Occupancy[] = ['OWNER', 'TENANT'];
  fullName = '';
  email = '';
  phone = '';
  password = '';
  code = '';
  occupancy: Occupancy = 'OWNER';
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly codeError = signal<string | null>(null);
  protected readonly fields = signal<Record<string, string>>({});

  fieldErr(name: string) { return this.fields()[name]; }

  async submit() {
    this.error.set(null);
    this.codeError.set(null);
    this.fields.set({});
    if (this.fullName.trim().length < 1) return this.error.set('validation.nameRequired');
    if (this.password.length < 8) return this.error.set('validation.passwordTooShort');
    const code = this.code.trim().toUpperCase();
    if (code && !/^[A-Z0-9]{8}$/.test(code)) return this.codeError.set('validation.codeFormat');
    this.busy.set(true);
    try {
      const user = await this.auth.register({
        fullName: this.fullName.trim(), email: this.email.trim(), password: this.password,
        phone: this.phone.trim() || null, unitCode: code || null, occupancy: code ? this.occupancy : null,
      });
      void this.router.navigateByUrl(this.auth.home(user));
    } catch (e) {
      const p = problem(e);
      if (p.code === 'invalid_code') this.codeError.set('errors.invalidCode');
      else {
        this.fields.set(p.fields ?? {});
        this.error.set(errorKey(e) === 'auth.invalidCredentials' ? 'errors.unknown' : errorKey(e));
      }
    } finally {
      this.busy.set(false);
    }
  }
}
