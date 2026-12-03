import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject } from '@angular/core';
import { AuthService } from '../core/auth.service';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { Loader } from '../core/load';
import { AgencyReportSummaryDto, isOpen } from '../core/models';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { Avatar } from '../shared/avatar';
import { FR_GREETING, Skyline, dayPart, frToday } from '../shared/illustration';
import { ALERT_LABEL, AgencyAlerts } from './alerts';
import { ReportRow } from './report-row';
import { Kpi, fr, unitLabel } from './ui';

const PRIORITY = (a: AgencyReportSummaryDto, b: AgencyReportSummaryDto) =>
  (b.urgency === 'URGENT' ? 1 : 0) - (a.urgency === 'URGENT' ? 1 : 0) || a.createdAt.localeCompare(b.createdAt);

@Component({
  selector: 'app-overview',
  imports: [RouterLink, Icon, Loading, ReportRow, Kpi, Avatar, Skyline],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero mb-8 animate-fade-up p-6 sm:p-8">
      <app-skyline class="absolute end-4 bottom-0 hidden h-40 w-64 md:block lg:end-10 lg:h-44 lg:w-72" />
      <div class="relative max-w-xl">
        <p class="text-sm font-semibold text-white/80 first-letter:uppercase">{{ today_ }}</p>
        <h1 class="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{{ greeting }}, {{ firstName() }}
          <span class="inline-block origin-[70%_70%] animate-wave" aria-hidden="true">👋</span></h1>
        <p class="mt-2 text-white/90">{{ summary() }}</p>
        <div class="mt-5 flex flex-wrap gap-2">
          <a routerLink="/agence/signalements" [queryParams]="{ statut: 'SUBMITTED' }" class="btn-light"><app-icon name="Inbox" [size]="16" />Traiter les nouveaux</a>
          <a routerLink="/agence/interventions" class="btn-glass"><app-icon name="CalendarClock" [size]="16" />Planifier une intervention</a>
          <a routerLink="/agence/annonces" class="btn-glass"><app-icon name="Megaphone" [size]="16" />Publier une annonce</a>
        </div>
      </div>
    </section>
    @if (list.error()) {
      <p class="card p-4 text-sm text-danger-ink" role="alert">Impossible de charger les signalements. <button type="button" class="underline" (click)="list.load()">Réessayer</button></p>
    } @else if (!list.data()) {
      <app-loading [count]="3" />
    } @else {
      <div class="space-y-8">
        <div class="stagger grid grid-cols-2 gap-3 lg:grid-cols-5">
          <app-kpi icon="Inbox" label="Nouveaux" [value]="fresh().length" to="/agence/signalements" [query]="{ statut: 'SUBMITTED' }" tone="brand" />
          <app-kpi icon="CircleAlert" label="Urgents ouverts" [value]="urgent().length" to="/agence/signalements" [query]="{ urgence: 'URGENT' }" [tone]="urgent().length ? 'danger' : 'neutral'" />
          <app-kpi icon="AlarmClock" label="À planifier" [value]="toDispatch().length" to="/agence/interventions" tone="progress" />
          <app-kpi icon="CalendarClock" label="Interventions aujourd’hui" [value]="today().length" to="/agence/interventions" tone="info" />
          <app-kpi class="col-span-2 lg:col-span-1" icon="Star" label="Satisfaction (30 j)" [value]="satisfaction().value" [hint]="satisfaction().hint" tone="success" />
        </div>
        <div class="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section class="min-w-0" aria-labelledby="queue">
            <div class="mb-3 flex items-baseline justify-between"><h2 id="queue" class="section-title">À traiter en priorité</h2>
              <a routerLink="/agence/signalements" class="text-sm link">Tous les signalements</a></div>
            <div class="card overflow-hidden">
              <ul class="divide-y divide-line">
                @for (r of toDispatch().slice(0, 8); track r.id) { <li><app-report-row [report]="r" /></li> }
                @empty { <li class="flex flex-col items-center p-8 text-center"><span class="grid size-12 place-items-center rounded-full bg-success-soft text-success-ink"><app-icon name="PartyPopper" [size]="22" /></span>
                  <span class="mt-3 font-bold text-ink">Tout est attribué !</span><span class="text-sm text-muted">Chaque signalement ouvert a déjà son technicien.</span></li> }
              </ul>
            </div>
            @if (awaiting().length) {
              <p class="mt-3 text-sm text-muted">{{ awaiting().length }} signalement(s) en attente de réponse d’un résident.
                <a routerLink="/agence/signalements" [queryParams]="{ statut: 'AWAITING_RESIDENT' }" class="link">Voir</a></p>
            }
          </section>
          <div class="min-w-0 space-y-6">
            <section aria-labelledby="today">
              <h2 id="today" class="section-title mb-3">Interventions du jour</h2>
              <div class="card overflow-hidden">
                <ul class="divide-y divide-line">
                  @for (r of today(); track r.id) {
                    <li><a [routerLink]="['/agence/signalements', r.id]" class="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-sunken/60">
                      <span class="grid w-14 shrink-0 place-items-center rounded-control bg-info-soft py-1.5 text-sm font-bold text-info-ink tabular-nums">{{ time(r.scheduledAt!) }}</span>
                      <span class="min-w-0 flex-1"><span class="block truncate text-sm font-semibold text-ink">{{ r.title }}</span>
                        <span class="block truncate text-xs text-muted">{{ unit(r) }}</span></span>
                      @if (r.assigneeName) { <app-avatar [name]="r.assigneeName" [size]="30" [attr.title]="r.assigneeName" /> }</a></li>
                  } @empty {
                    <li class="flex items-center gap-3 p-4 text-sm text-muted"><span class="grid size-10 shrink-0 place-items-center rounded-full bg-success-soft text-success-ink"><app-icon name="Coffee" [size]="18" /></span>
                      Aucune intervention planifiée aujourd’hui.</li> }
                </ul>
              </div>
            </section>
            <section aria-labelledby="feed">
              <h2 id="feed" class="section-title mb-3">Activité en direct</h2>
              <div class="card overflow-hidden">
                <ul class="divide-y divide-line">
                  @for (a of alerts.alerts().slice(0, 8); track a.id) {
                    <li class="animate-fade-up"><a [routerLink]="['/agence/signalements', a.reportId]" class="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-sunken/60">
                      <span class="grid size-9 shrink-0 place-items-center rounded-full" [class]="a.urgent ? 'bg-danger-soft text-danger-ink' : 'bg-brand-soft text-brand-ink'"><app-icon [name]="icon(a.kind)" [size]="16" /></span>
                      <span class="min-w-0 flex-1"><span class="block text-xs font-semibold" [class]="a.urgent ? 'text-danger-ink' : 'text-brand-ink'">{{ label(a.kind) }} · {{ rel(a.at) }}</span>
                      <span class="block truncate text-sm font-semibold text-ink">{{ a.reference }} — {{ a.title }}</span></span></a></li>
                  } @empty {
                    <li class="flex items-center gap-3 p-4 text-sm text-muted"><span class="relative grid size-10 shrink-0 place-items-center rounded-full bg-success-soft text-success-ink"><app-icon name="Radio" [size]="18" />
                      <span class="absolute inset-0 animate-ping rounded-full bg-success-ink/15"></span></span><span>{{ alerts.link() === 'live' ? 'En attente d’activité des résidents… Les nouveaux signalements apparaîtront ici instantanément.' : 'Connexion au flux en direct…' }}</span></li>
                  }
                </ul>
              </div>
            </section>
          </div>
        </div>
        <p class="flex items-center gap-1.5 text-xs text-muted"><app-icon name="Radio" [size]="14" />Les nouvelles demandes s’affichent en direct.</p>
      </div>
    }`,
})
export class Overview implements OnInit {
  private readonly api = inject(Api);
  protected readonly alerts = inject(AgencyAlerts);
  protected readonly list = new Loader(() => this.api.agencyReports());
  private readonly open = computed(() => (this.list.data() ?? []).filter((r) => isOpen(r.status)));
  protected readonly fresh = computed(() => this.open().filter((r) => r.status === 'SUBMITTED'));
  protected readonly urgent = computed(() => this.open().filter((r) => r.urgency === 'URGENT'));
  protected readonly toDispatch = computed(() => this.open().filter((r) => !r.assigneeId).sort(PRIORITY));
  protected readonly awaiting = computed(() => this.open().filter((r) => r.status === 'AWAITING_RESIDENT'));
  protected readonly today = computed(() => {
    const d = new Date().toDateString();
    return this.open().filter((r) => r.scheduledAt && new Date(r.scheduledAt).toDateString() === d).sort((a, b) => a.scheduledAt!.localeCompare(b.scheduledAt!));
  });
  protected readonly satisfaction = computed(() => {
    const since = Date.now() - 30 * 86_400_000;
    const rated = (this.list.data() ?? []).filter((r) => r.feedbackRating && r.feedbackAt && new Date(r.feedbackAt).getTime() > since);
    if (!rated.length) return { value: '—', hint: 'Aucun avis' };
    const avg = rated.reduce((s, r) => s + (r.feedbackRating ?? 0), 0) / rated.length;
    return { value: `${avg.toLocaleString('fr-DZ', { maximumFractionDigits: 1 })} / 5`, hint: `${rated.length} avis` };
  });
  private readonly auth = inject(AuthService);
  protected readonly greeting = FR_GREETING[dayPart()];
  protected readonly today_ = frToday();
  protected readonly firstName = computed(() => (this.auth.user()?.fullName ?? '').split(' ')[0]);
  protected readonly summary = computed(() => {
    if (!this.list.data()) return 'Voici ce qui vous attend aujourd’hui.';
    const parts: string[] = [];
    const n = this.toDispatch().length, t = this.today().length, u = this.urgent().length;
    if (u) parts.push(`${u} urgence${u > 1 ? 's' : ''} ouverte${u > 1 ? 's' : ''}`);
    if (n) parts.push(`${n} signalement${n > 1 ? 's' : ''} à attribuer`);
    if (t) parts.push(`${t} intervention${t > 1 ? 's' : ''} aujourd’hui`);
    return parts.length ? `Au programme : ${parts.join(', ')}.` : 'Tout est sous contrôle : aucune demande en attente. Belle journée !';
  });
  protected icon(k: string) { return k === 'new_report' ? 'Inbox' : k === 'feedback' ? 'Star' : k === 'reopened' ? 'RotateCcw' : 'MessageSquare'; }
  protected readonly time = fr.time;
  protected readonly rel = fr.relative;
  protected readonly unit = unitLabel;
  protected label(k: keyof typeof ALERT_LABEL) { return ALERT_LABEL[k]; }

  constructor() { effect(() => { if (this.alerts.tick()) void this.list.load(true); }); }
  ngOnInit() { void this.list.load(); }
}
