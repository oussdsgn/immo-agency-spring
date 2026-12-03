import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { Loader } from '../core/load';
import { Loading } from '../shared/states';
import { Toasts } from '../shared/toast';
import { Kpi } from '../agency/ui';
import { AuthService } from '../core/auth.service';
import { Icon } from '../shared/icon';
import { FR_GREETING, Skyline, dayPart, frToday } from '../shared/illustration';
import { contractState } from './agency-ui';

/** Chiffres clés de l’administration. */
@Component({
  selector: 'app-admin-overview',
  imports: [RouterLink, Kpi, Loading, Icon, Skyline],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero mb-8 animate-fade-up p-6 sm:p-8">
      <app-skyline class="absolute end-4 bottom-0 hidden h-40 w-64 md:block lg:end-10" />
      <div class="relative max-w-xl">
        <p class="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold tracking-wide uppercase ring-1 ring-white/25">
          <app-icon name="ShieldCheck" [size]="14" />Administration</p>
        <h1 class="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">{{ greeting }}, {{ firstName() }}
          <span class="inline-block origin-[70%_70%] animate-wave" aria-hidden="true">👋</span></h1>
        <p class="mt-2 text-white/90"><span class="first-letter:uppercase inline-block">{{ today_ }}</span> · {{ summary() }}</p>
        <div class="mt-5 flex flex-wrap gap-2">
          <a routerLink="/admin/agences/nouvelle" class="btn-light"><app-icon name="Plus" [size]="16" />Nouvelle agence</a>
          <a routerLink="/admin/comptes" [queryParams]="{ filtre: 'attente' }" class="btn-glass"><app-icon name="UserCheck" [size]="16" />Valider les accès</a>
          <a routerLink="/admin/import-export" class="btn-glass"><app-icon name="FileSpreadsheet" [size]="16" />Importer un fichier Excel</a>
        </div>
      </div>
    </section>
    @if (stats.data(); as s) {
      @if (s.accounts.PENDING_STAFF > 0) {
        <a routerLink="/admin/comptes" [queryParams]="{ filtre: 'attente' }"
          class="card card-hover mb-3 flex items-center justify-between gap-3 border-progress-ink/30 bg-progress-soft p-3 text-sm font-semibold text-progress-ink">
          <span class="flex items-center gap-3"><span class="grid size-9 shrink-0 place-items-center rounded-full bg-white/70"><app-icon name="Hourglass" [size]="18" /></span>
          {{ s.accounts.PENDING_STAFF }} demande(s) d’accès à valider</span><app-icon name="ArrowRight" [size]="18" class="flip-rtl" /></a>
      }
      @for (c of contractAlerts(); track c.id) {
        <a [routerLink]="['/admin/agences', c.id]"
          class="card card-hover mb-3 flex items-center justify-between gap-3 p-3 text-sm font-semibold"
          [class]="c.tone === 'danger' ? 'border-danger-ink/30 bg-danger-soft text-danger-ink' : 'border-progress-ink/30 bg-progress-soft text-progress-ink'">
          <span class="flex items-center gap-3"><span class="grid size-9 shrink-0 place-items-center rounded-full bg-white/70"><app-icon [name]="c.tone === 'danger' ? 'CircleAlert' : 'CalendarClock'" [size]="18" /></span>
          Contrat {{ c.name }} : {{ c.label }}</span><app-icon name="ArrowRight" [size]="18" class="flip-rtl" /></a>
      }
      <div class="mt-3 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section class="card flex items-center gap-5 p-5" aria-labelledby="occ">
          <svg viewBox="0 0 36 36" class="size-28 shrink-0 -rotate-90" aria-hidden="true">
            <circle cx="18" cy="18" r="15.9" fill="none" class="stroke-sunken" stroke-width="3.2" />
            <circle cx="18" cy="18" r="15.9" fill="none" class="stroke-success-ink transition-[stroke-dasharray] duration-700" stroke-width="3.2" stroke-linecap="round"
              [attr.stroke-dasharray]="occPct() + ' 100'" />
          </svg>
          <div>
            <h2 id="occ" class="section-title">Taux d’occupation</h2>
            <p class="mt-1 text-3xl font-extrabold text-ink tabular-nums">{{ occPct() }} %</p>
            <p class="text-sm text-muted">{{ s.occupiedUnits }} logements occupés sur {{ s.units }}</p>
          </div>
        </section>
        <section class="card p-5" aria-labelledby="flow">
          <div class="flex items-baseline justify-between"><h2 id="flow" class="section-title">Signalements par statut</h2>
            <span class="text-sm text-muted tabular-nums">{{ total() }} au total</span></div>
          <div class="mt-4 flex h-3 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
            @for (b of breakdown(); track b.label) { <span class="h-full transition-all duration-700" [class]="b.bar" [style.width.%]="b.pct"></span> }
          </div>
          <ul class="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
            @for (b of breakdown(); track b.label) {
              <li class="flex items-center gap-2 text-sm"><span class="size-2.5 shrink-0 rounded-full" [class]="b.bar"></span>
                <span class="text-ink-soft">{{ b.label }}</span><span class="ms-auto font-bold text-ink tabular-nums">{{ b.value }}</span></li>
            }
          </ul>
        </section>
      </div>
      <h2 class="section-title mt-8 mb-3">Comptes</h2>
      <div class="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <app-kpi icon="ShieldCheck" label="Administrateurs" [value]="s.accounts.ADMIN" to="/admin/comptes" [query]="{ filtre: 'equipe' }" tone="neutral" />
        <app-kpi icon="Users" label="Agents" [value]="s.accounts.AGENT" to="/admin/comptes" [query]="{ filtre: 'equipe' }" tone="brand" />
        <app-kpi icon="Hourglass" label="En attente" [value]="s.accounts.PENDING_STAFF" to="/admin/comptes" [query]="{ filtre: 'attente' }" tone="progress" />
        <app-kpi icon="UserRound" label="Résidents" [value]="s.accounts.RESIDENT" to="/admin/comptes" [query]="{ filtre: 'residents' }" tone="info" />
      </div>
      <h2 class="section-title mt-8 mb-3">Patrimoine</h2>
      <div class="stagger grid grid-cols-2 gap-3 lg:grid-cols-5">
        <app-kpi icon="Landmark" label="Agences" [value]="s.agencies" to="/admin/agences" tone="brand" />
        <app-kpi icon="Building2" label="Résidences" [value]="s.residences" to="/admin/immeubles" />
        <app-kpi icon="Building" label="Bâtiments" [value]="s.buildings" to="/admin/immeubles" />
        <app-kpi icon="DoorOpen" label="Logements" [value]="s.units" to="/admin/immeubles" />
        <app-kpi icon="House" label="Logements occupés" [value]="s.occupiedUnits" [hint]="occupancy()" to="/admin/immeubles" tone="success" />
      </div>
      <h2 class="section-title mt-8 mb-3">Activité des agences</h2>
      <div class="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <app-kpi icon="ClipboardList" label="Signalements ouverts" [value]="open()" [hint]="total() + ' au total'" to="/agence/signalements" tone="brand" />
        <app-kpi icon="HardHat" label="Techniciens actifs" [value]="s.activeTechnicians" to="/agence/techniciens" />
        <app-kpi icon="Megaphone" label="Biens publiés" [value]="s.publishedListings" to="/agence" />
        <app-kpi icon="Inbox" label="Demandes à traiter" [value]="s.openLeads" to="/agence/demandes" tone="progress" />
      </div>
    } @else { <app-loading /> }

    <section class="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-card border border-dashed border-line-strong bg-surface/60 p-4">
      <p class="flex items-start gap-2 text-sm text-ink-soft"><app-icon name="Lightbulb" [size]="18" class="mt-0.5 shrink-0 text-progress-ink" />Données de démonstration : résidences, logements (codes BAHIA12A…), techniciens, annonces et biens. Sans effet si elles sont déjà chargées.</p>
      <button type="button" class="btn-secondary" [disabled]="busy()" (click)="demo()">Charger les données de démonstration</button>
    </section>`,
})
export class AdminOverview implements OnInit {
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  protected readonly stats = new Loader(() => this.api.adminStats());
  protected readonly busy = signal(false);
  private readonly agencies = new Loader(() => this.api.agencies());
  /** Contrats échus (sans reconduction) ou arrivant à échéance dans les 60 jours. */
  protected readonly contractAlerts = computed(() => (this.agencies.data() ?? [])
    .map((a) => ({ id: a.id, name: a.name, ...contractState(a) }))
    .filter((c) => c.tone === 'danger' || (c.tone === 'progress' && c.daysLeft !== null && c.daysLeft >= 0))
    .sort((x, y) => (x.daysLeft ?? 0) - (y.daysLeft ?? 0)));
  protected readonly open = computed(() => {
    const r = this.stats.data()?.reports;
    return r ? r.SUBMITTED + r.UNDER_REVIEW + r.IN_PROGRESS + r.AWAITING_RESIDENT : 0;
  });
  protected readonly total = computed(() => Object.values(this.stats.data()?.reports ?? {}).reduce((a, b) => a + b, 0));
  protected readonly occupancy = computed(() => {
    const s = this.stats.data();
    return s && s.units ? Math.round((100 * s.occupiedUnits) / s.units) + ' %' : '';
  });

  private readonly auth = inject(AuthService);
  protected readonly greeting = FR_GREETING[dayPart()];
  protected readonly today_ = frToday();
  protected readonly firstName = computed(() => (this.auth.user()?.fullName ?? '').split(' ')[0]);
  protected readonly occPct = computed(() => {
    const s = this.stats.data();
    return s && s.units ? Math.round((100 * s.occupiedUnits) / s.units) : 0;
  });
  protected readonly breakdown = computed(() => {
    const r = this.stats.data()?.reports;
    if (!r) return [];
    const t = this.total() || 1;
    return [
      { label: 'Nouveaux', value: r.SUBMITTED, bar: 'bg-brand' },
      { label: 'En examen', value: r.UNDER_REVIEW, bar: 'bg-info-ink' },
      { label: 'En cours', value: r.IN_PROGRESS, bar: 'bg-progress-ink' },
      { label: 'Infos requises', value: r.AWAITING_RESIDENT, bar: 'bg-attention-ink' },
      { label: 'Résolus', value: r.RESOLVED + (r.CLOSED ?? 0), bar: 'bg-success-ink' },
      { label: 'Refusés', value: r.REJECTED ?? 0, bar: 'bg-neutral-ink/50' },
    ].map((b) => ({ ...b, pct: (100 * b.value) / t }));
  });
  protected readonly summary = computed(() => {
    const s = this.stats.data();
    if (!s) return 'Chargement des chiffres…';
    const pending = s.accounts.PENDING_STAFF, alerts = this.contractAlerts().length;
    const bits = [`${s.agencies} agence${s.agencies > 1 ? 's' : ''}`, `${s.accounts.RESIDENT} résidents`];
    if (pending) bits.push(`${pending} accès à valider`);
    if (alerts) bits.push(`${alerts} contrat${alerts > 1 ? 's' : ''} à suivre`);
    return bits.join(' · ');
  });

  ngOnInit() { void this.stats.load(); void this.agencies.load(); }

  async demo() {
    this.busy.set(true);
    try {
      await this.api.loadDemoData();
      this.toasts.show('Données de démonstration chargées');
      await this.stats.load(true);
    } catch {
      this.toasts.error('Chargement impossible.');
    } finally {
      this.busy.set(false);
    }
  }
}
