import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { Loader } from '../core/load';
import { AgencyDto } from '../core/models';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { PageHeader } from '../agency/ui';
import { AgencyCover, AgencyLogo, TONES, contractState, money } from './agency-ui';

const FILTERS = [
  { id: 'toutes', label: 'Toutes' },
  { id: 'actives', label: 'Actives' },
  { id: 'renouveler', label: 'À renouveler' },
  { id: 'suspendues', label: 'Suspendues' },
] as const;
type Filter = (typeof FILTERS)[number]['id'];

/**
 * Portefeuille clients : chaque agence avec son identité, son contrat et son activité.
 * La fiche complète (légal, contrat, documents, actions) s’ouvre au clic.
 */
@Component({
  selector: 'app-agencies',
  imports: [FormsModule, RouterLink, Icon, Loading, PageHeader, AgencyLogo, AgencyCover],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Agences" subtitle="Nos clients : fiche légale, contrat, documents et activité de chaque agence">
      <a routerLink="/admin/agences/nouvelle" class="btn-primary"><app-icon name="Plus" [size]="16" />Nouvelle agence</a>
    </app-page-header>

    @if (!list.data()) { <app-loading /> } @else {
      <dl class="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div class="card p-4"><dt class="text-xs font-semibold text-muted">Agences actives</dt>
          <dd class="mt-1 text-2xl font-extrabold text-ink tabular-nums">{{ stats().active }}<span class="text-sm font-semibold text-muted"> / {{ list.data()!.length }}</span></dd></div>
        <div class="card p-4"><dt class="text-xs font-semibold text-muted">Revenu mensuel (actives)</dt>
          <dd class="mt-1 text-2xl font-extrabold text-ink tabular-nums">{{ money(stats().revenue) }}</dd></div>
        <div class="card p-4"><dt class="text-xs font-semibold text-muted">Contrats à renouveler (60 j)</dt>
          <dd class="mt-1 text-2xl font-extrabold tabular-nums" [class]="stats().renew ? 'text-progress-ink' : 'text-ink'">{{ stats().renew }}</dd></div>
        <div class="card p-4"><dt class="text-xs font-semibold text-muted">Contrats échus</dt>
          <dd class="mt-1 text-2xl font-extrabold tabular-nums" [class]="stats().expired ? 'text-danger-ink' : 'text-ink'">{{ stats().expired }}</dd></div>
      </dl>

      <div class="mb-4 flex flex-wrap items-center gap-2">
        @for (f of filters; track f.id) {
          <button type="button" class="chip" [attr.aria-pressed]="filter() === f.id" (click)="filter.set(f.id)">{{ f.label }}</button>
        }
        <label class="relative ms-auto w-full sm:w-64">
          <span class="sr-only">Rechercher une agence</span>
          <app-icon name="Search" [size]="16" class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
          <input class="input ps-9" type="search" placeholder="Nom, ville, raison sociale, NIF…" [ngModel]="query()" (ngModelChange)="query.set($event)" />
        </label>
      </div>

      <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        @for (a of shown(); track a.id) {
          @let c = contract(a);
          <a [routerLink]="['/admin/agences', a.id]" class="card group flex flex-col overflow-hidden transition-shadow hover:shadow-raised"
            [class.border-danger-ink/40]="!a.active" [attr.aria-label]="a.name">
            <div class="relative">
              <app-agency-cover [agency]="a" class="h-24" [class.grayscale]="!a.active" />
              <span class="absolute end-3 top-3 rounded-full px-2 py-0.5 text-[11px] font-bold shadow-sm"
                [class]="a.active ? 'bg-success-soft text-success-ink' : 'bg-danger-soft text-danger-ink'">{{ a.active ? 'Active' : 'Suspendue' }}</span>
              <app-agency-logo [agency]="a" [size]="60" class="absolute -bottom-7 start-4" />
            </div>
            <div class="flex flex-1 flex-col p-4 pt-9">
              <h2 class="font-bold text-ink group-hover:text-brand-ink">{{ a.name }}</h2>
              <p class="text-xs text-muted">{{ a.legalName || 'Raison sociale non renseignée' }}{{ a.city ? ' · ' + a.city : '' }}</p>
              <div class="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span class="rounded-full px-2 py-0.5 font-bold" [class]="tones[c.tone]">{{ c.label }}</span>
                @if (a.contractPlan) { <span class="rounded-full bg-sunken px-2 py-0.5 font-semibold text-ink-soft">{{ a.contractPlan }}</span> }
                @if (a.monthlyFee !== null) { <span class="font-semibold text-ink-soft">{{ money(a.monthlyFee) }}/mois</span> }
              </div>
              @if (c.progress !== null) {
                <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
                  <div class="h-full rounded-full" [class]="c.tone === 'danger' ? 'bg-danger-ink' : c.tone === 'progress' ? 'bg-progress-ink' : 'bg-success-ink'"
                    [style.width.%]="c.progress"></div>
                </div>
              }
              <dl class="mt-4 grid grid-cols-4 gap-1 text-center">
                @for (k of kpis; track k.key) {
                  <div class="rounded-control bg-sunken px-1 py-1.5">
                    <dt class="text-[10px] font-semibold tracking-wide text-muted uppercase">{{ k.label }}</dt>
                    <dd class="font-bold text-ink tabular-nums">{{ a[k.key] }}</dd>
                  </div>
                }
              </dl>
              <p class="mt-auto flex items-center gap-3 pt-4 text-xs text-muted">
                @if (a.contactName) { <span class="flex min-w-0 items-center gap-1 truncate"><app-icon name="UserRound" [size]="13" />{{ a.contactName }}</span> }
                <span class="flex items-center gap-1"><app-icon name="Paperclip" [size]="13" />{{ a.documents }} doc.</span>
                <span class="ms-auto flex items-center gap-1 font-semibold text-brand-ink">Fiche<app-icon name="ChevronRight" [size]="14" /></span>
              </p>
            </div>
          </a>
        } @empty {
          <p class="card p-6 text-center text-sm text-muted md:col-span-2 xl:col-span-3">
            {{ list.data()!.length ? 'Aucune agence ne correspond.' : 'Aucune agence. Créez la première pour lui confier des immeubles.' }}</p>
        }
      </div>
    }`,
})
export class Agencies implements OnInit {
  private readonly api = inject(Api);
  protected readonly list = new Loader(() => this.api.agencies());
  protected readonly filters = FILTERS;
  protected readonly filter = signal<Filter>('toutes');
  protected readonly query = signal('');
  protected readonly tones = TONES;
  protected readonly money = money;
  protected readonly contract = (a: AgencyDto) => contractState(a);
  protected readonly kpis: { key: 'residences' | 'units' | 'residents' | 'openReports'; label: string }[] = [
    { key: 'residences', label: 'Résid.' }, { key: 'units', label: 'Logts' }, { key: 'residents', label: 'Résidents' }, { key: 'openReports', label: 'Signal.' },
  ];

  protected readonly stats = computed(() => {
    const all = this.list.data() ?? [];
    const states = all.map((a) => contractState(a));
    return {
      active: all.filter((a) => a.active).length,
      revenue: all.filter((a) => a.active).reduce((s, a) => s + (a.monthlyFee ?? 0), 0),
      renew: states.filter((c) => c.tone === 'progress').length,
      expired: states.filter((c) => c.tone === 'danger').length,
    };
  });

  protected readonly shown = computed(() => {
    const q = this.query().trim().toLowerCase();
    return (this.list.data() ?? []).filter((a) => {
      const f = this.filter();
      const tone = contractState(a).tone;
      if (f === 'actives' && !a.active) return false;
      if (f === 'suspendues' && a.active) return false;
      if (f === 'renouveler' && tone !== 'progress' && tone !== 'danger') return false;
      return !q || [a.name, a.city, a.legalName, a.nif, a.rcNumber, a.contactName, a.contractNumber].some((v) => v?.toLowerCase().includes(q));
    });
  });

  ngOnInit() { void this.list.load(); }
}
