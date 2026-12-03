import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { problem } from '../core/http';
import { Loader } from '../core/load';
import { AgencyDto, ResidenceRequest } from '../core/models';
import { AuthService } from '../core/auth.service';
import { Building } from '../shared/building';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { ResidenceForm, cleanResidence, validationMessage } from './residence-form';
import { PageHeader } from './ui';

@Component({
  selector: 'app-residences',
  imports: [RouterLink, Building, Icon, Loading, PageHeader, ResidenceForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Immeubles" [subtitle]="manage ? 'Créez et modifiez les résidences, bâtiments, logements et codes d’accès' : 'Résidences, logements et codes d’accès à remettre aux résidents'">
      @if (manage && !creating()) { <button type="button" class="btn-primary" (click)="startCreate()"><app-icon name="Plus" [size]="16" />Nouvelle résidence</button> }
    </app-page-header>
    @if (creating()) {
      <section class="card mb-6 p-5">
        <h2 class="section-title mb-4">Nouvelle résidence</h2>
        <app-residence-form [value]="draft" [agencies]="agencies.data() ?? []" [busy]="busy()" [error]="error()" submitLabel="Créer" (saved)="create($event)" (cancelled)="creating.set(false)" />
      </section>
    }
    @if (!list.data()) { <app-loading /> } @else {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        @for (r of list.data(); track r.id) {
          <a [routerLink]="[base, r.id]" class="card overflow-hidden transition-shadow hover:shadow-raised">
            <app-building class="h-32" [palette]="r.palette" [styleName]="r.style" [floors]="r.floors" [photo]="r.photo" [seed]="r.id" />
            <div class="p-4">
              <p class="font-bold text-ink">{{ r.name }}</p>
              <p class="text-sm text-muted">{{ r.address }}{{ r.address && r.city ? ', ' : '' }}{{ r.city }}</p>
              @if (auth.isAdmin()) {
                <p class="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand-ink"><app-icon name="Landmark" [size]="12" />{{ r.agencyName }}</p>
              }
              <p class="mt-2 flex flex-wrap gap-x-3 text-xs font-semibold text-ink-soft">
                <span>{{ r.buildingCount }} bâtiment(s)</span><span>{{ r.unitCount }} logement(s)</span>
                <span [class.text-brand-ink]="r.openReports">{{ r.openReports }} signalement(s) ouvert(s)</span></p>
            </div>
          </a>
        } @empty { <p class="card p-6 text-center text-sm text-muted sm:col-span-2 xl:col-span-3">Aucune résidence.{{ manage ? ' Créez la première.' : ' L’administrateur les crée dans l’espace administration.' }}</p> }
      </div>
    }`,
})
export class Residences implements OnInit {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  /** true dans l’espace administration (création et modification) ; lecture seule dans l’espace agence. */
  protected readonly manage = inject(ActivatedRoute).snapshot.data['manage'] === true;
  protected readonly base = this.manage ? '/admin/immeubles' : '/agence/immeubles';
  protected readonly auth = inject(AuthService);
  protected readonly list = new Loader(() => this.api.residences());
  protected readonly agencies = new Loader<AgencyDto[]>(() => this.api.agencies());
  protected readonly creating = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected draft: ResidenceRequest = { name: '' };
  ngOnInit() { void this.list.load(); if (this.manage) void this.agencies.load(); }
  startCreate() {
    this.draft = { name: '', address: '', city: 'Alger', amenities: [], palette: 'sand', style: 'block', photo: 'block-1', floors: 5,
      agencyId: this.agencies.data()?.length === 1 ? this.agencies.data()![0].id : null };
    this.error.set('');
    this.creating.set(true);
  }
  async create(v: ResidenceRequest) {
    this.busy.set(true);
    this.error.set('');
    try {
      const r = await this.api.createResidence(cleanResidence(v));
      void this.router.navigate([this.base, r.id]);
    } catch (e) {
      const p = problem(e);
      this.error.set(p.code === 'agency_required' ? 'Choisissez l’agence qui gère cette résidence.' : p.code === 'invalid_photo' ? p.detail ?? 'Photo refusée.' : validationMessage(p.fields));
    } finally {
      this.busy.set(false);
    }
  }
}
