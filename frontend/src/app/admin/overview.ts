import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { Loader } from '../core/load';
import { Loading } from '../shared/states';
import { Toasts } from '../shared/toast';
import { Kpi, PageHeader } from '../agency/ui';
import { contractState } from './agency-ui';

/** Chiffres clés de l’administration. */
@Component({
  selector: 'app-admin-overview',
  imports: [RouterLink, Kpi, Loading, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Administration" subtitle="Agences, comptes, structure des immeubles et chiffres clés" />
    @if (stats.data(); as s) {
      @if (s.accounts.PENDING_STAFF > 0) {
        <a routerLink="/admin/comptes" [queryParams]="{ filtre: 'attente' }"
          class="card mb-6 flex items-center justify-between gap-3 border-progress-ink/30 bg-progress-soft p-4 text-sm font-semibold text-progress-ink">
          {{ s.accounts.PENDING_STAFF }} demande(s) d’accès à valider<span aria-hidden="true">→</span></a>
      }
      @for (c of contractAlerts(); track c.id) {
        <a [routerLink]="['/admin/agences', c.id]"
          class="card mb-3 flex items-center justify-between gap-3 p-4 text-sm font-semibold"
          [class]="c.tone === 'danger' ? 'border-danger-ink/30 bg-danger-soft text-danger-ink' : 'border-progress-ink/30 bg-progress-soft text-progress-ink'">
          Contrat {{ c.name }} : {{ c.label }}<span aria-hidden="true">→</span></a>
      }
      <h2 class="section-title mt-3 mb-3">Comptes</h2>
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <app-kpi icon="ShieldCheck" label="Administrateurs" [value]="s.accounts.ADMIN" to="/admin/comptes" [query]="{ filtre: 'equipe' }" tone="neutral" />
        <app-kpi icon="Users" label="Agents" [value]="s.accounts.AGENT" to="/admin/comptes" [query]="{ filtre: 'equipe' }" tone="brand" />
        <app-kpi icon="Hourglass" label="En attente" [value]="s.accounts.PENDING_STAFF" to="/admin/comptes" [query]="{ filtre: 'attente' }" tone="progress" />
        <app-kpi icon="UserRound" label="Résidents" [value]="s.accounts.RESIDENT" to="/admin/comptes" [query]="{ filtre: 'residents' }" tone="info" />
      </div>
      <h2 class="section-title mt-8 mb-3">Patrimoine</h2>
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <app-kpi icon="Landmark" label="Agences" [value]="s.agencies" to="/admin/agences" tone="brand" />
        <app-kpi icon="Building2" label="Résidences" [value]="s.residences" to="/admin/immeubles" />
        <app-kpi icon="Building" label="Bâtiments" [value]="s.buildings" to="/admin/immeubles" />
        <app-kpi icon="DoorOpen" label="Logements" [value]="s.units" to="/admin/immeubles" />
        <app-kpi icon="House" label="Logements occupés" [value]="s.occupiedUnits" [hint]="occupancy()" to="/admin/immeubles" tone="success" />
      </div>
      <h2 class="section-title mt-8 mb-3">Activité des agences</h2>
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <app-kpi icon="ClipboardList" label="Signalements ouverts" [value]="open()" [hint]="total() + ' au total'" to="/agence/signalements" tone="brand" />
        <app-kpi icon="HardHat" label="Techniciens actifs" [value]="s.activeTechnicians" to="/agence/techniciens" />
        <app-kpi icon="Megaphone" label="Biens publiés" [value]="s.publishedListings" to="/agence" />
        <app-kpi icon="Inbox" label="Demandes à traiter" [value]="s.openLeads" to="/agence/demandes" tone="progress" />
      </div>
    } @else { <app-loading /> }

    <section class="card mt-8 flex flex-wrap items-center justify-between gap-3 p-4">
      <p class="text-sm text-ink-soft">Données de démonstration : résidences, logements (codes BAHIA12A…), techniciens, annonces et biens. Sans effet si elles sont déjà chargées.</p>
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
