import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { errorKey, problem } from '../core/http';
import { TPipe } from '../core/i18n/t.pipe';
import { Occupancy } from '../core/models';
import { Building } from '../shared/building';
import { Icon } from '../shared/icon';
import { EmptyState, ErrorState, Loading } from '../shared/states';
import { Toasts } from '../shared/toast';
import { I18n } from '../core/i18n/i18n.service';
import { ResidentStore } from './store';

@Component({
  selector: 'app-properties',
  imports: [FormsModule, RouterLink, TPipe, Building, Icon, EmptyState, ErrorState, Loading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title">{{ 'properties.title' | t }}</h1>
    <p class="mt-1 text-muted">{{ 'properties.subtitle' | t }}</p>

    <div class="mt-6">
      @if (error()) {
        <app-error [message]="error()! | t" [retryLabel]="'common.retry' | t" (retry)="load()" />
      } @else if (!store.properties()) {
        <app-loading [count]="2" />
      } @else {
        <div class="grid gap-4 sm:grid-cols-2">
          @for (p of store.properties(); track p.id) {
            <a [routerLink]="['/biens', p.id]" class="card overflow-hidden transition-shadow hover:shadow-raised">
              <app-building class="h-36" [palette]="p.palette" [styleName]="p.style" [floors]="p.floors" [photo]="p.photo" [seed]="p.residenceId" />
              <div class="p-4">
                <div class="flex items-center justify-between gap-2">
                  <p class="font-bold text-ink">{{ p.residenceName }}</p>
                  <span class="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-semibold text-ink-soft">{{ 'properties.role.' + p.occupancy.toLowerCase() | t }}</span>
                </div>
                <p class="mt-1 text-sm text-muted">{{ 'properties.building' | t: { value: p.buildingName } }} ·
                  {{ p.floor === 0 ? ('properties.groundFloor' | t) : p.floor !== null ? ('properties.floor' | t: { value: p.floor }) : '' }} ·
                  {{ 'properties.unit' | t: { value: p.unit } }}</p>
                <p class="mt-1 text-sm text-muted">{{ p.address }}{{ p.city ? ', ' + p.city : '' }}</p>
              </div>
            </a>
          } @empty {
            <app-empty class="sm:col-span-2" icon="KeyRound" [title]="'properties.emptyTitle' | t" [body]="'properties.emptyBody' | t" />
          }
        </div>
      }
    </div>

    <section class="card mt-8 p-5" aria-labelledby="claim">
      <h2 id="claim" class="section-title flex items-center gap-2"><app-icon name="KeyRound" class="text-brand" />{{ 'properties.claimTitle' | t }}</h2>
      <p class="mt-1 text-sm text-muted">{{ 'properties.claimBody' | t }}</p>
      <form class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start" (ngSubmit)="claim()">
        <div class="flex-1">
          <label class="sr-only" for="code">{{ 'auth.unitCode' | t }}</label>
          <input id="code" name="code" class="input font-mono tracking-[0.2em] uppercase" maxlength="8" autocomplete="off" placeholder="ABCD2345" [(ngModel)]="code"
            [attr.aria-invalid]="claimError() ? true : null" />
          @if (claimError()) { <p class="field-error">{{ claimError()! | t }}</p> }
        </div>
        <div class="flex gap-2">
          @for (o of occupancies; track o) {
            <button type="button" class="chip" [attr.aria-pressed]="occupancy === o" (click)="occupancy = o">{{ 'properties.role.' + o.toLowerCase() | t }}</button>
          }
        </div>
        <button type="submit" class="btn-primary" [disabled]="busy()">{{ 'properties.claimSubmit' | t }}</button>
      </form>
    </section>`,
})
export class Properties implements OnInit {
  protected readonly store = inject(ResidentStore);
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  private readonly i18n = inject(I18n);
  protected readonly occupancies: Occupancy[] = ['OWNER', 'TENANT'];
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly claimError = signal<string | null>(null);
  code = '';
  occupancy: Occupancy = 'OWNER';

  ngOnInit() { void this.load(); }

  async load() {
    this.error.set(null);
    try { await this.store.loadProperties(true); } catch (e) { this.error.set(errorKey(e)); }
  }

  async claim() {
    const code = this.code.trim().toUpperCase();
    this.claimError.set(null);
    if (!/^[A-Z0-9]{8}$/.test(code)) return this.claimError.set('validation.codeFormat');
    this.busy.set(true);
    try {
      await this.api.claim(code, this.occupancy);
      this.code = '';
      await this.store.loadProperties(true);
      this.toasts.show(this.i18n.t('properties.claimSuccess'));
    } catch (e) {
      this.claimError.set(problem(e).code === 'invalid_code' ? 'properties.claimInvalid' : errorKey(e));
    } finally {
      this.busy.set(false);
    }
  }
}
