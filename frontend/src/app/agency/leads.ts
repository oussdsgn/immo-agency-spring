import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Api } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Loader } from '../core/load';
import { LeadDto } from '../core/models';
import { downloadCsv } from '../core/photos';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { PageHeader, fr } from './ui';

@Component({
  selector: 'app-leads',
  imports: [Icon, Loading, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Demandes d’achat / location" subtitle="Personnes intéressées par vos biens">
      <button type="button" class="btn-secondary" [disabled]="!shown().length" (click)="exportCsv()"><app-icon name="Download" [size]="16" />Exporter (CSV)</button>
    </app-page-header>
    <div class="mb-4 flex gap-2">
      <button type="button" class="chip" [attr.aria-pressed]="!showHandled()" (click)="showHandled.set(false)">À traiter</button>
      <button type="button" class="chip" [attr.aria-pressed]="showHandled()" (click)="showHandled.set(true)">Toutes</button>
    </div>
    @if (!list.data()) { <app-loading /> } @else {
      <div class="grid gap-3 lg:grid-cols-2">
        @for (l of shown(); track l.id) {
          <article class="card p-4" [class.opacity-70]="l.handled">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0"><p class="font-bold text-ink">{{ l.name }}</p><p class="text-xs text-muted">{{ l.listingTitle }} · {{ l.listingCity }}{{ admin && l.agencyName ? ' · ' + l.agencyName : '' }} · {{ rel(l.at) }}</p></div>
              <span class="shrink-0 rounded-full bg-sunken px-2.5 py-0.5 text-xs font-semibold text-ink-soft">{{ l.preferredContact === 'PHONE' ? 'Par téléphone' : 'Par e-mail' }}</span>
            </div>
            @if (l.message) { <p class="mt-2 text-sm whitespace-pre-line text-ink-soft">{{ l.message }}</p> }
            <div class="mt-3 flex flex-wrap items-center gap-3 text-sm">
              <a [href]="'tel:' + l.phone" class="inline-flex items-center gap-1.5 font-semibold text-brand-ink" dir="ltr"><app-icon name="Phone" [size]="14" />{{ l.phone }}</a>
              @if (l.email) { <a [href]="'mailto:' + l.email" class="inline-flex items-center gap-1.5 font-semibold text-brand-ink"><app-icon name="Mail" [size]="14" />{{ l.email }}</a> }
              <button type="button" class="btn-ghost ms-auto" (click)="toggle(l)">{{ l.handled ? 'Rouvrir' : 'Marquer comme traitée' }}</button>
            </div>
          </article>
        } @empty { <p class="card p-6 text-center text-sm text-muted lg:col-span-2">Aucune demande.</p> }
      </div>
    }`,
})
export class Leads implements OnInit {
  private readonly api = inject(Api);
  protected readonly admin = inject(AuthService).isAdmin();
  protected readonly list = new Loader(() => this.api.leads());
  protected readonly showHandled = signal(false);
  protected readonly shown = computed(() => (this.list.data() ?? []).filter((l) => this.showHandled() || !l.handled));
  protected readonly rel = fr.relative;
  ngOnInit() { void this.list.load(); }
  async toggle(l: LeadDto) { await this.api.setLeadHandled(l.id, !l.handled); await this.list.load(true); }
  exportCsv() {
    downloadCsv(`demandes-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Date', 'Bien', 'Ville', 'Nom', 'Téléphone', 'E-mail', 'Contact préféré', 'Message', 'Traitée'],
      this.shown().map((l) => [l.at.slice(0, 16).replace('T', ' '), l.listingTitle, l.listingCity, l.name, l.phone, l.email,
        l.preferredContact === 'PHONE' ? 'Téléphone' : 'E-mail', l.message, l.handled ? 'Oui' : 'Non']));
  }
}
