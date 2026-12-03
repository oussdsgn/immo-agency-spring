import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { errorKey } from '../core/http';
import { Confirm } from '../shared/confirm';
import { I18n } from '../core/i18n/i18n.service';
import { TPipe } from '../core/i18n/t.pipe';
import {
  CATEGORIES, LOCATIONS, LocationInProperty, PhotoUpload, ReportCategory, ReportDetailDto, URGENCIES, Urgency,
} from '../core/models';
import { uuid } from '../core/photos';
import { Icon } from '../shared/icon';
import { EmptyState, Loading } from '../shared/states';
import { StatusBadge } from '../shared/status';
import { PhotoPicker } from './photo-picker';
import { ResidentStore } from './store';

interface Draft {
  clientId: string; unitId: string; category: ReportCategory | ''; title: string; description: string;
  location: LocationInProperty | ''; urgency: Urgency; photos: PhotoUpload[];
}
const DRAFT_KEY = 'immo.reportDraft';
const ICONS: Record<ReportCategory, string> = {
  PLUMBING: 'Wrench', WATER_LEAK: 'Droplets', ELECTRICITY: 'Zap', HVAC: 'Thermometer', DOORS_WINDOWS: 'DoorOpen',
  COMMON_AREAS: 'Building', STRUCTURAL: 'Construction', CLEANING: 'Sparkles', OTHER: 'CircleHelp',
};
const blank = (): Draft => ({ clientId: uuid(), unitId: '', category: '', title: '', description: '', location: '', urgency: 'NORMAL', photos: [] });

/**
 * Assistant en 4 étapes. Le brouillon (photos comprises) est gardé sur l’appareil et son clientId
 * rend l’envoi idempotent : renvoyer après une coupure réseau ne crée pas de doublon.
 */
