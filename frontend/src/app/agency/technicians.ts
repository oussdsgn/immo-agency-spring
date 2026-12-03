import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { problem } from '../core/http';
import { Loader } from '../core/load';
import { CATEGORIES, ReportCategory, TechnicianDto } from '../core/models';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { Toasts } from '../shared/toast';
import { FR, PageHeader } from './ui';

@Component({
  selector: 'app-technicians',
  imports: [FormsModule, Icon, Loading, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Techniciens" subtitle="Vos techniciens et prestataires" />
    <form class="card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end" (ngSubmit)="add()">
      <label class="lg:col-span-1"><span class="label">Nom</span><input class="input" name="n" maxlength="120" required [(ngModel)]="name" /></label>
      <label><span class="label">Métier</span><select class="input" name="t" [(ngModel)]="trade">
        @for (c of categories; track c) { <option [value]="c">{{ cat[c] }}</option> }</select></label>
      <label><span class="label">Téléphone</span><input class="input" name="p" type="tel" maxlength="30" [(ngModel)]="phone" /></label>
      <label><span class="label">Entreprise <span class="font-normal text-muted">(facultatif)</span></span><input class="input" name="c" maxlength="120" [(ngModel)]="company" /></label>
      <button type="submit" class="btn-primary" [disabled]="busy() || name.trim().length < 2"><app-icon name="Plus" [size]="16" />Ajouter</button>
    </form>
    @if (!list.data()) { <app-loading /> } @else {
      <div class="card overflow-hidden"><ul class="divide-y divide-line">
        @for (t of list.data(); track t.id) {
          <li class="flex flex-wrap items-center gap-3 px-4 py-3" [class.opacity-60]="!t.active">
            <span class="grid size-9 place-items-center rounded-full bg-sunken text-ink-soft"><app-icon name="HardHat" [size]="16" /></span>
            <span class="min-w-0 flex-1"><span class="block font-semibold text-ink">{{ t.name }}{{ t.company ? ' (' + t.company + ')' : '' }}</span>
              <span class="block text-xs text-muted">{{ cat[t.trade] }}@if (t.phone) { · <span dir="ltr">{{ t.phone }}</span> }</span></span>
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
  protected readonly list = new Loader(() => this.api.technicians(true));
  protected readonly busy = signal(false);
  name = ''; trade: ReportCategory = 'PLUMBING'; phone = ''; company = '';
  ngOnInit() { void this.list.load(); }

  async add() {
    this.busy.set(true);
    try {
      await this.api.addTechnician({ name: this.name.trim(), trade: this.trade, phone: this.phone.trim() || undefined, company: this.company.trim() || undefined });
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
