import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { I18n } from '../core/i18n/i18n.service';
import { TPipe } from '../core/i18n/t.pipe';
import { Loader } from '../core/load';
import { isOpen } from '../core/models';
import { Building } from '../shared/building';
import { Icon } from '../shared/icon';
import { EmptyState, ErrorState, Loading } from '../shared/states';
import { ReportCard } from './report-card';
import { ResidentStore } from './store';

@Component({
  selector: 'app-home',
  imports: [RouterLink, TPipe, Icon, Building, ReportCard, EmptyState, Loading, ErrorState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title">{{ 'home.greeting' | t: { name: firstName() } }}</h1>
    <p class="mt-1 text-muted">{{ 'common.tagline' | t }}</p>

    <a routerLink="/signaler" class="mt-5 flex items-center gap-4 rounded-sheet bg-brand p-5 text-white shadow-brand transition-colors hover:bg-brand-strong">
      <span class="grid size-12 shrink-0 place-items-center rounded-full bg-white/20"><app-icon name="Plus" [size]="24" /></span>
      <span><span class="block text-lg font-extrabold">{{ 'home.reportCta' | t }}</span>
        <span class="block text-sm text-white/85">{{ 'home.reportCtaHint' | t }}</span></span>
    </a>

    @if (reports.error()) {
      <app-error class="mt-6 block" [message]="reports.error()! | t" [retryLabel]="'common.retry' | t" (retry)="reports.load()" />
    } @else if (!reports.data()) {
      <div class="mt-6"><app-loading [count]="2" /></div>
    } @else {
      @for (r of toConfirm(); track r.id) {
        <a [routerLink]="['/signalements', r.id]" class="mt-5 flex items-center gap-3 rounded-card border border-success-ink/20 bg-success-soft p-4">
          <app-icon name="CircleCheck" class="text-success-ink" />
          <span class="min-w-0 flex-1"><span class="block font-bold text-success-ink">{{ 'feedback.homeTitle' | t }}</span>
            <span class="block truncate text-sm text-ink-soft">{{ r.title }}</span></span>
          <app-icon name="ChevronRight" class="flip-rtl text-success-ink" />
        </a>
      }
      <section class="mt-8" aria-labelledby="active">
        <div class="flex items-baseline justify-between">
          <h2 id="active" class="section-title">{{ 'home.activeReports' | t }}</h2>
          <a routerLink="/signalements" class="text-sm font-semibold text-brand-ink hover:underline">{{ 'common.seeAll' | t }}</a>
        </div>
        <div class="mt-3 flex flex-col gap-3">
          @for (r of active(); track r.id) { <app-report-card [report]="r" /> }
          @empty { <app-empty icon="Sparkles" [title]="'home.noActiveTitle' | t" [body]="'home.noActiveBody' | t" /> }
        </div>
      </section>
    }

    <section class="mt-8" aria-labelledby="news">
      <h2 id="news" class="section-title">{{ 'home.announcements' | t }}</h2>
      <div class="mt-3 flex flex-col gap-3">
        @for (a of (announcements.data() ?? []).slice(0, 3); track a.id) {
          <article class="card p-4">
            <div class="flex items-center gap-2 text-xs text-muted">
              @if (a.important) { <span class="rounded-full bg-attention-soft px-2 py-0.5 font-bold text-attention-ink">{{ 'home.important' | t }}</span> }
              <span>{{ a.residenceName ?? a.agencyName ?? ('home.allResidences' | t) }} · {{ i18n.date(a.publishedAt) }}</span>
            </div>
            <h3 class="mt-1.5 font-bold text-ink">{{ i18n.pick(a, 'title') }}</h3>
            <p class="mt-1 text-sm whitespace-pre-line text-ink-soft">{{ i18n.pick(a, 'body') }}</p>
          </article>
        } @empty {
          <p class="text-sm text-muted">{{ 'home.noAnnouncements' | t }}</p>
        }
      </div>
    </section>

    <section class="mt-8" aria-labelledby="props">
      <h2 id="props" class="section-title">{{ 'home.myProperties' | t }}</h2>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        @for (p of store.properties() ?? []; track p.id) {
          <a [routerLink]="['/biens', p.id]" class="card overflow-hidden transition-shadow hover:shadow-raised">
            <app-building class="h-28" [palette]="p.palette" [styleName]="p.style" [floors]="p.floors" [photo]="p.photo" [seed]="p.residenceId" />
            <div class="p-3"><p class="font-bold text-ink">{{ p.residenceName }}</p>
              <p class="text-sm text-muted">{{ 'properties.building' | t: { value: p.buildingName } }} · {{ 'properties.unit' | t: { value: p.unit } }}</p></div>
          </a>
        } @empty {
          @if (store.properties()) {
            <app-empty class="sm:col-span-2" icon="KeyRound" [title]="'home.noPropertiesTitle' | t" [body]="'properties.claimBody' | t">
              <a routerLink="/biens" class="btn-primary mt-4">{{ 'properties.claimTitle' | t }}</a>
            </app-empty>
          }
        }
      </div>
    </section>

    <a routerLink="/acquerir" class="card mt-8 flex items-center gap-4 p-5 hover:shadow-raised">
      <span class="grid size-12 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink"><app-icon name="KeyRound" [size]="22" /></span>
      <span class="min-w-0 flex-1"><span class="block font-bold text-ink">{{ 'home.discoverTitle' | t }}</span>
        <span class="block text-sm text-muted">{{ 'home.discoverBody' | t }}</span></span>
      <app-icon name="ChevronRight" class="flip-rtl text-muted" />
    </a>`,
})
export class Home implements OnInit {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(ResidentStore);
  private readonly api = inject(Api);
  private readonly auth = inject(AuthService);
  protected readonly reports = new Loader(() => this.api.reports());
  protected readonly announcements = new Loader(() => this.api.announcements());
  protected readonly firstName = computed(() => (this.auth.user()?.fullName ?? '').split(' ')[0]);
  protected readonly active = computed(() => (this.reports.data() ?? []).filter((r) => isOpen(r.status)).slice(0, 4));
  protected readonly toConfirm = computed(() => (this.reports.data() ?? []).filter((r) => r.status === 'RESOLVED' && !r.feedbackAt));

  constructor() {
    // Mise à jour reçue en direct : rechargement discret.
    effect(() => { if (this.store.tick()) { void this.reports.load(true); void this.announcements.load(true); } });
  }

  ngOnInit() {
    void this.reports.load();
    void this.announcements.load();
    void this.store.loadProperties().catch(() => undefined);
  }
}