@Component({
  selector: 'app-new-report',
  imports: [FormsModule, RouterLink, TPipe, Icon, PhotoPicker, EmptyState, Loading, StatusBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (done(); as r) {
      <div class="mx-auto max-w-md py-8 text-center animate-fade-up">
        <span class="mx-auto grid size-16 place-items-center rounded-full bg-success-soft text-success-ink animate-pop"><app-icon name="Check" [size]="32" /></span>
        <h1 class="page-title mt-5">{{ 'confirmation.title' | t }}</h1>
        <p class="mt-2 text-muted">{{ 'confirmation.body' | t }}</p>
        <div class="card mt-6 flex items-center justify-between p-4 text-start">
          <div><p class="text-xs text-muted">{{ 'common.reference' | t }}</p><p class="font-bold text-ink" dir="ltr">{{ r.reference }}</p></div>
          <app-status [status]="r.status" />
        </div>
        <div class="mt-6 flex flex-col gap-2">
          <a [routerLink]="['/signalements', r.id]" class="btn-primary">{{ 'confirmation.viewReport' | t }}</a>
          <a routerLink="/" class="btn-ghost">{{ 'confirmation.backHome' | t }}</a>
        </div>
      </div>
    } @else if (!store.properties()) {
      <app-loading [count]="2" />
    } @else if (!store.properties()!.length) {
      <app-empty icon="KeyRound" [title]="'newReport.noPropertyTitle' | t" [body]="'newReport.noPropertyBody' | t">
        <a routerLink="/biens" class="btn-primary mt-4">{{ 'properties.claimTitle' | t }}</a>
      </app-empty>
    } @else {
      <div class="flex items-center justify-between gap-2">
        <h1 class="page-title">{{ 'newReport.title' | t }}</h1>
        <button type="button" class="btn-ghost" (click)="cancel()">{{ 'common.cancel' | t }}</button>
      </div>
      <p class="mt-1 text-sm text-muted">{{ 'newReport.stepOf' | t: { current: step() + 1, total: 4 } }} — {{ 'newReport.steps.' + steps[step()] | t }}</p>
      <div class="mt-3 grid grid-cols-4 gap-1.5" aria-hidden="true">
        @for (s of steps; track s; let i = $index) { <span class="h-1.5 rounded-full" [class]="i <= step() ? 'bg-brand' : 'bg-line'"></span> }
      </div>

      <div class="mt-6 animate-fade-up">
        @switch (step()) {
          @case (0) {
            <h2 class="section-title">{{ 'newReport.propertyQuestion' | t }}</h2>
            <div class="mt-3 flex flex-col gap-2" role="radiogroup">
              @for (p of store.properties(); track p.id) {
                <button type="button" role="radio" class="card flex items-center gap-3 p-4 text-start" [attr.aria-checked]="draft().unitId === p.id"
                  [class.border-brand]="draft().unitId === p.id" [class.bg-brand-soft]="draft().unitId === p.id"
                  (click)="patch({ unitId: p.id })">
                  <app-icon name="Building2" class="text-brand" />
                  <span><span class="block font-bold text-ink">{{ p.residenceName }}</span>
                    <span class="block text-sm text-muted">{{ 'properties.building' | t: { value: p.buildingName } }} · {{ 'properties.unit' | t: { value: p.unit } }}</span></span>
                </button>
              }
            </div>
          }
          @case (1) {
            <h2 class="section-title">{{ 'newReport.categoryQuestion' | t }}</h2>
            <div class="mt-3 grid gap-2 sm:grid-cols-2" role="radiogroup">
              @for (c of categories; track c) {
                <button type="button" role="radio" class="card flex items-start gap-3 p-4 text-start" [attr.aria-checked]="draft().category === c"
                  [class.border-brand]="draft().category === c" [class.bg-brand-soft]="draft().category === c" (click)="patch({ category: c })">
                  <span class="grid size-10 shrink-0 place-items-center rounded-full bg-sunken text-brand-ink"><app-icon [name]="icons[c]" /></span>
                  <span><span class="block font-bold text-ink">{{ i18n.enumLabel('categories', c, '.name') }}</span>
                    <span class="block text-sm text-muted">{{ i18n.enumLabel('categories', c, '.description') }}</span></span>
                </button>
              }
            </div>
          }
          @case (2) {
            <h2 class="section-title">{{ 'newReport.detailsHeading' | t }}</h2>
            <div class="mt-3 space-y-4">
              <div>
                <label class="label" for="title">{{ 'newReport.titleLabel' | t }}</label>
                <input id="title" class="input" maxlength="80" [placeholder]="'newReport.titlePlaceholder' | t" [ngModel]="draft().title" (ngModelChange)="patch({ title: $event })"
                  [attr.aria-invalid]="errors()['title'] ? true : null" />
                @if (errors()['title']) { <p class="field-error">{{ errors()['title'] | t }}</p> }
              </div>
              <div>
                <label class="label" for="desc">{{ 'newReport.descriptionLabel' | t }}</label>
                <textarea id="desc" class="input" rows="5" maxlength="1000" [placeholder]="'newReport.descriptionPlaceholder' | t" [ngModel]="draft().description"
                  (ngModelChange)="patch({ description: $event })" [attr.aria-invalid]="errors()['description'] ? true : null"></textarea>
                <p class="hint text-end" dir="ltr">{{ draft().description.length }}/1000</p>
                @if (errors()['description']) { <p class="field-error">{{ errors()['description'] | t }}</p> }
              </div>
              <div>
                <label class="label" for="loc">{{ 'newReport.locationLabel' | t }}</label>
                <select id="loc" class="input" [ngModel]="draft().location" (ngModelChange)="patch({ location: $event })" [attr.aria-invalid]="errors()['location'] ? true : null">
                  <option value="" disabled>{{ 'newReport.locationPlaceholder' | t }}</option>
                  @for (l of locations; track l) { <option [value]="l">{{ i18n.enumLabel('locations', l) }}</option> }
                </select>
                @if (errors()['location']) { <p class="field-error">{{ errors()['location'] | t }}</p> }
              </div>
              <fieldset>
                <legend class="label">{{ 'urgency.label' | t }}</legend>
                <div class="grid gap-2 sm:grid-cols-3">
                  @for (u of urgencies; track u) {
                    <button type="button" class="card p-3 text-start" [attr.aria-pressed]="draft().urgency === u" (click)="patch({ urgency: u })"
                      [class.border-brand]="draft().urgency === u" [class.bg-brand-soft]="draft().urgency === u">
                      <span class="block font-bold" [class]="u === 'URGENT' ? 'text-danger-ink' : 'text-ink'">{{ 'urgency.' + u.toLowerCase() | t }}</span>
                      <span class="block text-xs text-muted">{{ 'urgency.' + u.toLowerCase() + 'Hint' | t }}</span>
                    </button>
                  }
                </div>
                <p class="hint">{{ 'urgency.disclaimer' | t }}</p>
                @if (draft().urgency === 'URGENT') {
                  <a routerLink="/urgences" class="mt-2 inline-flex items-center gap-2 text-sm font-bold text-danger-ink underline"><app-icon name="Siren" [size]="16" />{{ 'emergency.fromUrgent' | t }}</a>
                }
              </fieldset>
              <div>
                <p class="label">{{ 'newReport.photosLabel' | t }} <span class="font-normal text-muted">({{ 'common.optional' | t }})</span></p>
                <p class="hint mb-2">{{ 'newReport.photosHint' | t: { max: 4 } }}</p>
                <app-photo-picker [photos]="draft().photos" (photosChange)="patch({ photos: $event })" [max]="4" />
              </div>
            </div>
          }
          @case (3) {
            <h2 class="section-title">{{ 'newReport.reviewHeading' | t }}</h2>
            <p class="mt-1 text-sm text-muted">{{ 'newReport.reviewHint' | t }}</p>
            @let d = draft();
            <dl class="card mt-4 divide-y divide-line">
              <div class="flex items-start justify-between gap-3 p-4"><div><dt class="text-xs text-muted">{{ 'newReport.steps.property' | t }}</dt>
                <dd class="font-semibold text-ink">{{ unitLabel() }}</dd></div><button type="button" class="btn-ghost" (click)="step.set(0)">{{ 'common.edit' | t }}</button></div>
              <div class="flex items-start justify-between gap-3 p-4"><div><dt class="text-xs text-muted">{{ 'newReport.steps.category' | t }}</dt>
                <dd class="font-semibold text-ink">{{ i18n.enumLabel('categories', d.category, '.name') }}</dd></div><button type="button" class="btn-ghost" (click)="step.set(1)">{{ 'common.edit' | t }}</button></div>
              <div class="flex items-start justify-between gap-3 p-4"><div class="min-w-0"><dt class="text-xs text-muted">{{ 'newReport.steps.details' | t }}</dt>
                <dd class="font-semibold text-ink">{{ d.title }}</dd>
                <dd class="mt-1 text-sm whitespace-pre-line text-ink-soft">{{ d.description }}</dd>
                <dd class="mt-1 text-sm text-muted">{{ i18n.enumLabel('locations', d.location) }} · {{ 'urgency.' + d.urgency.toLowerCase() | t }} · {{ i18n.plural('photos', d.photos.length) }}</dd></div>
                <button type="button" class="btn-ghost" (click)="step.set(2)">{{ 'common.edit' | t }}</button></div>
            </dl>
            @if (submitError()) { <p class="mt-4 rounded-card bg-danger-soft p-4 text-sm font-semibold text-danger-ink" role="alert">{{ submitError()! | t }}</p> }
          }
        }
      </div>

      <p class="mt-6 flex items-center gap-1.5 text-xs text-muted"><app-icon name="Save" [size]="14" />{{ 'newReport.draftNotice' | t }}</p>
      <div class="action-bar">
        @if (stepError()) { <p class="field-error mx-auto mt-0 mb-2 max-w-2xl text-end" role="alert">{{ stepError()! | t }}</p> }
        <div class="action-bar-inner">
        @if (step() > 0) { <button type="button" class="btn-secondary" (click)="step.set(step() - 1)"><app-icon name="ArrowLeft" class="flip-rtl" />{{ 'common.previous' | t }}</button> } @else { <span></span> }
        @if (step() < 3) {
          <button type="button" class="btn-primary flex-1 sm:flex-none" (click)="next()">{{ 'common.next' | t }}<app-icon name="ArrowRight" class="flip-rtl" /></button>
        } @else {
          <button type="button" class="btn-primary flex-1 sm:flex-none" [disabled]="busy()" (click)="submit()">{{ (busy() ? 'newReport.submitting' : 'newReport.submit') | t }}</button>
        }
      </div>
      </div>
      <div class="action-bar-spacer"></div>
    }`,
})
export class NewReport implements OnInit {
  protected readonly i18n = inject(I18n);
  private readonly confirm = inject(Confirm);
  protected readonly store = inject(ResidentStore);
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  readonly bien = input<string>();
  readonly categorie = input<string>();

  protected readonly steps = ['property', 'category', 'details', 'review'];
  protected readonly categories = CATEGORIES;
  protected readonly locations = LOCATIONS;
  protected readonly urgencies = URGENCIES;
  protected readonly icons = ICONS;
  protected readonly step = signal(0);
  protected readonly draft = signal<Draft>(this.restore());
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly stepError = signal<string | null>(null);
  protected readonly submitError = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly done = signal<ReportDetailDto | null>(null);
  protected readonly unitLabel = computed(() => {
    const p = this.store.properties()?.find((x) => x.id === this.draft().unitId);
    return p ? `${p.residenceName} · ${this.i18n.t('properties.unit', { value: p.unit })}` : '';
  });

  constructor() {
    effect(() => {
      const d = this.draft();
      if (this.done()) return;
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch { /* espace insuffisant : brouillon non gardé */ }
    });
  }

  private restore(): Draft {
    try { const raw = localStorage.getItem(DRAFT_KEY); if (raw) return { ...blank(), ...JSON.parse(raw) }; } catch { /* rien */ }
    return blank();
  }

  async ngOnInit() {
    const cat = this.categorie()?.toUpperCase() as ReportCategory | undefined;
    if (cat && CATEGORIES.includes(cat)) this.patch({ category: cat });
    const list = await this.store.loadProperties().catch(() => [] as never[]);
    if (this.bien() && list.some((p) => p.id === this.bien())) this.patch({ unitId: this.bien()! });
    else if (!list.some((p) => p.id === this.draft().unitId)) this.patch({ unitId: list.length === 1 ? list[0].id : '' });
  }

  patch(p: Partial<Draft>) {
    this.draft.update((d) => ({ ...d, ...p }));
    this.stepError.set(null);
  }

  private validateDetails(): boolean {
    const d = this.draft(), e: Record<string, string> = {};
    const t = d.title.trim(), desc = d.description.trim();
    if (!t) e['title'] = 'validation.titleRequired';
    else if (t.length < 5) e['title'] = 'validation.titleTooShort';
    if (!desc) e['description'] = 'validation.descriptionRequired';
    else if (desc.length < 15) e['description'] = 'validation.descriptionTooShort';
    if (!d.location) e['location'] = 'validation.locationRequired';
    this.errors.set(e);
    return !Object.keys(e).length;
  }

  next() {
    const s = this.step();
    if (s === 0 && !this.draft().unitId) return this.stepError.set('validation.propertyRequired');
    if (s === 1 && !this.draft().category) return this.stepError.set('validation.categoryRequired');
    if (s === 2 && !this.validateDetails()) return this.stepError.set('validation.fixErrors');
    this.step.set(s + 1);
    window.scrollTo({ top: 0 });
  }

  async submit() {
    const d = this.draft();
    this.busy.set(true);
    this.submitError.set(null);
    try {
      const r = await this.api.createReport({
        clientId: d.clientId, unitId: d.unitId, category: d.category as ReportCategory, title: d.title.trim(),
        description: d.description.trim(), location: d.location as LocationInProperty, urgency: d.urgency, photos: d.photos,
      });
      this.done.set(r);
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* rien */ }
    } catch (e) {
      const k = errorKey(e);
      this.submitError.set(k === 'errors.network' ? 'newReport.submitFailed' : k);
    } finally {
      this.busy.set(false);
    }
  }

  async cancel() {
    const d = this.draft();
    const dirty = d.title || d.description || d.photos.length || d.category;
    if (dirty && !(await this.confirm.ask({ title: this.i18n.t('newReport.cancelConfirm'), confirmLabel: this.i18n.t('newReport.discard'),
      cancelLabel: this.i18n.t('common.cancel'), danger: true }))) return;
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* rien */ }
    this.draft.set(blank());
    void this.router.navigateByUrl('/');
  }
}
