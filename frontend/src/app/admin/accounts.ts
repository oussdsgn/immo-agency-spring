import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Api } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { problem } from '../core/http';
import { Loader } from '../core/load';
import { AccountDto, AgencyDto, Role } from '../core/models';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { Confirm } from '../shared/confirm';
import { Toasts } from '../shared/toast';
import { PageHeader, fr } from '../agency/ui';

const ROLE: Record<Role, string> = { RESIDENT: 'Résident', PENDING_STAFF: 'En attente', AGENT: 'Agent', ADMIN: 'Administrateur' };
const FILTERS = [
  { id: 'tous', label: 'Tous' },
  { id: 'attente', label: 'En attente' },
  { id: 'equipe', label: 'Équipe' },
  { id: 'residents', label: 'Résidents' },
] as const;
type Filter = (typeof FILTERS)[number]['id'];

/** Tous les comptes : validation des demandes d’accès, rôles de l’équipe, suppression. */
@Component({
  selector: 'app-accounts',
  imports: [FormsModule, Icon, Loading, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Comptes" subtitle="Validez les demandes d’accès, gérez les rôles de l’équipe et les comptes résidents" />
    <div class="mb-4 flex flex-wrap items-center gap-2">
      @for (f of filters; track f.id) {
        <button type="button" class="chip" [attr.aria-pressed]="filter() === f.id" (click)="filter.set(f.id)">{{ f.label }} ({{ count(f.id) }})</button>
      }
      <input class="input ms-auto w-full sm:w-64" type="search" placeholder="Rechercher un nom ou un e-mail" aria-label="Rechercher un compte"
        [ngModel]="query()" (ngModelChange)="query.set($event)" />
    </div>
    @if (!list.data()) { <app-loading /> } @else {
      <div class="card overflow-hidden"><ul class="divide-y divide-line">
        @for (a of shown(); track a.id) {
          <li class="flex flex-wrap items-center gap-3 px-4 py-3">
            <span class="min-w-0 flex-1">
              <span class="block font-semibold text-ink">{{ a.fullName }}{{ a.id === auth.user()?.id ? ' (vous)' : '' }}</span>
              <span class="block text-xs text-muted">{{ a.email }}{{ a.phone ? ' · ' + a.phone : '' }} · depuis le {{ date(a.createdAt) }}
                @if (a.role === 'RESIDENT') { · {{ a.units }} logement(s) · {{ a.reports }} signalement(s) }</span>
              @if (a.agencyName) {
                <span class="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-brand-ink"><app-icon name="Landmark" [size]="12" />{{ a.agencyName }}</span>
              }
            </span>
            @if (a.invited) {
              <span class="badge badge-attention"
                title="Compte importé : le résident l’active en s’inscrivant avec son e-mail et le code de son logement">Invitation en attente</span>
            }
            <span class="badge" [class]="tone(a.role)">{{ role[a.role] }}</span>
            @if (a.id !== auth.user()?.id) {
              @if (a.role !== 'RESIDENT') {
                @if (a.role === 'AGENT' || a.role === 'PENDING_STAFF') {
                  <select class="input min-h-9 w-auto max-w-52 py-1.5 text-sm" [value]="a.agencyId ?? ''" (change)="assign(a, $any($event.target).value)"
                    [attr.aria-label]="'Agence de ' + a.fullName">
                    @if (!a.agencyId) { <option value="" disabled>Choisir une agence…</option> }
                    @for (g of agencies.data() ?? []; track g.id) { <option [value]="g.id" [selected]="g.id === a.agencyId">{{ g.name }}</option> }
                  </select>
                }
                @if (a.role === 'PENDING_STAFF') {
                  <button type="button" class="btn-primary btn-sm" [disabled]="!a.agencyId" (click)="setRole(a, 'AGENT')"
                    [attr.title]="a.agencyId ? null : 'Choisissez d’abord son agence'">Valider comme agent</button>
                }
                <select class="input min-h-9 w-auto py-1.5 text-sm" [value]="a.role" (change)="setRole(a, $any($event.target).value)" [attr.aria-label]="'Rôle de ' + a.fullName">
                  <option value="PENDING_STAFF">En attente</option><option value="AGENT">Agent</option><option value="ADMIN">Administrateur</option>
                </select>
              }
              <button type="button" class="grid size-9 place-items-center rounded-full text-muted hover:bg-danger-soft hover:text-danger-ink"
                (click)="remove(a)" [attr.aria-label]="'Supprimer le compte de ' + a.fullName"><app-icon name="Trash2" [size]="16" /></button>
            }
          </li>
        } @empty { <li class="p-6 text-center text-sm text-muted">Aucun compte.</li> }
      </ul></div>
    }`,
})
export class Accounts implements OnInit {
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  private readonly confirm = inject(Confirm);
  protected readonly auth = inject(AuthService);
  protected readonly list = new Loader(() => this.api.accounts());
  protected readonly agencies = new Loader<AgencyDto[]>(() => this.api.agencies());
  protected readonly filters = FILTERS;
  protected readonly role = ROLE;
  protected readonly date = fr.date;
  protected readonly filter = signal<Filter>(this.initialFilter());
  protected readonly query = signal('');
  protected readonly shown = computed(() => {
    const q = this.query().trim().toLowerCase();
    return (this.list.data() ?? []).filter((a) => this.matches(a, this.filter()) && (!q || (a.fullName + ' ' + a.email).toLowerCase().includes(q)));
  });

  ngOnInit() { void this.list.load(); void this.agencies.load(); }

  private initialFilter(): Filter {
    const f = inject(ActivatedRoute).snapshot.queryParamMap.get('filtre');
    return FILTERS.some((x) => x.id === f) ? (f as Filter) : 'tous';
  }

  private matches(a: AccountDto, f: Filter) {
    return f === 'tous' || (f === 'attente' && a.role === 'PENDING_STAFF') || (f === 'equipe' && (a.role === 'AGENT' || a.role === 'ADMIN'))
      || (f === 'residents' && a.role === 'RESIDENT');
  }

  count(f: Filter) { return (this.list.data() ?? []).filter((a) => this.matches(a, f)).length; }

  tone(r: Role) {
    return r === 'PENDING_STAFF' ? 'bg-progress-soft text-progress-ink' : r === 'ADMIN' ? 'bg-ink text-canvas' : r === 'AGENT' ? 'bg-brand-soft text-brand-ink' : 'bg-sunken text-ink-soft';
  }

  async setRole(a: AccountDto, role: Role) {
    if (role === 'AGENT' && !a.agencyId) {
      this.toasts.error('Choisissez d’abord l’agence de cet agent.');
      await this.list.load(true);
      return;
    }
    try {
      await this.api.setRole(a.id, role, role === 'AGENT' ? a.agencyId : null);
      this.toasts.show(`${a.fullName} : ${ROLE[role]}`);
    } catch (e) {
      this.toasts.error(problem(e).detail ?? 'Modification impossible.');
    }
    await this.list.load(true);
  }

  async assign(a: AccountDto, agencyId: string) {
    if (!agencyId) return;
    try {
      await this.api.assignAgency(a.id, agencyId);
      this.toasts.show(`${a.fullName} : ${this.agencies.data()?.find((g) => g.id === agencyId)?.name ?? 'agence'}`);
    } catch (e) {
      this.toasts.error(problem(e).detail ?? 'Modification impossible.');
    }
    await this.list.load(true);
  }

  async remove(a: AccountDto) {
    const extra = a.reports ? ` Ses ${a.reports} signalement(s) seront aussi supprimés.` : '';
    if (!(await this.confirm.ask({ title: `Supprimer le compte de ${a.fullName} ?`, message: `${a.email} — action définitive.${extra}`, confirmLabel: 'Supprimer le compte', danger: true }))) return;
    try {
      await this.api.deleteAccount(a.id);
      this.toasts.show('Compte supprimé');
    } catch (e) {
      this.toasts.error(problem(e).detail ?? 'Suppression impossible.');
    }
    await this.list.load(true);
  }
}
