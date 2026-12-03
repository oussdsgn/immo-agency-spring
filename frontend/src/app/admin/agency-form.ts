import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { problem } from '../core/http';
import { AgencyDto, AgencyRequest } from '../core/models';
import { prepareLogo, preparePhoto } from '../core/photos';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { Toasts } from '../shared/toast';
import { PageHeader } from '../agency/ui';
import { LEGAL_FORMS, PLANS, agencyImage, initials } from './agency-ui';

type Form = Required<Omit<AgencyRequest, 'logoData' | 'coverData' | 'removeLogo' | 'removeCover' | 'monthlyFee'>> & { monthlyFee: number | null };

const EMPTY = (): Form => ({
  name: '', city: '', phone: '', email: '', address: '', website: '', legalName: '', legalForm: '', rcNumber: '', nif: '', nis: '', taxArticle: '',
  legalRepName: '', legalRepTitle: '', contactName: '', contactPhone: '', contactEmail: '', contractNumber: '', contractPlan: '',
  contractStart: '', contractEnd: '', contractAutoRenew: false, monthlyFee: null, billingEmail: '', notes: '',
});

/** Création ou modification de la fiche client d’une agence. */
@Component({
  selector: 'app-agency-form',
  imports: [FormsModule, RouterLink, Icon, Loading, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a [routerLink]="id() ? ['/admin/agences', id()] : '/admin/agences'" class="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
      <app-icon name="ArrowLeft" [size]="16" />{{ id() ? 'Retour à la fiche' : 'Toutes les agences' }}</a>
    <app-page-header [title]="id() ? 'Modifier la fiche' : 'Nouvelle agence'" subtitle="Identité, informations légales, interlocuteurs et contrat de l’agence cliente" />

    @if (id() && !loaded()) { <app-loading /> } @else {
      <form class="space-y-4" (ngSubmit)="save()" aria-label="Fiche agence">
        <fieldset class="card p-5">
          <legend class="section-title float-left mb-4 flex w-full items-center gap-2"><app-icon name="ImagePlus" [size]="18" />Identité visuelle</legend>
          <div class="clear-both grid gap-4 sm:grid-cols-[auto_1fr]">
            <div>
              <span class="label">Logo</span>
              <div class="flex items-center gap-3">
                <span class="grid size-24 place-items-center overflow-hidden rounded-2xl border border-line bg-sunken">
                  @if (logo(); as l) { <img [src]="l" alt="Logo" class="size-full object-contain p-1" /> }
                  @else { <span class="text-2xl font-extrabold text-muted">{{ letters() }}</span> }
                </span>
                <div class="flex flex-col gap-1">
                  <label class="btn-secondary min-h-9 cursor-pointer py-1.5 text-sm"><app-icon name="Upload" [size]="14" />Choisir
                    <input type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" aria-label="Importer le logo" (change)="pick('logo', $event)" /></label>
                  @if (logo()) { <button type="button" class="btn-ghost min-h-9 py-1.5 text-sm text-danger-ink" (click)="clear('logo')">Retirer</button> }
                </div>
              </div>
              <p class="hint mt-1">PNG transparent conseillé.</p>
            </div>
            <div>
              <span class="label">Photo de couverture <span class="font-normal text-muted">(façade, bureaux, équipe…)</span></span>
              <div class="relative aspect-[4/1] min-h-24 overflow-hidden rounded-control border border-line bg-sunken">
                @if (cover(); as c) { <img [src]="c" alt="Couverture" class="size-full object-cover" /> }
                @else { <span class="grid size-full place-items-center text-sm text-muted">Aucune photo</span> }
                <div class="absolute end-2 bottom-2 flex gap-1">
                  <label class="btn-secondary min-h-9 cursor-pointer py-1.5 text-sm"><app-icon name="Camera" [size]="14" />Choisir
                    <input type="file" class="sr-only" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" aria-label="Importer la photo de couverture" (change)="pick('cover', $event)" /></label>
                  @if (cover()) { <button type="button" class="btn-secondary min-h-9 py-1.5 text-sm text-danger-ink" (click)="clear('cover')">Retirer</button> }
                </div>
              </div>
            </div>
          </div>
          @if (imageError()) { <p class="field-error mt-2" role="alert">{{ imageError() }}</p> }
        </fieldset>

        <fieldset class="card grid gap-4 p-5 sm:grid-cols-2">
          <legend class="section-title float-left mb-0 flex w-full items-center gap-2 sm:col-span-2"><app-icon name="Landmark" [size]="18" />Coordonnées</legend>
          <label class="sm:col-span-2"><span class="label">Nom commercial *</span><input class="input" name="name" required minlength="2" maxlength="120" [(ngModel)]="f.name" /></label>
          <label class="sm:col-span-2"><span class="label">Adresse</span><input class="input" name="address" maxlength="300" [(ngModel)]="f.address" /></label>
          <label><span class="label">Ville</span><input class="input" name="city" maxlength="80" [(ngModel)]="f.city" /></label>
          <label><span class="label">Site web</span><input class="input" name="website" maxlength="200" placeholder="www.exemple.dz" [(ngModel)]="f.website" /></label>
          <label><span class="label">Téléphone</span><input class="input" name="phone" type="tel" maxlength="30" [(ngModel)]="f.phone" /></label>
          <label><span class="label">E-mail</span><input class="input" name="email" type="email" maxlength="254" [(ngModel)]="f.email" /></label>
        </fieldset>

        <fieldset class="card grid gap-4 p-5 sm:grid-cols-2">
          <legend class="section-title float-left mb-0 flex w-full items-center gap-2 sm:col-span-2"><app-icon name="Scale" [size]="18" />Informations légales</legend>
          <label><span class="label">Raison sociale</span><input class="input" name="legalName" maxlength="200" [(ngModel)]="f.legalName" /></label>
          <label><span class="label">Forme juridique</span>
            <select class="input" name="legalForm" [(ngModel)]="f.legalForm">
              <option value="">—</option>
              @for (l of legalForms; track l) { <option [value]="l">{{ l }}</option> }
            </select></label>
          <label><span class="label">Registre de commerce (RC)</span><input class="input tabular-nums" name="rcNumber" maxlength="40" placeholder="16/00-0123456B21" [(ngModel)]="f.rcNumber" /></label>
          <label><span class="label">NIF</span><input class="input tabular-nums" name="nif" maxlength="40" inputmode="numeric" [(ngModel)]="f.nif" /></label>
          <label><span class="label">NIS</span><input class="input tabular-nums" name="nis" maxlength="40" inputmode="numeric" [(ngModel)]="f.nis" /></label>
          <label><span class="label">Article d’imposition</span><input class="input tabular-nums" name="taxArticle" maxlength="40" [(ngModel)]="f.taxArticle" /></label>
          <label><span class="label">Représentant légal</span><input class="input" name="legalRepName" maxlength="120" [(ngModel)]="f.legalRepName" /></label>
          <label><span class="label">Qualité</span><input class="input" name="legalRepTitle" maxlength="80" placeholder="Gérant, Directeur général…" [(ngModel)]="f.legalRepTitle" /></label>
        </fieldset>

        <fieldset class="card grid gap-4 p-5 sm:grid-cols-3">
          <legend class="section-title float-left mb-0 flex w-full items-center gap-2 sm:col-span-3"><app-icon name="UserRound" [size]="18" />Interlocuteur au quotidien</legend>
          <label><span class="label">Nom</span><input class="input" name="contactName" maxlength="120" [(ngModel)]="f.contactName" /></label>
          <label><span class="label">Téléphone</span><input class="input" name="contactPhone" type="tel" maxlength="30" [(ngModel)]="f.contactPhone" /></label>
          <label><span class="label">E-mail</span><input class="input" name="contactEmail" type="email" maxlength="254" [(ngModel)]="f.contactEmail" /></label>
        </fieldset>

        <fieldset class="card grid gap-4 p-5 sm:grid-cols-2">
          <legend class="section-title float-left mb-0 flex w-full items-center gap-2 sm:col-span-2"><app-icon name="Handshake" [size]="18" />Contrat</legend>
          <label><span class="label">N° de contrat</span><input class="input" name="contractNumber" maxlength="60" [(ngModel)]="f.contractNumber" /></label>
          <label><span class="label">Formule</span>
            <input class="input" name="contractPlan" maxlength="60" list="plans" [(ngModel)]="f.contractPlan" />
            <datalist id="plans">@for (p of plans; track p) { <option [value]="p"></option> }</datalist></label>
          <label><span class="label">Début du contrat</span><input class="input" name="contractStart" type="date" [(ngModel)]="f.contractStart" /></label>
          <label><span class="label">Fin du contrat</span><input class="input" name="contractEnd" type="date" [min]="f.contractStart" [(ngModel)]="f.contractEnd" /></label>
          <label><span class="label">Mensualité (DA)</span><input class="input" name="monthlyFee" type="number" min="0" step="0.01" [(ngModel)]="f.monthlyFee" /></label>
          <label><span class="label">E-mail de facturation</span><input class="input" name="billingEmail" type="email" maxlength="254" [(ngModel)]="f.billingEmail" /></label>
          <label class="flex items-center gap-2 sm:col-span-2"><input type="checkbox" class="size-4 accent-brand" name="contractAutoRenew" [(ngModel)]="f.contractAutoRenew" />
            <span class="text-sm font-semibold text-ink">Reconduction tacite à l’échéance</span></label>
          <label class="sm:col-span-2"><span class="label">Notes internes <span class="font-normal text-muted">(visibles par l’administration seulement)</span></span>
            <textarea class="input" name="notes" rows="3" maxlength="2000" [(ngModel)]="f.notes" placeholder="Conditions particulières, historique, relances…"></textarea></label>
        </fieldset>

        @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
        <div class="flex gap-2">
          <button type="submit" class="btn-primary" [disabled]="busy()"><app-icon name="Save" [size]="16" />{{ busy() ? 'Enregistrement…' : 'Enregistrer' }}</button>
          <a [routerLink]="id() ? ['/admin/agences', id()] : '/admin/agences'" class="btn-ghost">Annuler</a>
        </div>
      </form>
    }`,
})
export class AgencyForm {
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  private readonly router = inject(Router);
  /** Absent : création. */
  readonly id = input<string>();

  protected f: Form = EMPTY();
  protected readonly loaded = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly imageError = signal('');
  protected readonly logo = signal<string | null>(null);
  protected readonly cover = signal<string | null>(null);
  protected readonly letters = signal('');
  protected readonly legalForms = LEGAL_FORMS;
  protected readonly plans = PLANS;
  private pending: { logo?: string; cover?: string } = {};
  private removed = { logo: false, cover: false };

  constructor() {
    effect(() => {
      const id = this.id();
      if (id) void this.load(id);
    });
  }

  private async load(id: string) {
    try {
      const a = await this.api.agency(id);
      const f = EMPTY();
      for (const k of Object.keys(f) as (keyof Form)[]) {
        const v = a[k as keyof AgencyDto];
        (f as Record<string, unknown>)[k] = v ?? (k === 'monthlyFee' ? null : k === 'contractAutoRenew' ? false : '');
      }
      this.f = f;
      this.logo.set(agencyImage(a, 'logo'));
      this.cover.set(agencyImage(a, 'cover'));
      this.letters.set(initials(a.name));
      this.loaded.set(true);
    } catch {
      this.toasts.error('Agence introuvable.');
      void this.router.navigateByUrl('/admin/agences');
    }
  }

  async pick(kind: 'logo' | 'cover', ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.imageError.set('');
    try {
      const data = kind === 'logo' ? await prepareLogo(file) : (await preparePhoto(file)).dataUrl;
      this.pending[kind] = data;
      this.removed[kind] = false;
      (kind === 'logo' ? this.logo : this.cover).set(data);
    } catch (err) {
      this.imageError.set((err as Error).message === 'photoTooLarge' ? 'Image trop lourde (15 Mo maximum).' : 'Format non reconnu : choisissez une image JPEG, PNG ou WebP.');
    }
  }

  clear(kind: 'logo' | 'cover') {
    delete this.pending[kind];
    this.removed[kind] = true;
    (kind === 'logo' ? this.logo : this.cover).set(null);
  }

  async save() {
    const t = (s: string | null) => (s ?? '').trim() || null;
    const f = this.f;
    if (f.contractStart && f.contractEnd && f.contractEnd < f.contractStart) {
      this.error.set('La fin du contrat précède son début.');
      return;
    }
    const body: AgencyRequest = {
      name: f.name.trim(), city: f.city?.trim() ?? '', phone: t(f.phone), email: t(f.email), address: t(f.address), website: t(f.website),
      legalName: t(f.legalName), legalForm: t(f.legalForm), rcNumber: t(f.rcNumber), nif: t(f.nif), nis: t(f.nis), taxArticle: t(f.taxArticle),
      legalRepName: t(f.legalRepName), legalRepTitle: t(f.legalRepTitle), contactName: t(f.contactName), contactPhone: t(f.contactPhone),
      contactEmail: t(f.contactEmail), contractNumber: t(f.contractNumber), contractPlan: t(f.contractPlan), contractStart: t(f.contractStart),
      contractEnd: t(f.contractEnd), contractAutoRenew: f.contractAutoRenew, monthlyFee: f.monthlyFee === null || (f.monthlyFee as unknown) === '' ? null : Number(f.monthlyFee),
      billingEmail: t(f.billingEmail), notes: t(f.notes),
      logoData: this.pending.logo ?? null, coverData: this.pending.cover ?? null, removeLogo: this.removed.logo, removeCover: this.removed.cover,
    };
    this.busy.set(true);
    this.error.set('');
    try {
      const id = this.id();
      const saved = id ? await this.api.updateAgency(id, body) : await this.api.createAgency(body);
      this.toasts.show(id ? 'Fiche enregistrée' : 'Agence créée');
      void this.router.navigate(['/admin/agences', saved.id]);
    } catch (e) {
      const p = problem(e);
      this.error.set(p.code === 'duplicate' ? 'Une agence porte déjà ce nom.'
        : p.code === 'invalid_photo' ? 'Image refusée : JPEG, PNG ou WebP de 2 Mo maximum.'
        : p.fields ? 'Vérifiez les champs : ' + Object.entries(p.fields).map(([k, v]) => `${LABELS[k] ?? k} (${v})`).join(', ')
        : p.detail ?? 'Enregistrement impossible.');
    } finally {
      this.busy.set(false);
    }
  }
}

const LABELS: Record<string, string> = {
  name: 'nom', phone: 'téléphone', email: 'e-mail', website: 'site web', rcNumber: 'RC', nif: 'NIF', nis: 'NIS', taxArticle: 'article d’imposition',
  contactPhone: 'téléphone de l’interlocuteur', contactEmail: 'e-mail de l’interlocuteur', billingEmail: 'e-mail de facturation', monthlyFee: 'mensualité',
};
