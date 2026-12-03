import { ChangeDetectionStrategy, Component, computed, inject, input, signal, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { problem } from '../core/http';
import { AgencyDocumentCategory, AgencyDocumentDto, AgencyDto } from '../core/models';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { Toasts } from '../shared/toast';
import { fr } from '../agency/ui';
import { AgencyCover, AgencyLogo, DOC_CATEGORIES, TONES, contractState, fmt, money } from './agency-ui';

/**
 * Fiche client d’une agence : identité, contrat (échéance), informations légales, interlocuteurs,
 * dossier de documents, activité, et actions (modifier, suspendre / réactiver, supprimer).
 */
@Component({
  selector: 'app-agency-detail',
  imports: [FormsModule, RouterLink, Icon, Loading, AgencyLogo, AgencyCover],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/admin/agences" class="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
      <app-icon name="ArrowLeft" [size]="16" />Toutes les agences</a>

    @if (!agency()) { <app-loading /> } @else {
      @let a = agency()!;
      @let c = contract();
      <section class="card overflow-hidden">
        <app-agency-cover [agency]="a" class="h-36 sm:h-44" [class.grayscale]="!a.active" />
        <div class="flex flex-wrap items-end gap-4 px-5 pb-5">
          <app-agency-logo [agency]="a" [size]="96" class="-mt-12" />
          <div class="min-w-0 flex-1 pt-3">
            <h1 class="page-title flex flex-wrap items-center gap-2">{{ a.name }}
              <span class="rounded-full px-2.5 py-0.5 text-xs font-bold" [class]="a.active ? 'bg-success-soft text-success-ink' : 'bg-danger-soft text-danger-ink'">
                {{ a.active ? 'Active' : 'Suspendue' }}</span>
            </h1>
            <p class="text-sm text-muted">{{ a.legalName || 'Raison sociale non renseignée' }}{{ a.legalForm ? ' · ' + a.legalForm : '' }} · client depuis le {{ fr.date(a.createdAt) }}</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <a [routerLink]="['/admin/agences', a.id, 'modifier']" class="btn-secondary"><app-icon name="Pencil" [size]="16" />Modifier la fiche</a>
            @if (a.active) {
              <button type="button" class="btn-ghost text-danger-ink" (click)="startSuspend()"><app-icon name="Ban" [size]="16" />Suspendre</button>
            } @else {
              <button type="button" class="btn-secondary" [disabled]="busy()" (click)="reactivate(a)"><app-icon name="Power" [size]="16" />Réactiver</button>
            }
          </div>
        </div>
        @if (suspending()) {
          <form class="mx-5 mb-5 space-y-2 rounded-control border border-danger-ink/30 bg-danger-soft/40 p-4" (ngSubmit)="suspend(a)" aria-label="Suspendre l’agence">
            <label class="block"><span class="label">Motif de la suspension <span class="font-normal text-muted">(visible par l’administration seulement)</span></span>
              <textarea class="input" name="reason" rows="2" maxlength="500" required [(ngModel)]="reason"
                placeholder="Ex. : contrat non renouvelé, impayés, audit en cours…"></textarea></label>
            <div class="flex gap-2">
              <button type="submit" class="btn-danger" [disabled]="busy() || !reason.trim()">Confirmer la suspension</button>
              <button type="button" class="btn-ghost" (click)="suspending.set(false)">Annuler</button>
            </div>
          </form>
        }
        @if (!a.active) {
          <p class="mx-5 mb-5 rounded-control bg-danger-soft px-4 py-3 text-sm text-danger-ink">
            <strong>Suspendue le {{ a.suspendedAt ? fr.date(a.suspendedAt) : '' }}</strong> — {{ a.suspensionReason }}<br />
            Ses agents n’ont plus accès à l’espace agence ; ses résidents continuent d’utiliser l’application.</p>
        }
      </section>

      <div class="mt-4 grid gap-4 lg:grid-cols-3">
        <div class="space-y-4 lg:col-span-2">
          <section class="card p-5" aria-labelledby="contract">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 id="contract" class="section-title flex items-center gap-2"><app-icon name="Handshake" [size]="18" />Contrat</h2>
              <span class="rounded-full px-2.5 py-0.5 text-xs font-bold" [class]="tones[c.tone]">{{ c.label }}</span>
            </div>
            @if (c.progress !== null) {
              <div class="mt-4">
                <div class="h-2 overflow-hidden rounded-full bg-sunken" role="progressbar" [attr.aria-valuenow]="round(c.progress)" aria-valuemin="0" aria-valuemax="100"
                  [attr.aria-label]="'Avancement du contrat'">
                  <div class="h-full rounded-full" [class]="c.tone === 'danger' ? 'bg-danger-ink' : c.tone === 'progress' ? 'bg-progress-ink' : 'bg-success-ink'"
                    [style.width.%]="c.progress"></div>
                </div>
                <p class="mt-1 flex justify-between text-xs text-muted"><span>{{ a.contractStart ? fmt(a.contractStart) : '' }}</span><span>{{ a.contractEnd ? fmt(a.contractEnd) : '' }}</span></p>
              </div>
            }
            <dl class="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              @for (f of contractFields(); track f.label) {
                <div><dt class="text-xs font-semibold text-muted">{{ f.label }}</dt><dd class="text-ink">{{ f.value || '—' }}</dd></div>
              }
            </dl>
          </section>

          <section class="card p-5" aria-labelledby="legal">
            <h2 id="legal" class="section-title flex items-center gap-2"><app-icon name="Scale" [size]="18" />Informations légales</h2>
            <dl class="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              @for (f of legalFields(); track f.label) {
                <div><dt class="text-xs font-semibold text-muted">{{ f.label }}</dt><dd class="text-ink" [class.tabular-nums]="f.mono" [class.tracking-wide]="f.mono">{{ f.value || '—' }}</dd></div>
              }
            </dl>
          </section>

          <section class="card p-5" aria-labelledby="docs">
            <h2 id="docs" class="section-title flex items-center gap-2"><app-icon name="Paperclip" [size]="18" />Documents du dossier</h2>
            <p class="mt-1 text-sm text-muted">Contrat signé, avenants, registre de commerce, factures… PDF, image, Word ou Excel, 5 Mo maximum.</p>
            <div class="mt-4 flex flex-wrap items-end gap-2">
              <label><span class="label">Type de document</span>
                <select class="input" name="category" [(ngModel)]="category">
                  @for (k of categoryKeys; track k) { <option [value]="k">{{ categories[k] }}</option> }
                </select></label>
              <label class="btn-primary cursor-pointer" [class.opacity-60]="uploading()">
                <app-icon name="Upload" [size]="16" />{{ uploading() ? 'Envoi…' : 'Ajouter un document' }}
                <input type="file" class="sr-only" aria-label="Ajouter un document" [disabled]="uploading()"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx" (change)="upload(a, $event)" />
              </label>
            </div>
            <ul class="mt-4 divide-y divide-line" aria-label="Documents">
              @for (d of documents(); track d.id) {
                <li class="flex flex-wrap items-center gap-3 py-2.5">
                  <span class="grid size-9 shrink-0 place-items-center rounded-control bg-sunken text-ink-soft"><app-icon name="FileText" [size]="18" /></span>
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-sm font-semibold text-ink">{{ d.name }}</p>
                    <p class="text-xs text-muted">{{ categories[d.category] }} · {{ size(d.sizeBytes) }} · {{ fr.date(d.uploadedAt) }}{{ d.uploadedBy ? ' · ' + d.uploadedBy : '' }}</p>
                  </div>
                  <button type="button" class="btn-ghost min-h-9 py-1.5 text-sm" (click)="open(a, d)" [attr.aria-label]="'Ouvrir ' + d.name">
                    <app-icon name="Download" [size]="14" />Ouvrir</button>
                  <button type="button" class="btn-ghost min-h-9 py-1.5 text-sm text-danger-ink" (click)="removeDocument(a, d)" [attr.aria-label]="'Supprimer ' + d.name">
                    <app-icon name="Trash2" [size]="14" /></button>
                </li>
              } @empty { <li class="py-4 text-center text-sm text-muted">Aucun document. Ajoutez le contrat signé pour le garder à portée de main.</li> }
            </ul>
          </section>
        </div>

        <div class="space-y-4">
          <section class="card p-5" aria-labelledby="contact">
            <h2 id="contact" class="section-title flex items-center gap-2"><app-icon name="Landmark" [size]="18" />Coordonnées</h2>
            <ul class="mt-3 space-y-2 text-sm">
              @if (a.address || a.city) { <li class="flex gap-2"><app-icon name="MapPin" [size]="16" class="mt-0.5 shrink-0 text-muted" />{{ a.address || '' }}{{ a.address && a.city ? ', ' : '' }}{{ a.city }}</li> }
              @if (a.phone) { <li class="flex gap-2"><app-icon name="Phone" [size]="16" class="mt-0.5 shrink-0 text-muted" /><a [href]="'tel:' + a.phone" class="font-semibold text-brand-ink hover:underline">{{ a.phone }}</a></li> }
              @if (a.email) { <li class="flex gap-2"><app-icon name="Mail" [size]="16" class="mt-0.5 shrink-0 text-muted" /><a [href]="'mailto:' + a.email" class="font-semibold text-brand-ink hover:underline break-all">{{ a.email }}</a></li> }
              @if (a.website) { <li class="flex gap-2"><app-icon name="Globe" [size]="16" class="mt-0.5 shrink-0 text-muted" />
                <a [href]="websiteUrl(a.website)" target="_blank" rel="noopener noreferrer" class="font-semibold text-brand-ink hover:underline break-all">{{ a.website }}</a></li> }
              @if (!a.address && !a.city && !a.phone && !a.email && !a.website) { <li class="text-muted">Non renseignées</li> }
            </ul>
          </section>

          <section class="card p-5" aria-labelledby="people">
            <h2 id="people" class="section-title flex items-center gap-2"><app-icon name="Users" [size]="18" />Interlocuteurs</h2>
            <div class="mt-3 space-y-4 text-sm">
              <div>
                <p class="text-xs font-semibold text-muted">Interlocuteur au quotidien</p>
                @if (a.contactName || a.contactPhone || a.contactEmail) {
                  <p class="font-semibold text-ink">{{ a.contactName || '—' }}</p>
                  @if (a.contactPhone) { <p><a [href]="'tel:' + a.contactPhone" class="font-semibold text-brand-ink hover:underline">{{ a.contactPhone }}</a></p> }
                  @if (a.contactEmail) { <p><a [href]="'mailto:' + a.contactEmail" class="font-semibold text-brand-ink hover:underline break-all">{{ a.contactEmail }}</a></p> }
                } @else { <p class="text-muted">Non renseigné</p> }
              </div>
              <div>
                <p class="text-xs font-semibold text-muted">Représentant légal</p>
                <p class="text-ink">{{ a.legalRepName || '—' }}@if (a.legalRepTitle) { <span class="text-muted"> · {{ a.legalRepTitle }}</span> }</p>
              </div>
            </div>
          </section>

          <section class="card p-5" aria-labelledby="activity">
            <h2 id="activity" class="section-title flex items-center gap-2"><app-icon name="Building2" [size]="18" />Activité</h2>
            <dl class="mt-3 grid grid-cols-2 gap-2">
              @for (k of kpis; track k.key) {
                <div class="rounded-control bg-sunken px-3 py-2">
                  <dt class="text-xs font-semibold text-muted">{{ k.label }}</dt>
                  <dd class="text-xl font-extrabold text-ink tabular-nums">{{ a[k.key] }}</dd>
                </div>
              }
            </dl>
          </section>

          @if (a.notes) {
            <section class="card p-5" aria-labelledby="notes">
              <h2 id="notes" class="section-title">Notes internes</h2>
              <p class="mt-2 whitespace-pre-line text-sm text-ink-soft">{{ a.notes }}</p>
            </section>
          }

          <button type="button" class="btn-ghost w-full text-danger-ink" (click)="remove(a)"><app-icon name="Trash2" [size]="16" />Supprimer l’agence</button>
        </div>
      </div>
    }`,
})
export class AgencyDetail {
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  private readonly router = inject(Router);
  readonly id = input.required<string>();

  protected readonly agency = signal<AgencyDto | null>(null);
  protected readonly documents = signal<AgencyDocumentDto[]>([]);
  protected readonly busy = signal(false);
  protected readonly uploading = signal(false);
  protected readonly suspending = signal(false);
  protected reason = '';
  protected category: AgencyDocumentCategory = 'CONTRACT';
  protected readonly categories = DOC_CATEGORIES;
  protected readonly categoryKeys = Object.keys(DOC_CATEGORIES) as AgencyDocumentCategory[];
  protected readonly tones = TONES;
  protected readonly fr = fr;
  protected readonly fmt = fmt;
  protected readonly kpis: { key: 'residences' | 'units' | 'residents' | 'agents' | 'openReports' | 'documents'; label: string }[] = [
    { key: 'residences', label: 'Résidences' }, { key: 'units', label: 'Logements' }, { key: 'residents', label: 'Résidents' },
    { key: 'agents', label: 'Agents' }, { key: 'openReports', label: 'Signalements ouverts' }, { key: 'documents', label: 'Documents' },
  ];

  protected readonly contract = computed(() => contractState(this.agency()!));
  protected readonly contractFields = computed(() => {
    const a = this.agency()!;
    return [
      { label: 'N° de contrat', value: a.contractNumber }, { label: 'Formule', value: a.contractPlan },
      { label: 'Début', value: a.contractStart ? fmt(a.contractStart) : null }, { label: 'Fin', value: a.contractEnd ? fmt(a.contractEnd) : null },
      { label: 'Reconduction tacite', value: a.contractAutoRenew ? 'Oui' : 'Non' }, { label: 'Mensualité', value: a.monthlyFee === null ? null : money(a.monthlyFee) },
      { label: 'E-mail de facturation', value: a.billingEmail },
    ];
  });
  protected readonly legalFields = computed(() => {
    const a = this.agency()!;
    return [
      { label: 'Raison sociale', value: a.legalName, mono: false }, { label: 'Forme juridique', value: a.legalForm, mono: false },
      { label: 'Registre de commerce (RC)', value: a.rcNumber, mono: true }, { label: 'NIF', value: a.nif, mono: true },
      { label: 'NIS', value: a.nis, mono: true }, { label: 'Article d’imposition', value: a.taxArticle, mono: true },
    ];
  });

  constructor() {
    effect(() => { void this.load(this.id()); });
  }

  private async load(id: string) {
    try {
      const [a, docs] = await Promise.all([this.api.agency(id), this.api.agencyDocuments(id)]);
      this.agency.set(a);
      this.documents.set(docs);
    } catch {
      this.toasts.error('Agence introuvable.');
      void this.router.navigateByUrl('/admin/agences');
    }
  }

  protected size(b: number) { return b < 1024 ? `${b} o` : b < 1048576 ? `${Math.round(b / 1024)} Ko` : `${(b / 1048576).toFixed(1)} Mo`; }
  protected round(n: number) { return Math.round(n); }
  protected websiteUrl(w: string) { return /^https?:\/\//i.test(w) ? w : `https://${w}`; }

  startSuspend() { this.reason = ''; this.suspending.set(true); }

  async suspend(a: AgencyDto) {
    if (!this.reason.trim()) return;
    this.busy.set(true);
    try {
      this.agency.set(await this.api.setAgencyStatus(a.id, false, this.reason.trim()));
      this.toasts.show(`${a.name} suspendue`);
      this.suspending.set(false);
    } catch (e) {
      this.toasts.error(problem(e).detail ?? 'Suspension impossible.');
    } finally {
      this.busy.set(false);
    }
  }

  async reactivate(a: AgencyDto) {
    this.busy.set(true);
    try {
      this.agency.set(await this.api.setAgencyStatus(a.id, true));
      this.toasts.show(`${a.name} réactivée`);
    } catch (e) {
      this.toasts.error(problem(e).detail ?? 'Réactivation impossible.');
    } finally {
      this.busy.set(false);
    }
  }

  async upload(a: AgencyDto, ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { this.toasts.error('Document trop volumineux (5 Mo maximum).'); return; }
    this.uploading.set(true);
    try {
      const d = await this.api.uploadAgencyDocument(a.id, file, this.category);
      this.documents.update((list) => [d, ...list]);
      this.agency.update((x) => x && { ...x, documents: x.documents + 1 });
      this.toasts.show('Document ajouté');
    } catch (e) {
      const p = problem(e);
      this.toasts.error(p.code === 'invalid_document' || p.code === 'too_many_documents' ? p.detail! : p.code === 'file_too_large'
        ? 'Document trop volumineux (5 Mo maximum).' : 'Envoi impossible.');
    } finally {
      this.uploading.set(false);
    }
  }

  async open(a: AgencyDto, d: AgencyDocumentDto) {
    try {
      const blob = await this.api.agencyDocumentFile(a.id, d.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = d.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      this.toasts.error('Téléchargement impossible.');
    }
  }

  async removeDocument(a: AgencyDto, d: AgencyDocumentDto) {
    if (!confirm(`Supprimer le document « ${d.name} » ?`)) return;
    try {
      await this.api.deleteAgencyDocument(a.id, d.id);
      this.documents.update((list) => list.filter((x) => x.id !== d.id));
      this.agency.update((x) => x && { ...x, documents: x.documents - 1 });
      this.toasts.show('Document supprimé');
    } catch {
      this.toasts.error('Suppression impossible.');
    }
  }

  async remove(a: AgencyDto) {
    if (!confirm(`Supprimer l’agence ${a.name} ? Ses techniciens, biens publiés et documents seront supprimés, ses agents perdront l’accès.`)) return;
    try {
      await this.api.deleteAgency(a.id);
      this.toasts.show('Agence supprimée');
      void this.router.navigateByUrl('/admin/agences');
    } catch (e) {
      const p = problem(e);
      this.toasts.error(p.code === 'in_use' ? 'Cette agence gère encore des immeubles : confiez-les d’abord à une autre agence.' : p.detail ?? 'Suppression impossible.');
    }
  }
}
