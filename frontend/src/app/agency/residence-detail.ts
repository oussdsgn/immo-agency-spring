import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { problem } from '../core/http';
import { Loader } from '../core/load';
import { AgencyDto, BuildingDto, MemberDto, ResidenceDetailDto, ResidenceRequest, UnitDto } from '../core/models';
import { downloadCsv, preparePhoto } from '../core/photos';
import { Building } from '../shared/building';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { Confirm } from '../shared/confirm';
import { Toasts } from '../shared/toast';
import { AMENITIES, ResidenceForm, cleanResidence, validationMessage } from './residence-form';

interface UnitDraft { number: string; floor: number | null; areaSqm: number | null; rooms: number | null }

@Component({
  selector: 'app-residence-detail',
  imports: [FormsModule, RouterLink, Building, Icon, Loading, ResidenceForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a [routerLink]="base" class="btn-ghost -ms-3 mb-3"><app-icon name="ArrowLeft" />Immeubles</a>
    @if (res.error()) {
      <p class="card p-4 text-sm text-danger-ink" role="alert">Résidence introuvable.</p>
    } @else if (res.data(); as r) {
      @if (editing()) {
        <section class="card p-5">
          <h1 class="section-title mb-4">Modifier « {{ r.name }} »</h1>
          <app-residence-form [value]="draft" [residenceId]="r.id" [agencies]="agencies.data() ?? []" [busy]="busy()" [error]="error()" (saved)="save($event)" (cancelled)="editing.set(false)" />
        </section>
      } @else {
        <div class="card overflow-hidden lg:flex">
          <div class="relative h-40 shrink-0 lg:h-auto lg:w-80">
            <app-building class="size-full" [palette]="r.palette" [styleName]="r.style" [floors]="r.floors" [photo]="r.photo" [seed]="r.id" />
            @if (manage) {
              <label class="absolute end-3 bottom-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-ink/80 px-3 py-1.5 text-xs font-bold text-canvas backdrop-blur hover:bg-ink focus-within:ring-2 focus-within:ring-brand">
                <app-icon name="Camera" [size]="14" />{{ busy() ? 'Envoi…' : 'Changer la photo' }}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" class="sr-only" aria-label="Changer la photo de la résidence"
                  [disabled]="busy()" (change)="changePhoto(r, $event)" />
              </label>
            }
          </div>
          <div class="flex-1 p-5">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div><h1 class="page-title">{{ r.name }}</h1><p class="text-muted">{{ r.address }}{{ r.address && r.city ? ', ' : '' }}{{ r.city }}</p>
                <p class="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-brand-ink"><app-icon name="Landmark" [size]="14" />Gérée par {{ r.agencyName }}</p></div>
              @if (manage) {
                <div class="flex gap-2">
                  <button type="button" class="btn-secondary" (click)="startEdit(r)"><app-icon name="Pencil" [size]="16" />Modifier</button>
                  <button type="button" class="btn-danger" (click)="remove(r)"><app-icon name="Trash2" [size]="16" />Supprimer</button>
                </div>
              } @else if (auth.isAdmin()) {
                <a [routerLink]="['/admin/immeubles', r.id]" class="btn-secondary"><app-icon name="Pencil" [size]="16" />Modifier dans l’administration</a>
              }
            </div>
            <dl class="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              @if (r.managerName) { <div><dt class="text-xs text-muted">Gestionnaire</dt><dd class="font-semibold text-ink">{{ r.managerName }}</dd></div> }
              @if (r.phone) { <div><dt class="text-xs text-muted">Bureau</dt><dd class="font-semibold text-ink" dir="ltr">{{ r.phone }}</dd></div> }
              @if (r.emergencyPhone) { <div><dt class="text-xs text-muted">Astreinte</dt><dd class="font-semibold text-ink" dir="ltr">{{ r.emergencyPhone }}</dd></div> }
              @if (r.guardPhone) { <div><dt class="text-xs text-muted">Gardien</dt><dd class="font-semibold text-ink" dir="ltr">{{ r.guardPhone }}</dd></div> }
              @if (r.email) { <div><dt class="text-xs text-muted">E-mail</dt><dd class="font-semibold text-ink">{{ r.email }}</dd></div> }
            </dl>
            @if (r.amenities.length) {
              <p class="mt-3 flex flex-wrap gap-1.5">@for (a of r.amenities; track a) { <span class="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-semibold text-ink-soft">{{ amenities[a] }}</span> }</p>
            }
          </div>
        </div>
      }

      <div class="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 class="section-title">Bâtiments et logements</h2>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-secondary" (click)="exportCodes(r)"><app-icon name="Download" [size]="16" />Codes d’accès (CSV)</button>
          @if (manage) {
            <form class="flex gap-2" (ngSubmit)="addBuilding(r)">
              <input class="input w-40" name="b" maxlength="60" placeholder="Nom (ex. A)" [(ngModel)]="buildingName" aria-label="Nom du bâtiment" />
              <button type="submit" class="btn-primary" [disabled]="!buildingName.trim() || busy()"><app-icon name="Plus" [size]="16" />Bâtiment</button>
            </form>
          }
        </div>
      </div>
      <p class="mt-1 text-sm text-muted">Remettez à chaque résident le code de son logement : il le saisit à l’inscription ou dans « Mes biens ».</p>

      <div class="mt-4 space-y-5">
        @for (b of r.buildings; track b.id) {
          <section class="card overflow-hidden">
            <div class="flex items-center justify-between gap-3 border-b border-line bg-sunken/50 px-4 py-3">
              <h3 class="font-bold text-ink">Bâtiment {{ b.name }} <span class="font-normal text-muted">· {{ b.units.length }} logement(s)</span></h3>
              @if (manage) { <button type="button" class="btn-ghost-danger" (click)="removeBuilding(b)" [attr.aria-label]="'Supprimer le bâtiment ' + b.name"><app-icon name="Trash2" [size]="16" /></button> }
            </div>
            <div class="overflow-x-auto">
              <table class="w-full min-w-[40rem] text-sm">
                <thead class="text-xs text-muted"><tr class="text-start">
                  <th class="px-4 py-2 text-start font-semibold">Logement</th><th class="px-2 py-2 text-start font-semibold">Étage</th>
                  <th class="px-2 py-2 text-start font-semibold">Surface</th><th class="px-2 py-2 text-start font-semibold">Code d’accès</th>
                  <th class="px-2 py-2 text-start font-semibold">Occupants</th><th></th></tr></thead>
                <tbody class="divide-y divide-line">
                  @for (u of b.units; track u.id) {
                    <tr>
                      <td class="px-4 py-2.5 font-semibold text-ink">{{ u.number }}</td>
                      <td class="px-2">{{ u.floor ?? '—' }}</td>
                      <td class="px-2">{{ u.areaSqm ? u.areaSqm + ' m²' : '—' }}{{ u.rooms ? ' · ' + u.rooms + ' p.' : '' }}</td>
                      <td class="px-2"><span class="inline-flex items-center gap-1">
                        <code class="rounded bg-sunken px-2 py-0.5 font-mono font-bold tracking-wider text-ink">{{ u.accessCode }}</code>
                        <button type="button" class="grid size-8 place-items-center rounded-full text-muted hover:bg-sunken" (click)="copy(u.accessCode)" aria-label="Copier le code"><app-icon name="Copy" [size]="14" /></button>
                        @if (manage) { <button type="button" class="grid size-8 place-items-center rounded-full text-muted hover:bg-sunken" (click)="regenerate(u)" aria-label="Générer un nouveau code"><app-icon name="RefreshCw" [size]="14" /></button> }
                      </span></td>
                      <td class="px-2">
                        @for (m of u.occupants; track m.userId) {
                          <span class="me-1 mb-1 inline-flex items-center gap-1 rounded-full bg-sunken py-0.5 ps-2.5 pe-1 text-xs">
                            {{ m.fullName }} ({{ m.occupancy === 'OWNER' ? 'propriétaire' : 'locataire' }})
                            @if (manage) { <button type="button" class="grid size-5 place-items-center rounded-full hover:bg-line" (click)="removeMember(u, m)" [attr.aria-label]="'Retirer ' + m.fullName"><app-icon name="X" [size]="12" /></button> }
                          </span>
                        } @empty { <span class="text-xs text-muted">Aucun</span> }
                      </td>
                      <td class="px-2 text-end">@if (manage) {<button type="button" class="grid size-8 place-items-center rounded-full text-muted hover:bg-danger-soft hover:text-danger-ink" (click)="removeUnit(u)" [attr.aria-label]="'Supprimer le logement ' + u.number"><app-icon name="Trash2" [size]="14" /></button>}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            @if (manage) {
            <form class="flex flex-wrap items-end gap-2 border-t border-line p-3" (ngSubmit)="addUnit(b)">
              @let d = unitDraft(b.id);
              <label><span class="label text-xs">N°</span><input class="input w-24" name="n" maxlength="20" [(ngModel)]="d.number" /></label>
              <label><span class="label text-xs">Étage</span><input class="input w-20" name="f" type="number" min="-5" max="200" [(ngModel)]="d.floor" /></label>
              <label><span class="label text-xs">m²</span><input class="input w-24" name="a" type="number" min="1" [(ngModel)]="d.areaSqm" /></label>
              <label><span class="label text-xs">Pièces</span><input class="input w-20" name="r" type="number" min="1" max="50" [(ngModel)]="d.rooms" /></label>
              <button type="submit" class="btn-secondary" [disabled]="!d.number.trim() || busy()"><app-icon name="Plus" [size]="16" />Logement</button>
            </form>
            }
          </section>
        } @empty { <p class="card p-6 text-center text-sm text-muted">Aucun bâtiment.{{ manage ? ' Ajoutez-en un pour créer des logements.' : '' }}</p> }
      </div>
    } @else {
      <app-loading [count]="3" />
    }`,
})
export class ResidenceDetail implements OnInit {
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  private readonly confirm = inject(Confirm);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  /** true dans l’espace administration ; lecture seule (codes, occupants, export) dans l’espace agence. */
  protected readonly manage = inject(ActivatedRoute).snapshot.data['manage'] === true;
  protected readonly base = this.manage ? '/admin/immeubles' : '/agence/immeubles';
  readonly id = input.required<string>();
  protected readonly res = new Loader(() => this.api.residence(this.id()));
  protected readonly agencies = new Loader<AgencyDto[]>(() => this.api.agencies());
  protected readonly editing = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly amenities = AMENITIES;
  protected draft: ResidenceRequest = { name: '' };
  protected buildingName = '';
  private readonly drafts = new Map<string, UnitDraft>();

  ngOnInit() { void this.res.load(); if (this.manage) void this.agencies.load(); }

  protected unitDraft(id: string): UnitDraft {
    if (!this.drafts.has(id)) this.drafts.set(id, { number: '', floor: null, areaSqm: null, rooms: null });
    return this.drafts.get(id)!;
  }

  private async act<T>(fn: () => Promise<T>, ok: string): Promise<T | undefined> {
    this.busy.set(true);
    try {
      const out = await fn();
      if (ok) this.toasts.show(ok);
      await this.res.load(true);
      return out;
    } catch (e) {
      const p = problem(e);
      this.toasts.error(p.code === 'in_use' || p.code === 'duplicate' ? p.detail ?? 'Opération impossible.' : p.status === 403 ? 'Réservé aux administrateurs.' : 'L’opération a échoué.');
      return undefined;
    } finally {
      this.busy.set(false);
    }
  }

  private toRequest(r: ResidenceDetailDto): ResidenceRequest {
    return { name: r.name, address: r.address, city: r.city, managerName: r.managerName ?? '', phone: r.phone ?? '', email: r.email ?? '',
      emergencyPhone: r.emergencyPhone ?? '', guardPhone: r.guardPhone ?? '', amenities: [...r.amenities], palette: r.palette, style: r.style, photo: r.photo, floors: r.floors, agencyId: r.agencyId };
  }

  /** Photo ou rendu 3D importé directement depuis la fiche, enregistré aussitôt. */
  async changePhoto(r: ResidenceDetailDto, e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.busy.set(true);
    try {
      const { dataUrl } = await preparePhoto(file);
      this.res.data.set(await this.api.updateResidence(r.id, cleanResidence({ ...this.toRequest(r), photoData: dataUrl })));
      this.toasts.show('Photo mise à jour');
    } catch (err) {
      const msg = (err as Error).message;
      this.toasts.error(msg === 'photoTooLarge' ? 'Photo trop lourde (15 Mo maximum).' : msg === 'photoInvalid' || problem(err).code === 'invalid_photo'
        ? 'Format non reconnu : choisissez une photo JPEG, PNG ou WebP.' : 'Envoi impossible.');
    } finally {
      this.busy.set(false);
    }
  }

  startEdit(r: ResidenceDetailDto) {
    this.draft = this.toRequest(r);
    this.error.set('');
    this.editing.set(true);
  }

  async save(v: ResidenceRequest) {
    this.busy.set(true);
    try {
      this.res.data.set(await this.api.updateResidence(this.id(), cleanResidence(v)));
      this.editing.set(false);
      this.toasts.show('Résidence enregistrée');
    } catch (e) {
      const p = problem(e);
      this.error.set(p.code === 'invalid_photo' ? p.detail ?? 'Photo refusée.' : validationMessage(p.fields));
    } finally {
      this.busy.set(false);
    }
  }

  async remove(r: ResidenceDetailDto) {
    if (!(await this.confirm.ask({ title: `Supprimer « ${r.name} » ?`, message: 'Ses bâtiments, logements et codes d’accès seront définitivement supprimés.', confirmLabel: 'Supprimer la résidence', danger: true }))) return;
    try {
      await this.api.deleteResidence(r.id);
      this.toasts.show('Résidence supprimée');
      void this.router.navigateByUrl(this.base);
    } catch (e) {
      this.toasts.error(problem(e).detail ?? 'Suppression impossible.');
    }
  }

  async addBuilding(r: ResidenceDetailDto) {
    const name = this.buildingName.trim();
    if (await this.act(() => this.api.addBuilding(r.id, name), 'Bâtiment ajouté')) this.buildingName = '';
  }
  async removeBuilding(b: BuildingDto) {
    if (await this.confirm.ask({ title: `Supprimer le bâtiment ${b.name} ?`, message: 'Ses logements seront aussi supprimés.', confirmLabel: 'Supprimer', danger: true })) void this.act(() => this.api.deleteBuilding(b.id), 'Bâtiment supprimé');
  }
  async addUnit(b: BuildingDto) {
    const d = this.unitDraft(b.id);
    const ok = await this.act(() => this.api.addUnit(b.id, { number: d.number.trim(), floor: d.floor ?? null, areaSqm: d.areaSqm || null, rooms: d.rooms || null }), 'Logement ajouté');
    if (ok) this.drafts.delete(b.id);
  }
  async removeUnit(u: UnitDto) {
    if (await this.confirm.ask({ title: `Supprimer le logement ${u.number} ?`, confirmLabel: 'Supprimer', danger: true })) void this.act(() => this.api.deleteUnit(u.id), 'Logement supprimé');
  }
  async regenerate(u: UnitDto) {
    if (await this.confirm.ask({ title: `Nouveau code pour le logement ${u.number} ?`, message: 'L’ancien code ne fonctionnera plus pour les inscriptions.', confirmLabel: 'Générer un nouveau code' })) void this.act(() => this.api.regenerateCode(u.id), 'Nouveau code généré');
  }
  async removeMember(u: UnitDto, m: MemberDto) {
    if (await this.confirm.ask({ title: `Retirer ${m.fullName} du logement ${u.number} ?`, message: 'Il n’aura plus accès à ce logement dans l’application.', confirmLabel: 'Retirer', danger: true })) void this.act(() => this.api.removeMember(u.id, m.userId), 'Occupant retiré');
  }
  async copy(code: string) {
    try { await navigator.clipboard.writeText(code); this.toasts.show('Code copié', 'info'); } catch { /* presse-papiers indisponible */ }
  }
  exportCodes(r: ResidenceDetailDto) {
    downloadCsv(`codes-${r.name.replace(/[^\w-]+/g, '-').toLowerCase()}.csv`, ['Résidence', 'Bâtiment', 'Logement', 'Étage', 'Code d’accès', 'Occupants'],
      r.buildings.flatMap((b) => b.units.map((u) => [r.name, b.name, u.number, u.floor, u.accessCode, u.occupants.map((o) => o.fullName).join(', ')])));
  }
}
