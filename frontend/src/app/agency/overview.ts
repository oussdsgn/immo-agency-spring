import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { Loader } from '../core/load';
import { AgencyReportSummaryDto, isOpen } from '../core/models';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { ALERT_LABEL, AgencyAlerts } from './alerts';
import { ReportRow } from './report-row';
import { Kpi, PageHeader, fr, unitLabel } from './ui';

const PRIORITY = (a: AgencyReportSummaryDto, b: AgencyReportSummaryDto) =>
  (b.urgency === 'URGENT' ? 1 : 0) - (a.urgency === 'URGENT' ? 1 : 0) || a.createdAt.localeCompare(b.createdAt);

@Component({
  selector: 'app-overview',
  imports: [RouterLink, Icon, Loading, ReportRow, Kpi, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Vue d’ensemble" subtitle="Ce qui demande votre attention aujourd’hui" />
    @if (list.error()) {
      <p class="card p-4 text-sm text-danger-ink" role="alert">Impossible de charger les signalements. <button type="button" class="underline" (click)="list.load()">Réessayer</button></p>
    } @else if (!list.data()) {
      <app-loading [count]="3" />
    } @else {
      <div class="space-y-8">
        <div class="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <app-kpi icon="Inbox" label="Nouveaux" [value]="fresh().length" to="/agence/signalements" [query]="{ statut: 'SUBMITTED' }" tone="brand" />
          <app-kpi icon="CircleAlert" label="Urgents ouverts" [value]="urgent().length" to="/agence/signalements" [query]="{ urgence: 'URGENT' }" [tone]="urgent().length ? 'danger' : 'neutral'" />
          <app-kpi icon="AlarmClock" label="À planifier" [value]="toDispatch().length" to="/agence/interventions" tone="progress" />
          <app-kpi icon="CalendarClock" label="Interventions aujourd’hui" [value]="today().length" to="/agence/interventions" tone="info" />
          <app-kpi icon="Star" label="Satisfaction (30 j)" [value]="satisfaction().value" [hint]="satisfaction().hint" tone="success" />
        </div>
        <div class="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section class="min-w-0" aria-labelledby="queue">
            <div class="mb-3 flex items-baseline justify-between"><h2 id="queue" class="section-title">À traiter en priorité</h2>
              <a routerLink="/agence/signalements" class="text-sm font-semibold text-brand-ink hover:underline">Tous les signalements</a></div>
            <div class="card overflow-hidden">
              <ul class="divide-y divide-line">
                @for (r of toDispatch().slice(0, 8); track r.id) { <li><app-report-row [report]="r" /></li> }
                @empty { <li class="p-6 text-center text-sm text-muted">Rien en attente : tous les signalements ouverts ont un technicien.</li> }
              </ul>
            </div>
            @if (awaiting().length) {
              <p class="mt-3 text-sm text-muted">{{ awaiting().length }} signalement(s) en attente de réponse d’un résident.
                <a routerLink="/agence/signalements" [queryParams]="{ statut: 'AWAITING_RESIDENT' }" class="font-semibold text-brand-ink hover:underline">Voir</a></p>
            }
          </section>
          <div class="min-w-0 space-y-6">
            <section aria-labelledby="today">
              <h2 id="today" class="section-title mb-3">Interventions du jour</h2>
              <div class="card overflow-hidden">
                <ul class="divide-y divide-line">
                  @for (r of today(); track r.id) {
                    <li><a [routerLink]="['/agence/signalements', r.id]" class="flex items-center gap-3 px-4 py-3 hover:bg-sunken/60">
                      <span class="w-14 shrink-0 text-sm font-bold text-ink tabular-nums">{{ time(r.scheduledAt!) }}</span>
                      <span class="min-w-0 flex-1"><span class="block truncate text-sm font-semibold text-ink">{{ r.title }}</span>
                        <span class="block truncate text-xs text-muted">{{ r.assigneeName }} · {{ unit(r) }}</span></span></a></li>
                  } @empty { <li class="p-4 text-sm text-muted">Aucune intervention planifiée aujourd’hui.</li> }
                </ul>
              </div>
            </section>
            <section aria-labelledby="feed">
              <h2 id="feed" class="section-title mb-3">Activité en direct</h2>
              <div class="card overflow-hidden">
                <ul class="divide-y divide-line">
                  @for (a of alerts.alerts().slice(0, 8); track a.id) {
                    <li><a [routerLink]="['/agence/signalements', a.reportId]" class="block px-4 py-3 hover:bg-sunken/60">
                      <span class="block text-xs font-semibold" [class]="a.urgent ? 'text-danger-ink' : 'text-brand-ink'">{{ label(a.kind) }} · {{ rel(a.at) }}</span>
                      <span class="block truncate text-sm font-semibold text-ink">{{ a.reference }} — {{ a.title }}</span></a></li>
                  } @empty {
                    <li class="p-4 text-sm text-muted">{{ alerts.link() === 'live' ? 'En attente d’activité des résidents… Les nouveaux signalements apparaîtront ici instantanément.' : 'Connexion au flux en direct…' }}</li>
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
  protected readonly time = fr.time;
  protected readonly rel = fr.relative;
  protected readonly unit = unitLabel;
  protected label(k: keyof typeof ALERT_LABEL) { return ALERT_LABEL[k]; }

  constructor() { effect(() => { if (this.alerts.tick()) void this.list.load(true); }); }
  ngOnInit() { void this.list.load(); }
}
