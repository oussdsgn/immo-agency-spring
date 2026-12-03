import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { errorKey } from '../core/http';
import { I18n } from '../core/i18n/i18n.service';
import { TPipe } from '../core/i18n/t.pipe';
import { Loader } from '../core/load';
import { PhotoUpload, ReportDetailDto, isOpen } from '../core/models';
import { Icon } from '../shared/icon';
import { ErrorState, Loading } from '../shared/states';
import { StatusBadge, UrgencyBadge } from '../shared/status';
import { Toasts } from '../shared/toast';
import { PhotoPicker } from './photo-picker';
import { ResidentStore } from './store';

@Component({
  selector: 'app-report-detail',
  imports: [FormsModule, RouterLink, TPipe, Icon, ErrorState, Loading, StatusBadge, UrgencyBadge, PhotoPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/signalements" class="btn-ghost -ms-3 mb-2"><app-icon name="ArrowLeft" class="flip-rtl" />{{ 'common.back' | t }}</a>
    @if (report.error()) {
      <app-error [message]="report.error()! | t" [retryLabel]="'common.retry' | t" (retry)="report.load()" />
    } @else if (report.data(); as r) {
      <div class="flex flex-wrap items-center gap-2">
        <span class="text-sm font-semibold text-muted" dir="ltr">{{ r.reference }}</span>
        <app-status [status]="r.status" /><app-urgency [level]="r.urgency" />
      </div>
      <h1 class="page-title mt-2">{{ r.title }}</h1>
      <p class="mt-1 text-sm text-muted">{{ 'statusHint.' + r.status.toLowerCase() | t }}</p>

      @if (r.status === 'AWAITING_RESIDENT') {
        <div class="mt-5 rounded-card border border-attention-ink/20 bg-attention-soft p-4">
          <p class="flex items-center gap-2 font-bold text-attention-ink"><app-icon name="MessageCircleQuestion" />{{ 'reportDetail.infoRequestTitle' | t }}</p>
          <p class="mt-1 text-sm text-ink-soft">{{ 'reportDetail.infoRequestBody' | t }}</p>
        </div>
      }

      <!-- Avis après résolution -->
      @if (r.status === 'RESOLVED' && !r.feedback) {
        <section class="card mt-5 border-success-ink/25 p-5" aria-labelledby="fb">
          <h2 id="fb" class="section-title">{{ 'feedback.question' | t }}</h2>
          <p class="mt-1 text-sm text-muted">{{ 'feedback.hint' | t }}</p>
          @if (fixed() === null) {
            <div class="mt-4 flex flex-col gap-2 sm:flex-row">
              <button type="button" class="btn-primary flex-1" (click)="fixed.set(true)"><app-icon name="ThumbsUp" />{{ 'feedback.yes' | t }}</button>
              <button type="button" class="btn-secondary flex-1" (click)="fixed.set(false)"><app-icon name="RotateCcw" />{{ 'feedback.no' | t }}</button>
            </div>
          } @else {
            <form class="mt-4 space-y-4" (ngSubmit)="sendFeedback(r)">
              @if (fixed()) {
                <fieldset>
                  <legend class="label">{{ 'feedback.ratingLabel' | t }}</legend>
                  <div class="flex gap-1" role="radiogroup">
                    @for (n of [1, 2, 3, 4, 5]; track n) {
                      <button type="button" role="radio" class="grid size-11 place-items-center rounded-full transition-colors"
                        [class]="n <= rating() ? 'text-brand' : 'text-line-strong'" [attr.aria-checked]="rating() === n"
                        [attr.aria-label]="('feedback.ratings.r' + n | t) + ' — ' + ('feedback.ratingValue' | t: { value: n })" (click)="rating.set(n)">
                        <app-icon name="Star" [size]="28" class="[&_svg]:fill-current" />
                      </button>
                    }
                  </div>
                  @if (rating()) { <p class="hint">{{ 'feedback.ratings.r' + rating() | t }}</p> }
                </fieldset>
              }
              <div>
                <label class="label" for="fbc">{{ (fixed() ? 'feedback.commentLabel' : 'feedback.stillBrokenLabel') | t }}</label>
                <textarea id="fbc" name="comment" rows="3" maxlength="500" class="input" [(ngModel)]="comment"
                  [placeholder]="(fixed() ? 'feedback.commentPlaceholder' : 'feedback.stillBrokenPlaceholder') | t"></textarea>
              </div>
              @if (fbError()) { <p class="field-error" role="alert">{{ fbError()! | t }}</p> }
              <div class="flex flex-wrap gap-2">
                <button type="submit" class="btn-primary" [disabled]="busy()">{{ (fixed() ? 'feedback.submitFixed' : 'feedback.submitReopen') | t }}</button>
                <button type="button" class="btn-ghost" (click)="fixed.set(null); fbError.set(null)">{{ 'feedback.changeAnswer' | t }}</button>
              </div>
            </form>
          }
        </section>
      }
      @if (r.feedback?.rating) {
        <div class="mt-5 flex items-center gap-3 rounded-card bg-success-soft p-4">
          <app-icon name="Star" class="text-success-ink [&_svg]:fill-current" />
          <p class="text-sm"><span class="font-bold text-success-ink">{{ 'feedback.thanksTitle' | t }}</span> ·
            {{ 'feedback.yourRating' | t }} : {{ 'feedback.ratingValue' | t: { value: r.feedback!.rating! } }}</p>
        </div>
      }

      <section class="card mt-5 p-5">
        <h2 class="section-title">{{ 'reportDetail.description' | t }}</h2>
        <p class="mt-2 text-sm whitespace-pre-line text-ink-soft">{{ r.description }}</p>
        <dl class="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div><dt class="text-muted">{{ 'reportDetail.category' | t }}</dt><dd class="font-semibold text-ink">{{ i18n.enumLabel('categories', r.category, '.name') }}</dd></div>
          <div><dt class="text-muted">{{ 'reportDetail.location' | t }}</dt><dd class="font-semibold text-ink">{{ i18n.enumLabel('locations', r.location) }}</dd></div>
          <div><dt class="text-muted">{{ 'reportDetail.property' | t }}</dt><dd class="font-semibold text-ink">{{ r.residenceName }} · {{ 'properties.unit' | t: { value: r.unitNumber } }}</dd></div>
          <div><dt class="text-muted">{{ 'reportDetail.submittedAt' | t }}</dt><dd class="font-semibold text-ink">{{ i18n.dateTime(r.createdAt) }}</dd></div>
          @if (r.technicianName) {
            <div class="col-span-2 rounded-control bg-progress-soft p-3 text-progress-ink">
              <dd class="font-semibold">{{ 'timeline.technician' | t: { name: r.technicianName } }}</dd>
              @if (r.scheduledAt) { <dd>{{ 'timeline.appointment' | t: { date: i18n.dateTime(r.scheduledAt) } }}</dd> }
            </div>
          }
        </dl>
        @if (initialPhotos().length) {
          <h3 class="mt-5 text-sm font-bold text-ink">{{ 'reportDetail.photos' | t }}</h3>
          <div class="mt-2 flex flex-wrap gap-2">
            @for (p of initialPhotos(); track p.id) {
              <a [href]="p.dataUrl" target="_blank" rel="noopener" class="block size-24 overflow-hidden rounded-control border border-line"><img [src]="p.dataUrl" [alt]="p.name" class="size-full object-cover" /></a>
            }
          </div>
        }
      </section>

      <section class="mt-6" aria-labelledby="tl">
        <h2 id="tl" class="section-title">{{ 'reportDetail.timeline' | t }}</h2>
        <ol class="mt-3 border-s-2 border-line ps-5">
          @for (e of timeline(); track e.id) {
            <li class="relative pb-5 last:pb-0">
              <span class="absolute -start-[1.65rem] top-1 size-3 rounded-full ring-4 ring-canvas" [class]="$first ? 'bg-brand' : 'bg-line-strong'"></span>
              <app-status [status]="e.status" />
              <p class="mt-1 text-xs text-muted">{{ i18n.dateTime(e.at) }}</p>
              @if (e.note) { <p class="mt-1 text-sm text-ink-soft">{{ note(e.note) }}</p> }
              @if (e.technicianName) { <p class="mt-1 text-sm text-ink-soft">{{ 'timeline.technician' | t: { name: e.technicianName } }}</p> }
              @if (e.scheduledAt) { <p class="text-sm text-ink-soft">{{ 'timeline.appointment' | t: { date: i18n.dateTime(e.scheduledAt) } }}</p> }
            </li>
          }
        </ol>
      </section>

      <section class="mt-6" aria-labelledby="conv">
        <h2 id="conv" class="section-title">{{ 'reportDetail.conversation' | t }}</h2>
        <div class="mt-3 flex flex-col gap-3">
          @for (m of r.messages; track m.id) {
            <div class="max-w-[85%] rounded-card p-3.5" [class]="m.author === 'RESIDENT' ? 'ms-auto bg-brand-soft' : 'me-auto border border-line bg-surface'">
              <p class="text-xs font-semibold" [class]="m.infoRequest ? 'text-attention-ink' : 'text-muted'">
                {{ m.author === 'RESIDENT' ? ('common.you' | t) : m.authorName }} · {{ i18n.relative(m.at) }}</p>
              @if (m.body) { <p class="mt-1 text-sm whitespace-pre-line text-ink">{{ m.body }}</p> }
              @if (photosOf(m.id).length) {
                <div class="mt-2 flex flex-wrap gap-1.5">
                  @for (p of photosOf(m.id); track p.id) {
                    <a [href]="p.dataUrl" target="_blank" rel="noopener" class="block size-16 overflow-hidden rounded-control"><img [src]="p.dataUrl" [alt]="p.name" class="size-full object-cover" /></a>
                  }
                </div>
              }
            </div>
          } @empty {
            <p class="text-sm text-muted">{{ 'reportDetail.noMessages' | t }}</p>
          }
        </div>
        @if (open()) {
          <form class="card mt-4 p-4" (ngSubmit)="send(r)">
            <label class="label" for="reply">{{ 'reportDetail.replyLabel' | t }}</label>
            <textarea id="reply" name="reply" rows="3" maxlength="1000" class="input" [(ngModel)]="body" [placeholder]="'reportDetail.replyPlaceholder' | t"></textarea>
            <div class="mt-3"><app-photo-picker [(photos)]="photos" [max]="5" /></div>
            @if (replyError()) { <p class="field-error" role="alert">{{ replyError()! | t }}</p> }
            <button type="submit" class="btn-primary mt-3" [disabled]="busy()"><app-icon name="Send" class="flip-rtl" />{{ (busy() ? 'common.sending' : 'common.send') | t }}</button>
          </form>
        } @else {
          <p class="mt-4 rounded-card bg-sunken p-4 text-sm text-muted">{{ 'reportDetail.closedNoReply' | t }}</p>
        }
      </section>
    } @else {
      <app-loading [count]="3" />
    }`,
})
export class ReportDetail implements OnInit {
  protected readonly i18n = inject(I18n);
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  private readonly store = inject(ResidentStore);
  readonly id = input.required<string>();
  protected readonly report = new Loader(() => this.api.report(this.id()));
  protected readonly busy = signal(false);
  protected readonly replyError = signal<string | null>(null);
  protected readonly fbError = signal<string | null>(null);
  protected readonly fixed = signal<boolean | null>(null);
  protected readonly rating = signal(0);
  protected body = '';
  protected comment = '';
  protected photos = signal<PhotoUpload[]>([]);

  protected readonly open = computed(() => { const r = this.report.data(); return !!r && isOpen(r.status); });
  protected readonly timeline = computed(() => [...(this.report.data()?.events ?? [])].reverse());
  protected readonly initialPhotos = computed(() => (this.report.data()?.photos ?? []).filter((p) => !p.messageId));
  protected photosOf(messageId: string) { return (this.report.data()?.photos ?? []).filter((p) => p.messageId === messageId); }
  protected note(n: string) { return n.startsWith('timeline.notes.') ? this.i18n.t(n) : n; }

  constructor() { effect(() => { if (this.store.tick()) void this.report.load(true); }); }
  ngOnInit() { void this.report.load(); }

  async send(r: ReportDetailDto) {
    if (!this.body.trim() && !this.photos().length) return this.replyError.set('reportDetail.replyEmpty');
    this.busy.set(true);
    this.replyError.set(null);
    try {
      this.report.data.set(await this.api.reply(r.id, this.body.trim(), this.photos()));
      this.body = '';
      this.photos.set([]);
      this.toasts.show(this.i18n.t('reportDetail.replySent'));
    } catch (e) {
      this.replyError.set(errorKey(e));
    } finally {
      this.busy.set(false);
    }
  }

  async sendFeedback(r: ReportDetailDto) {
    const fixed = this.fixed()!;
    if (fixed && !this.rating()) return this.fbError.set('validation.ratingRequired');
    if (!fixed && this.comment.trim().length < 5) return this.fbError.set('validation.stillBrokenRequired');
    this.busy.set(true);
    this.fbError.set(null);
    try {
      this.report.data.set(await this.api.feedback(r.id, { fixed, rating: fixed ? this.rating() : null, comment: this.comment.trim() || null }));
      this.toasts.show(this.i18n.t(fixed ? 'feedback.sent' : 'feedback.reopened'));
      this.fixed.set(null);
      this.comment = '';
    } catch (e) {
      this.fbError.set(errorKey(e));
    } finally {
      this.busy.set(false);
    }
  }
}
