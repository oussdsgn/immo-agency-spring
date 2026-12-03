import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { problem } from '../core/http';
import { Loader } from '../core/load';
import { AgencyDto, AgencyRequest } from '../core/models';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { Toasts } from '../shared/toast';
import { PageHeader } from '../agency/ui';

const EMPTY = (): AgencyRequest => ({ name: '', city: '', phone: '', email: '' });

/**
 * Agences partenaires : chacune gère ses propres résidences, techniciens, biens et agents.
 * Les résidents sont rattachés à l’agence de la résidence où ils ont un logement.
 */
@Component({
  selector: 'app-agencies',
  imports: [FormsModule, Icon, Loading, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Agences" subtitle="Chaque agence gère ses propres immeubles, résidents, techniciens et agents">
      <button type="button" class="btn-primary" (click)="startCreate()"><app-icon name="Plus" [size]="16" />Nouvelle agence</button>
    </app-page-header>

    @if (editing(); as e) {
      <form class="card mb-6 grid gap-4 p-4 sm:grid-cols-2" (ngSubmit)="save()" aria-label="Agence">
        <h2 class="section-title sm:col-span-2">{{ e.id ? 'Modifier l’agence' : 'Nouvelle agence' }}</h2>
        <label><span class="label">Nom</span><input class="input" name="name" required minlength="2" maxlength="120" [(ngModel)]="form.name" /></label>
        <label><span class="label">Ville</span><input class="input" name="city" maxlength="80" [(ngModel)]="form.city" /></label>
        <label><span class="label">Téléphone</span><input class="input" name="phone" type="tel" maxlength="30" [(ngModel)]="form.phone" /></label>
        <label><span class="label">E-mail</span><input class="input" name="email" type="email" maxlength="254" [(ngModel)]="form.email" /></label>
        @if (error()) { <p class="field-error sm:col-span-2" role="alert">{{ error() }}</p> }
        <div class="flex gap-2 sm:col-span-2">
          <button type="submit" class="btn-primary" [disabled]="busy()">Enregistrer</button>
          <button type="button" class="btn-ghost" (click)="editing.set(null)">Annuler</button>
        </div>
      </form>
    }

    @if (!list.data()) { <app-loading /> } @else {
      <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        @for (a of list.data(); track a.id) {
          <article class="card flex flex-col p-4" [attr.aria-label]="a.name">
            <div class="flex items-start gap-3">
              <span class="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink"><app-icon name="Landmark" /></span>
              <div class="min-w-0 flex-1">
                <h2 class="font-bold text-ink">{{ a.name }}</h2>
                <p class="text-xs text-muted">{{ a.city || '—' }}{{ a.phone ? ' · ' + a.phone : '' }}{{ a.email ? ' · ' + a.email : '' }}</p>
              </div>
            </div>
            <dl class="mt-4 grid grid-cols-5 gap-1 text-center">
              @for (k of kpis; track k.key) {
                <div class="rounded-control bg-sunken px-1 py-2">
                  <dt class="text-[10px] font-semibold tracking-wide text-muted uppercase">{{ k.label }}</dt>
                  <dd class="text-lg font-bold text-ink">{{ a[k.key] }}</dd>
                </div>
              }
            </dl>
            <div class="mt-4 flex gap-2">
              <button type="button" class="btn-ghost min-h-9 py-1.5 text-sm" (click)="startEdit(a)"><app-icon name="Pencil" [size]="14" />Modifier</button>
              <button type="button" class="btn-ghost min-h-9 py-1.5 text-sm text-danger-ink" (click)="remove(a)"
                [attr.aria-label]="'Supprimer ' + a.name"><app-icon name="Trash2" [size]="14" />Supprimer</button>
            </div>
          </article>
        } @empty { <p class="card p-6 text-center text-sm text-muted">Aucune agence. Créez la première pour lui confier des immeubles.</p> }
      </div>
    }`,
})
export class Agencies implements OnInit {
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  protected readonly list = new Loader(() => this.api.agencies());
  protected readonly editing = signal<{ id: string | null } | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected form: AgencyRequest = EMPTY();
  protected readonly kpis: { key: 'residences' | 'units' | 'residents' | 'agents' | 'openReports'; label: string }[] = [
    { key: 'residences', label: 'Résid.' }, { key: 'units', label: 'Logts' }, { key: 'residents', label: 'Résidents' },
    { key: 'agents', label: 'Agents' }, { key: 'openReports', label: 'Signal.' },
  ];

  ngOnInit() { void this.list.load(); }

  startCreate() { this.form = EMPTY(); this.error.set(''); this.editing.set({ id: null }); }
  startEdit(a: AgencyDto) {
    this.form = { name: a.name, city: a.city, phone: a.phone ?? '', email: a.email ?? '' };
    this.error.set('');
    this.editing.set({ id: a.id });
  }

  async save() {
    const id = this.editing()?.id;
    const body: AgencyRequest = {
      name: this.form.name.trim(), city: this.form.city?.trim() ?? '', phone: this.form.phone?.trim() || null, email: this.form.email?.trim() || null,
    };
    this.busy.set(true);
    try {
      if (id) await this.api.updateAgency(id, body); else await this.api.createAgency(body);
      this.toasts.show(id ? 'Agence modifiée' : 'Agence créée');
      this.editing.set(null);
      await this.list.load(true);
    } catch (e) {
      const p = problem(e);
      this.error.set(p.code === 'duplicate' ? 'Une agence porte déjà ce nom.' : p.detail ?? 'Enregistrement impossible.');
    } finally {
      this.busy.set(false);
    }
  }

  async remove(a: AgencyDto) {
    if (!confirm(`Supprimer l’agence ${a.name} ? Ses techniciens et biens publiés seront supprimés, ses agents perdront l’accès.`)) return;
    try {
      await this.api.deleteAgency(a.id);
      this.toasts.show('Agence supprimée');
    } catch (e) {
      const p = problem(e);
      this.toasts.error(p.code === 'in_use' ? 'Cette agence gère encore des immeubles : confiez-les d’abord à une autre agence.' : p.detail ?? 'Suppression impossible.');
    }
    await this.list.load(true);
  }
}
