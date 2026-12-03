import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { problem } from '../core/http';
import { Loader } from '../core/load';
import { AgencyDto, CATEGORIES, ReportCategory, TechnicianDto } from '../core/models';
import { AuthService } from '../core/auth.service';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { Toasts } from '../shared/toast';
import { FR, PageHeader } from './ui';

@Component({
  selector: 'app-technicians',
  imports: [FormsModule, Icon, Loading, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Techniciens" [subtitle]="auth.isAdmin() ? 'Techniciens et prestataires de chaque agence' : 'Les techniciens et prestataires de ' + (auth.user()?.agencyName ?? 'votre agence')" />
    <form class="card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:items-end" [class]="auth.isAdmin() ? 'lg:grid-cols-6' : 'lg:grid-cols-5'" (ngSubmit)="add()">
      @if (auth.isAdmin()) {
        <label><span class="label">Agence</span><select class="input" name="a" required [(ngModel)]="agencyId">
          <option [ngValue]="null" disabled>Choisir…</option>
          @for (g of agencies.data() ?? []; track g.id) { <option [ngValue]="g.id">{{ g.name }}</option> }</select></label>
      }
      <label class="lg:col-span-1"><span class="label">Nom</span><input class="input" name="n" maxlength="120" required [(ngModel)]="name" /></label>
      <label><span class="label">Métier</span><select class="input" name="t" [(ngModel)]="trade">
        @for (c of categories; track c) { <option [value]="c">{{ cat[c] }}</option> }</select></label>
      <label><span class="label">Téléphone</span><input class="input" name="p" type="tel" maxlength="30" [(ngModel)]="phone" /></label>
      <label><span class="label">Entreprise <span class="font-normal text-muted">(facultatif)</span></span><input class="input" name="c" maxlength="120" [(ngModel)]="company" /></label>
      <button type="submit" class="btn-primary" [disabled]="busy() || name.trim().length < 2 || (auth.isAdmin() && !agencyId)"><app-icon name="Plus" [size]="16" />Ajouter</button>
    </form>
    @if (!list.data()) { <app-loading /> } @else {
      <div class="card overflow-hidden"><ul class="divide-y divide-line">
        @for (t of list.data(); track t.id) {
          <li class="flex flex-wrap items-center gap-3 px-4 py-3" [class.opacity-60]="!t.active">
            <span class="grid size-9 place-items-center rounded-full bg-sunken text-ink-soft"><app-icon name="HardHat" [size]="16" /></span>
            <span class="min-w-0 flex-1"><span class="block font-semibold text-ink">{{ t.name }}{{ t.company ? ' (' + t.company + ')' : '' }}</span>
              <span class="block text-xs text-muted">{{ cat[t.trade] }}@if (t.phone) { · <span dir="ltr">{{ t.phone }}</span> }@if (auth.isAdmin()) { · <span class="font-semibold text-brand-ink">{{ t.agencyName }}</span> }</span></span>
            <span class="rounded-full px-2.5 py-0.5 text-xs font-bold" [class]="t.active ? 'bg-success-soft text-success-ink' : 'bg-sunken text-muted'">{{ t.active ? 'Actif' : 'Inactif' }}</span>
            <button type="button" class="btn-ghost" (click)="toggle(t)">{{ t.active ? 'Désactiver' : 'Réactiver' }}</button>
          </li>
        } @empty { <li class="p-6 text-center text-sm text-muted">Aucun technicien pour le moment.</li> }
      </ul></div>
    }`,
})
export class Technicians implements OnInit {
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  protected readonly categories = CATEGORIES;
  protected readonly cat = FR.category;
  protected readonly auth = inject(AuthService);
  protected readonly list = new Loader(() => this.api.technicians(true));
  protected readonly agencies = new Loader<AgencyDto[]>(() => this.api.agencies());
  agencyId: string | null = null;
  protected readonly busy = signal(false);
  name = ''; trade: ReportCategory = 'PLUMBING'; phone = ''; company = '';
  ngOnInit() { void this.list.load(); if (this.auth.isAdmin()) void this.agencies.load(); }

  async add() {
    this.busy.set(true);
    try {
      await this.api.addTechnician({ name: this.name.trim(), trade: this.trade, phone: this.phone.trim() || undefined, company: this.company.trim() || undefined, agencyId: this.agencyId });
      this.name = ''; this.phone = ''; this.company = '';
      this.toasts.show('Technicien ajouté');
      await this.list.load(true);
    } catch (e) {
      this.toasts.error(problem(e).fields?.['phone'] ? 'Numéro de téléphone invalide.' : 'L’ajout a échoué.');
    } finally {
      this.busy.set(false);
    }
  }

  async toggle(t: TechnicianDto) {
    await this.api.setTechnicianActive(t.id, !t.active);
    await this.list.load(true);
  }
}
