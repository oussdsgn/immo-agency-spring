import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Api } from '../core/api.service';
import { Loader } from '../core/load';
import { STATUSES, isOpen } from '../core/models';
import { downloadCsv } from '../core/photos';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { AgencyAlerts } from './alerts';
import { ReportRow } from './report-row';
import { FR, PageHeader } from './ui';

const csvDate = (v: string | null) => {
  if (!v) return '';
  const d = new Date(v), p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** Liste filtrable ; les filtres sont dans l’URL (?statut=…&urgence=…) pour être partagés. */
@Component({
  selector: 'app-agency-reports',
  imports: [FormsModule, Icon, Loading, ReportRow, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Signalements" subtitle="Toutes les demandes des résidents">
      <button type="button" class="btn-secondary" [disabled]="!shown().length" (click)="exportCsv()"><app-icon name="Download" [size]="16" />Exporter (CSV)</button>
    </app-page-header>
    <div class="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
      <label class="lg:col-span-1"><span class="label">Recherche</span>
        <input class="input" type="search" placeholder="Réf., titre, résident…" [ngModel]="q() ?? ''" (ngModelChange)="set('q', $event)" /></label>
      <label><span class="label">Statut</span>
        <select class="input" [ngModel]="statut() ?? ''" (ngModelChange)="set('statut', $event)">
          <option value="">Ouverts</option><option value="ALL">Tous</option>
          @for (s of statuses; track s) { <option [value]="s">{{ status[s] }}</option> }
        </select></label>
      <label><span class="label">Urgence</span>
        <select class="input" [ngModel]="urgence() ?? ''" (ngModelChange)="set('urgence', $event)">
          <option value="">Toutes</option><option value="URGENT">Urgent</option><option value="NORMAL">Normal</option><option value="LOW">Faible</option>
        </select></label>
      <label><span class="label">Résidence</span>
        <select class="input" [ngModel]="residence() ?? ''" (ngModelChange)="set('residence', $event)">
          <option value="">Toutes</option>
          @for (r of residences(); track r[0]) { <option [value]="r[0]">{{ r[1] }}</option> }
        </select></label>
      <label><span class="label">Technicien</span>
        <select class="input" [ngModel]="technicien() ?? ''" (ngModelChange)="set('technicien', $event)">
          <option value="">Tous</option><option value="NONE">Non assigné</option>
          @for (t of technicians(); track t[0]) { <option [value]="t[0]">{{ t[1] }}</option> }
        </select></label>
    </div>
    @if (list.error()) {
      <p class="card p-4 text-sm text-danger-ink" role="alert">Impossible de charger les signalements. <button type="button" class="underline" (click)="list.load()">Réessayer</button></p>
    } @else if (!list.data()) {
      <app-loading />
    } @else {
      <p class="mb-2 text-sm text-muted">{{ shown().length }} résultat(s)</p>
      <div class="card overflow-hidden">
        <ul class="divide-y divide-line">
          @for (r of shown(); track r.id) { <li><app-report-row [report]="r" /></li> }
          @empty { <li class="p-8 text-center text-sm text-muted">Aucun signalement pour ces filtres.</li> }
        </ul>
      </div>
    }`,
})
export class AgencyReports implements OnInit {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly alerts = inject(AgencyAlerts);
  readonly q = input<string>();
  readonly statut = input<string>();
  readonly urgence = input<string>();
  readonly residence = input<string>();
  readonly technicien = input<string>();
  protected readonly statuses = STATUSES;
  protected readonly status = FR.status;
  protected readonly list = new Loader(() => this.api.agencyReports());
  protected readonly residences = computed(() => [...new Map((this.list.data() ?? []).map((r) => [r.residenceId, r.residenceName])).entries()]);
  protected readonly technicians = computed(() =>
    [...new Map((this.list.data() ?? []).filter((r) => r.assigneeId).map((r) => [r.assigneeId!, r.assigneeName ?? ''])).entries()]);
  protected readonly shown = computed(() => {
    const q = (this.q() ?? '').trim().toLowerCase();
    return (this.list.data() ?? []).filter((r) => {
      const s = this.statut() ?? '';
      if (s === '' && !isOpen(r.status)) return false;
      if (s && s !== 'ALL' && r.status !== s) return false;
      if (this.urgence() && r.urgency !== this.urgence()) return false;
      if (this.residence() && r.residenceId !== this.residence()) return false;
      if (this.technicien() === 'NONE' && r.assigneeId) return false;
      if (this.technicien() && this.technicien() !== 'NONE' && r.assigneeId !== this.technicien()) return false;
      if (q && ![r.reference, r.title, r.residentName, r.residenceName, r.unitNumber].some((v) => v?.toLowerCase().includes(q))) return false;
      return true;
    });
  });

  constructor() { effect(() => { if (this.alerts.tick()) void this.list.load(true); }); }
  ngOnInit() { void this.list.load(); }

  set(key: string, value: string) {
    void this.router.navigate([], { queryParams: { [key]: value || null }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  exportCsv() {
    const header = ['Référence', 'Reçu le', 'Agence', 'Résidence', 'Bâtiment', 'Logement', 'Catégorie', 'Titre', 'Urgence', 'Statut', 'Technicien',
      'Rendez-vous', 'Résident', 'Téléphone', 'E-mail', 'Résolu le', 'Délai de résolution (heures)', 'Note du résident'];
    const rows = this.shown().map((r) => [
      r.reference, csvDate(r.createdAt), r.agencyName, r.residenceName, r.buildingName, r.unitNumber, FR.category[r.category], r.title, FR.urgency[r.urgency],
      FR.status[r.status], r.assigneeName, csvDate(r.scheduledAt), r.residentName, r.residentPhone, r.residentEmail, csvDate(r.resolvedAt),
      r.resolvedAt ? Math.round((new Date(r.resolvedAt).getTime() - new Date(r.createdAt).getTime()) / 36e5) : '', r.feedbackRating,
    ]);
    downloadCsv(`signalements-${new Date().toISOString().slice(0, 10)}.csv`, header, rows);
  }
}
