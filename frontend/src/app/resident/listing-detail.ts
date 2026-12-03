import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { errorKey, problem } from '../core/http';
import { I18n } from '../core/i18n/i18n.service';
import { TPipe } from '../core/i18n/t.pipe';
import { Loader } from '../core/load';
import { ContactPreference, ListingDto } from '../core/models';
import { Building } from '../shared/building';
import { Icon } from '../shared/icon';
import { ErrorState, Loading } from '../shared/states';
import { priceLabel } from './acquire';

@Component({
  selector: 'app-listing-detail',
  imports: [FormsModule, RouterLink, TPipe, Building, Icon, ErrorState, Loading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/acquerir" class="btn-ghost -ms-3 mb-2"><app-icon name="ArrowLeft" class="flip-rtl" />{{ 'common.back' | t }}</a>
    @if (listing.error()) {
      <app-error [message]="listing.error()! | t" [retryLabel]="'common.retry' | t" (retry)="listing.load()" />
    } @else if (listing.data(); as l) {
      <div class="overflow-hidden rounded-sheet"><app-building class="h-48 sm:h-64" [palette]="l.palette" [styleName]="l.style" [floors]="l.floors" [photo]="l.photo" [seed]="l.id" /></div>
      <p class="mt-5 text-sm font-semibold text-muted">{{ 'acquire.filters.' + l.transaction.toLowerCase() | t }} · {{ l.district ? l.district + ', ' : '' }}{{ l.city }}</p>
      <h1 class="page-title mt-1">{{ i18n.pick(l, 'title') }}</h1>
      <p class="mt-2 text-2xl font-extrabold text-brand-ink">{{ price(l) }}</p>
      <dl class="card mt-5 grid grid-cols-3 gap-3 p-4 text-center">
        <div><dt class="text-xs text-muted">{{ 'acquire.area' | t }}</dt><dd class="font-bold text-ink">{{ l.areaSqm ? ('properties.area' | t: { value: i18n.number(l.areaSqm) }) : '—' }}</dd></div>
        <div><dt class="text-xs text-muted">{{ 'acquire.rooms' | t }}</dt><dd class="font-bold text-ink">{{ l.rooms ?? '—' }}</dd></div>
        <div><dt class="text-xs text-muted">{{ 'acquire.bedrooms' | t }}</dt><dd class="font-bold text-ink">{{ l.bedrooms ?? '—' }}</dd></div>
      </dl>
      <h2 class="section-title mt-6">{{ 'acquire.about' | t }}</h2>
      <p class="card mt-2 p-4 text-sm leading-relaxed whitespace-pre-line text-ink-soft">{{ i18n.pick(l, 'description') }}</p>
      @if (l.features.length) {
        <ul class="mt-3 flex flex-wrap gap-2" [attr.aria-label]="'acquire.features' | t">
          @for (f of l.features; track f) { <li class="rounded-full border border-line bg-surface px-3 py-1 text-sm text-ink-soft">{{ 'amenities.' + f | t }}</li> }
        </ul>
      }

      <section class="card mt-6 p-5" aria-labelledby="form">
        <h2 id="form" class="section-title">{{ 'acquire.form.title' | t }}</h2>
        @if (sent()) {
          <p class="mt-3 rounded-card bg-success-soft p-4 text-sm text-success-ink" role="status"><strong>{{ 'acquire.form.successTitle' | t }}</strong><br />{{ 'acquire.form.successBodyLive' | t }}</p>
        } @else {
          <form class="mt-4 space-y-4" (ngSubmit)="submit(l)">
            <div><label class="label" for="n">{{ 'acquire.form.name' | t }}</label><input id="n" name="n" class="input" maxlength="120" autocomplete="name" [(ngModel)]="name" /></div>
            <div><label class="label" for="p">{{ 'acquire.form.phone' | t }}</label><input id="p" name="p" class="input" type="tel" maxlength="30" autocomplete="tel" [(ngModel)]="phone" /></div>
            <div><label class="label" for="e">{{ 'acquire.form.email' | t }} <span class="font-normal text-muted">({{ 'common.optional' | t }})</span></label>
              <input id="e" name="e" class="input" type="email" maxlength="254" autocomplete="email" [(ngModel)]="email" /></div>
            <div><label class="label" for="m">{{ 'acquire.form.message' | t }}</label>
              <textarea id="m" name="m" rows="3" maxlength="800" class="input" [placeholder]="'acquire.form.messagePlaceholder' | t" [(ngModel)]="message"></textarea></div>
            <fieldset><legend class="label">{{ 'acquire.form.preferredContact' | t }}</legend>
              <div class="flex gap-2">
                <button type="button" class="chip" [attr.aria-pressed]="pref === 'PHONE'" (click)="pref = 'PHONE'">{{ 'acquire.form.phone' | t }}</button>
                <button type="button" class="chip" [attr.aria-pressed]="pref === 'EMAIL'" (click)="pref = 'EMAIL'">{{ 'acquire.form.email' | t }}</button>
              </div></fieldset>
            @if (error()) { <p class="field-error" role="alert">{{ error()! | t }}</p> }
            <button type="submit" class="btn-primary w-full" [disabled]="busy()">{{ 'acquire.form.submit' | t }}</button>
          </form>
        }
      </section>
    } @else {
      <app-loading [count]="2" />
    }`,
})
export class ListingDetail implements OnInit {
  protected readonly i18n = inject(I18n);
  private readonly api = inject(Api);
  private readonly auth = inject(AuthService);
  readonly id = input.required<string>();
  protected readonly listing = new Loader(() => this.api.listing(this.id()));
  protected readonly busy = signal(false);
  protected readonly sent = signal(false);
  protected readonly error = signal<string | null>(null);
  name = this.auth.user()?.fullName ?? '';
  phone = this.auth.user()?.phone ?? '';
  email = this.auth.user()?.email ?? '';
  message = '';
  pref: ContactPreference = 'PHONE';
  protected price(l: ListingDto) { return priceLabel(this.i18n, l); }
  ngOnInit() { void this.listing.load(); }

  async submit(l: ListingDto) {
    this.error.set(null);
    if (this.name.trim().length < 2) return this.error.set('validation.nameRequired');
    if (!/^[+0-9 ().-]{8,30}$/.test(this.phone.trim())) return this.error.set('validation.phoneInvalid');
    if (this.pref === 'EMAIL' && !this.email.trim()) return this.error.set('validation.emailRequired');
    this.busy.set(true);
    try {
      await this.api.interest({ listingId: l.id, name: this.name.trim(), phone: this.phone.trim(), email: this.email.trim() || null,
        message: this.message.trim() || null, preferredContact: this.pref });
      this.sent.set(true);
    } catch (e) {
      const f = problem(e).fields ?? {};
      this.error.set(f['email'] ? 'validation.emailInvalid' : f['phone'] ? 'validation.phoneInvalid' : errorKey(e));
    } finally {
      this.busy.set(false);
    }
  }
}
