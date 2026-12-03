import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { errorKey } from '../core/http';
import { I18n } from '../core/i18n/i18n.service';
import { TPipe } from '../core/i18n/t.pipe';
import { PreferencesDto } from '../core/models';
import { Icon } from '../shared/icon';
import { LangSwitch } from '../shared/lang-switch';
import { Toasts } from '../shared/toast';
import { ResidentStore } from './store';

@Component({
  selector: 'app-profile',
  imports: [FormsModule, RouterLink, TPipe, Icon, LangSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let u = auth.user()!;
    <h1 class="page-title">{{ 'profile.title' | t }}</h1>
    <div class="card mt-5 flex items-center gap-4 p-5">
      <span class="grid size-14 place-items-center rounded-full bg-brand-soft text-xl font-extrabold text-brand-ink">{{ initials() }}</span>
      <div class="min-w-0"><p class="truncate text-lg font-bold text-ink">{{ u.fullName }}</p>
        <p class="text-sm text-muted">{{ 'profile.liveAccount' | t }} · {{ 'profile.memberSince' | t }} {{ i18n.date(u.createdAt) }}</p></div>
    </div>

    <section class="card mt-5 p-5" aria-labelledby="info">
      <h2 id="info" class="section-title">{{ 'profile.personalInfo' | t }}</h2>
      <form class="mt-4 space-y-4" (ngSubmit)="save()">
        <div><label class="label" for="fn">{{ 'auth.fullName' | t }}</label><input id="fn" name="fn" class="input" maxlength="120" [(ngModel)]="fullName" /></div>
        <div><label class="label" for="ph">{{ 'profile.phone' | t }}</label><input id="ph" name="ph" class="input" type="tel" maxlength="30" [(ngModel)]="phone" /></div>
        <div><p class="label">{{ 'profile.email' | t }}</p><p class="text-sm text-ink-soft" dir="ltr">{{ u.email }}</p></div>
        @if (error()) { <p class="field-error" role="alert">{{ error()! | t }}</p> }
        <button type="submit" class="btn-secondary" [disabled]="busy()">{{ 'profile.save' | t }}</button>
      </form>
    </section>

    <section class="card mt-5 p-5" aria-labelledby="prefs">
      <h2 id="prefs" class="section-title">{{ 'profile.notificationPrefs' | t }}</h2>
      <p class="hint">{{ 'profile.prefsServer' | t }}</p>
      @if (prefs(); as p) {
        <div class="mt-3 divide-y divide-line">
          @for (k of prefKeys; track k) {
            <label class="flex cursor-pointer items-center justify-between gap-4 py-3">
              <span><span class="block font-semibold text-ink">{{ 'profile.prefs.' + k | t }}</span><span class="block text-xs text-muted">{{ 'profile.prefs.' + k + 'Hint' | t }}</span></span>
              <input type="checkbox" role="switch" class="size-5 accent-brand" [checked]="p[k]" (change)="toggle(k, $any($event.target).checked)" />
            </label>
          }
        </div>
      }
    </section>

    <section class="card mt-5 divide-y divide-line">
      <div class="flex items-center justify-between p-4"><span class="font-semibold text-ink">{{ 'language.label' | t }}</span><app-lang-switch /></div>
      <a routerLink="/biens" class="flex items-center justify-between p-4 hover:bg-sunken"><span class="font-semibold text-ink">{{ 'profile.myProperties' | t }}</span><app-icon name="ChevronRight" class="flip-rtl text-muted" /></a>
      <a routerLink="/bienvenue" (click)="replay()" class="flex items-center justify-between p-4 hover:bg-sunken"><span class="font-semibold text-ink">{{ 'profile.replayOnboarding' | t }}</span><app-icon name="ChevronRight" class="flip-rtl text-muted" /></a>
      <div class="p-4"><p class="font-semibold text-ink">{{ 'profile.privacy' | t }}</p><p class="mt-1 text-sm text-muted">{{ 'profile.privacyBodyLive' | t }}</p></div>
    </section>

    <button type="button" class="btn-danger mt-5 w-full" (click)="signOut()"><app-icon name="LogOut" />{{ 'profile.signOut' | t }}</button>
    <p class="mt-4 text-center text-xs text-muted">{{ 'profile.version' | t: { version: '2.0.0' } }}</p>`,
})
export class Profile implements OnInit {
  protected readonly i18n = inject(I18n);
  protected readonly auth = inject(AuthService);
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  private readonly store = inject(ResidentStore);
  protected readonly prefKeys: (keyof PreferencesDto)[] = ['reportUpdates', 'infoRequests', 'announcements', 'listings'];
  protected readonly prefs = signal<PreferencesDto | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  fullName = this.auth.user()?.fullName ?? '';
  phone = this.auth.user()?.phone ?? '';

  initials() { return (this.auth.user()?.fullName ?? '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase(); }

  async ngOnInit() { this.prefs.set(await this.api.preferences().catch(() => null)); }

  async save() {
    if (!this.fullName.trim()) return this.error.set('validation.nameRequired');
    this.busy.set(true);
    this.error.set(null);
    try {
      this.auth.user.set(await this.api.updateProfile({ fullName: this.fullName.trim(), phone: this.phone.trim() || null }));
      this.toasts.show(this.i18n.t('profile.saved'));
    } catch (e) {
      this.error.set(errorKey(e) === 'errors.validation' ? 'validation.phoneInvalid' : errorKey(e));
    } finally {
      this.busy.set(false);
    }
  }

  async toggle(k: keyof PreferencesDto, value: boolean) {
    const next = { ...this.prefs()!, [k]: value };
    this.prefs.set(next);
    try {
      this.prefs.set(await this.api.savePreferences(next));
      this.toasts.show(this.i18n.t('profile.prefsSaved'));
    } catch (e) {
      this.prefs.set({ ...next, [k]: !value });
      this.toasts.error(this.i18n.t(errorKey(e)));
    }
  }

  replay() { try { localStorage.removeItem('immo.onboarded'); } catch { /* rien */ } }

  signOut() {
    this.store.stop();
    this.auth.logout();
  }
}
