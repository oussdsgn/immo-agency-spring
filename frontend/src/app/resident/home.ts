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
import { Skyline, dayPart } from '../shared/illustration';
import { EmptyState, ErrorState, Loading } from '../shared/states';
import { ReportCard } from './report-card';
import { ResidentStore } from './store';

@Component({
  selector: 'app-home',
  imports: [RouterLink, TPipe, Icon, Building, ReportCard, EmptyState, Loading, ErrorState, Skyline],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero animate-fade-up p-5 sm:p-7">
      <app-skyline class="absolute end-4 bottom-0 hidden h-36 w-56 opacity-80 sm:block" />
      <div class="relative">
        <p class="text-sm font-semibold text-white/80 first-letter:uppercase">{{ i18n.today() }}</p>
        <h1 class="mt-1 max-w-[16rem] text-2xl font-extrabold tracking-tight sm:max-w-none sm:text-3xl">{{ greetingKey | t: { name: firstName() } }}
          <span class="inline-block origin-[70%_70%] animate-wave" aria-hidden="true">👋</span></h1>
        <p class="mt-1.5 max-w-[17rem] text-sm text-white/90 sm:max-w-md sm:text-base">
          @if (reports.data()) { {{ active().length ? ('home.summaryActive' | t: { count: openCount() }) : ('home.summaryClear' | t) }} }
          @else { {{ 'common.tagline' | t }} }</p>
        @if (home(); as p) {
          <p class="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/25">
            <app-icon name="House" [size]="14" /><span class="truncate">{{ p.residenceName }} · {{ 'properties.unit' | t: { value: p.unit } }}</span></p>
        }
        <a routerLink="/signaler" class="btn-light mt-5 w-full justify-start gap-3 py-3 sm:w-auto">
          <span class="grid size-8 place-items-center rounded-full bg-brand text-white"><app-icon name="Plus" [size]="18" /></span>
          <span class="text-start"><span class="block text-base font-extrabold">{{ 'home.reportCta' | t }}</span>
            <span class="block text-xs font-medium whitespace-normal text-ink-soft">{{ 'home.reportCtaHint' | t }}</span></span>
        </a>
      </div>
    </section>

    <nav class="stagger mt-5 grid grid-cols-4 gap-2 sm:gap-3" [attr.aria-label]="'home.shortcuts' | t">
      @for (q of quick; track q.to) {
        <a [routerLink]="q.to" class="card card-hover flex flex-col items-center gap-2 px-1 py-3 text-center">
          <span class="grid size-11 place-items-center rounded-tile" [class]="q.tone"><app-icon [name]="q.icon" [size]="22" /></span>
          <span class="text-2xs leading-tight font-bold text-ink-soft sm:text-xs">{{ q.label | t }}</span>
        </a>
      }
    </nav>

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
          <a routerLink="/signalements" class="text-sm link">{{ 'common.seeAll' | t }}</a>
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
          <article class="card flex gap-3 p-4" [class]="a.important ? 'border-s-4 border-s-attention-ink' : ''">
            <span class="grid size-10 shrink-0 place-items-center rounded-full" [class]="a.important ? 'bg-attention-soft text-attention-ink' : 'bg-info-soft text-info-ink'"><app-icon name="Megaphone" [size]="18" /></span>
            <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2 text-xs text-muted">
              @if (a.important) { <span class="rounded-full bg-attention-soft px-2 py-0.5 font-bold text-attention-ink">{{ 'home.important' | t }}</span> }
              <span>{{ a.residenceName ?? a.agencyName ?? ('home.allResidences' | t) }} · {{ i18n.date(a.publishedAt) }}</span>
            </div>
            <h3 class="mt-1.5 font-bold text-ink">{{ i18n.pick(a, 'title') }}</h3>
            <p class="mt-1 text-sm whitespace-pre-line text-ink-soft">{{ i18n.pick(a, 'body') }}</p>
            </div>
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
          <a [routerLink]="['/biens', p.id]" class="card card-hover overflow-hidden">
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

    <a routerLink="/acquerir" class="card card-hover mt-8 flex items-center gap-4 overflow-hidden bg-linear-to-br from-dev-soft to-surface p-5">
      <span class="grid size-12 shrink-0 place-items-center rounded-tile bg-dev text-white shadow-card"><app-icon name="KeyRound" [size]="22" /></span>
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
  protected readonly openCount = computed(() => (this.reports.data() ?? []).filter((r) => isOpen(r.status)).length);
  protected readonly home = computed(() => this.store.properties()?.[0] ?? null);
  protected readonly greetingKey = ({ morning: 'home.greetingMorning', afternoon: 'home.greetingAfternoon', evening: 'home.greetingEvening' } as const)[dayPart()];
  protected readonly quick = [
    { to: '/signalements', label: 'home.quickReports', icon: 'ClipboardList', tone: 'bg-info-soft text-info-ink' },
    { to: '/biens', label: 'home.quickProperties', icon: 'Building2', tone: 'bg-success-soft text-success-ink' },
    { to: '/urgences', label: 'home.quickEmergency', icon: 'Siren', tone: 'bg-danger-soft text-danger-ink' },
    { to: '/acquerir', label: 'home.quickAcquire', icon: 'KeyRound', tone: 'bg-dev-soft text-dev' },
  ];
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
