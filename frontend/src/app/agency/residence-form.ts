import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';
import { preparePhoto } from '../core/photos';
import { Icon } from '../shared/icon';
import { FormsModule } from '@angular/forms';
import { AgencyOptionDto, ResidenceRequest } from '../core/models';
import { Building, PHOTOS } from '../shared/building';

export const AMENITIES: Record<string, string> = {
  elevator: 'Ascenseur', parking: 'Parking', concierge: 'Gardiennage', garden: 'Jardin', pool: 'Piscine', security: 'Sécurité 24h/24',
};
const STYLES: Record<string, string> = { block: 'Immeuble', tower: 'Tour', terrace: 'En terrasses', villa: 'Villa' };

/** Formulaire de création / modification d’une résidence. */
@Component({
  selector: 'app-residence-form',
  imports: [FormsModule, Building, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let v = value();
    <form class="grid gap-4 sm:grid-cols-2" (ngSubmit)="saved.emit(v)">
      @if (agencies().length) {
        <label class="sm:col-span-2"><span class="label">Agence gestionnaire</span>
          <select class="input" name="agency" required [(ngModel)]="v.agencyId">
            <option [ngValue]="null" disabled>Choisir l’agence qui gère cette résidence…</option>
            @for (a of agencies(); track a.id) { <option [ngValue]="a.id">{{ a.name }}{{ a.city ? ' — ' + a.city : '' }}</option> }
          </select></label>
      }
      <label class="sm:col-span-2"><span class="label">Nom</span><input class="input" name="name" minlength="2" maxlength="120" required [(ngModel)]="v.name" /></label>
      <label><span class="label">Adresse</span><input class="input" name="address" maxlength="200" [(ngModel)]="v.address" /></label>
      <label><span class="label">Ville</span><input class="input" name="city" maxlength="80" [(ngModel)]="v.city" /></label>
      <label><span class="label">Gestionnaire</span><input class="input" name="manager" maxlength="120" [(ngModel)]="v.managerName" /></label>
      <label><span class="label">E-mail</span><input class="input" name="email" type="email" maxlength="254" [(ngModel)]="v.email" /></label>
      <label><span class="label">Téléphone (bureau)</span><input class="input" name="phone" type="tel" maxlength="30" [(ngModel)]="v.phone" /></label>
      <label><span class="label">Astreinte</span><input class="input" name="em" type="tel" maxlength="30" [(ngModel)]="v.emergencyPhone" /></label>
      <label><span class="label">Gardien / sécurité</span><input class="input" name="guard" type="tel" maxlength="30" [(ngModel)]="v.guardPhone" /></label>
      <label><span class="label">Étages</span><input class="input" name="floors" type="number" min="1" max="60" [(ngModel)]="v.floors" /></label>
      <fieldset class="sm:col-span-2"><legend class="label">Équipements</legend>
        <div class="flex flex-wrap gap-2">
          @for (a of amenityKeys; track a) {
            <button type="button" class="chip" [attr.aria-pressed]="v.amenities?.includes(a)" (click)="toggleAmenity(a)">{{ amenities[a] }}</button>
          }
        </div></fieldset>
      <fieldset class="sm:col-span-2"><legend class="label">Photo de la résidence</legend>
        <div class="flex flex-wrap gap-2">
          @for (s of styleKeys; track s) { <button type="button" class="chip" [attr.aria-pressed]="v.style === s" (click)="v.style = s; choosePreset(photos[s][0])">{{ styles[s] }}</button> }
        </div>
        <div class="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          <label class="grid aspect-[8/5] cursor-pointer place-items-center rounded-control border-2 border-dashed border-line-strong p-2 text-center text-xs font-semibold text-ink-soft hover:bg-sunken focus-within:ring-2 focus-within:ring-brand/40">
            <span class="flex flex-col items-center gap-1"><app-icon name="Camera" [size]="18" />{{ uploading() ? 'Préparation…' : 'Importer une photo' }}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" class="sr-only" aria-label="Importer une photo de la résidence" (change)="pick($event)" />
          </label>
          @if (upload(); as u) {
            <button type="button" class="aspect-[8/5] overflow-hidden rounded-control border-2 border-brand ring-2 ring-brand/30" aria-pressed="true" aria-label="Photo importée (à enregistrer)">
              <app-building class="size-full" [preview]="u" /></button>
          } @else if (v.photo?.startsWith('custom-')) {
            <button type="button" class="aspect-[8/5] overflow-hidden rounded-control border-2 border-brand ring-2 ring-brand/30" aria-pressed="true" aria-label="Photo importée">
              <app-building class="size-full" [photo]="v.photo" [seed]="residenceId()" /></button>
          }
          @for (p of photos[v.style ?? 'block']; track p) {
            <button type="button" class="aspect-[8/5] overflow-hidden rounded-control border-2" [class]="!upload() && v.photo === p ? 'border-brand ring-2 ring-brand/30' : 'border-line'"
              [attr.aria-pressed]="!upload() && v.photo === p" [attr.aria-label]="'Photo ' + p" (click)="choosePreset(p)">
              <app-building class="size-full" [styleName]="v.style ?? 'block'" [photo]="p" /></button>
          }
        </div>
        <p class="hint mt-2">Photo ou rendu 3D du projet : JPEG, PNG ou WebP, réduit automatiquement avant l’envoi.</p>
        @if (uploadError()) { <p class="field-error mt-1" role="alert">{{ uploadError() }}</p> }
      </fieldset>
      @if (error()) { <p class="field-error sm:col-span-2" role="alert">{{ error() }}</p> }
      <div class="flex gap-2 sm:col-span-2">
        <button type="submit" class="btn-primary" [disabled]="busy()">{{ submitLabel() }}</button>
        <button type="button" class="btn-ghost" (click)="cancelled.emit()">Annuler</button>
      </div>
    </form>`,
})
export class ResidenceForm {
  readonly value = input.required<ResidenceRequest>();
  /** Agences proposées (administration) ; vide : pas de choix d’agence. */
  readonly agencies = input<AgencyOptionDto[]>([]);
  /** Id de la résidence modifiée (affichage de sa photo importée). */
  readonly residenceId = input('');
  readonly busy = input(false);
  readonly error = input('');
  readonly submitLabel = input('Enregistrer');
  readonly saved = output<ResidenceRequest>();
  readonly cancelled = output();
  protected readonly amenities = AMENITIES;
  protected readonly amenityKeys = Object.keys(AMENITIES);
  protected readonly styles = STYLES;
  protected readonly styleKeys = Object.keys(STYLES);
  protected readonly photos = PHOTOS;
  /** Aperçu de la photo importée, envoyée avec le formulaire (photoData). */
  protected readonly upload = signal<string | null>(null);
  protected readonly uploading = signal(false);
  protected readonly uploadError = signal('');

  constructor() {
    // Nouveau formulaire : pas de photo importée en attente.
    effect(() => { this.upload.set(this.value().photoData ?? null); this.uploadError.set(''); });
  }

  choosePreset(p: string) {
    const v = this.value();
    v.photo = p;
    v.photoData = null;
    this.upload.set(null);
  }

  async pick(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.uploading.set(true);
    this.uploadError.set('');
    try {
      const { dataUrl } = await preparePhoto(file);
      this.value().photoData = dataUrl;
      this.upload.set(dataUrl);
    } catch (err) {
      this.uploadError.set((err as Error).message === 'photoTooLarge' ? 'Photo trop lourde (15 Mo maximum).' : 'Format non reconnu : choisissez une photo JPEG, PNG ou WebP.');
    } finally {
      this.uploading.set(false);
    }
  }

  toggleAmenity(a: string) {
    const v = this.value();
    v.amenities = v.amenities?.includes(a) ? v.amenities.filter((x) => x !== a) : [...(v.amenities ?? []), a];
  }
}

/** Champs vides retirés : l’API ne reçoit que ce qui a été saisi. */
export function cleanResidence(v: ResidenceRequest): ResidenceRequest {
  const out: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(v)) out[k] = typeof val === 'string' ? val.trim() || null : val;
  return out as unknown as ResidenceRequest;
}

export const validationMessage = (fields: Record<string, string> | undefined) =>
  fields && Object.keys(fields).length
    ? 'Champs invalides : ' + Object.keys(fields).map((f) => ({ name: 'nom', email: 'e-mail', phone: 'téléphone', emergencyPhone: 'astreinte', guardPhone: 'gardien', floors: 'étages' } as Record<string, string>)[f] ?? f).join(', ')
    : 'Enregistrement impossible.';
