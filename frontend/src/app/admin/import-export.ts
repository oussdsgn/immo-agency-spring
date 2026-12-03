import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Api } from '../core/api.service';
import { problem } from '../core/http';
import { ImportReportDto } from '../core/models';
import { Icon } from '../shared/icon';
import { Toasts } from '../shared/toast';
import { PageHeader } from '../agency/ui';

const SHEETS = [
  { name: 'Agences', cols: 'Nom, Ville, Téléphone, E-mail' },
  { name: 'Résidences', cols: 'Agence, Nom, Adresse, Ville, Type, Étages, Gestionnaire, Équipements…' },
  { name: 'Logements', cols: 'Résidence, Bâtiment, Logement, Étage, Surface (m²), Pièces' },
  { name: 'Résidents', cols: 'Nom complet, E-mail, Téléphone, Résidence, Bâtiment, Logement, Statut' },
];

/**
 * Import / export Excel : l’export sert aussi de modèle. L’import passe toujours par un aperçu
 * (rien n’est enregistré), puis l’administrateur confirme ; tout ou rien.
 */
@Component({
  selector: 'app-import-export',
  imports: [Icon, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Import / export" subtitle="Échangez agences, résidences, logements et résidents avec un fichier Excel" />

    <div class="grid gap-4 lg:grid-cols-2">
      <section class="card p-5" aria-labelledby="exp">
        <h2 id="exp" class="section-title flex items-center gap-2"><app-icon name="Download" [size]="18" />Exporter</h2>
        <p class="mt-2 text-sm text-muted">Un classeur .xlsx avec toutes les données de la plateforme, une feuille par type.
          Il sert aussi de modèle : complétez-le puis réimportez-le.</p>
        <button type="button" class="btn-primary mt-4" [disabled]="exporting()" (click)="exportFile()">
          <app-icon name="FileSpreadsheet" [size]="16" />{{ exporting() ? 'Préparation…' : 'Télécharger le classeur' }}</button>
      </section>

      <section class="card p-5" aria-labelledby="imp">
        <h2 id="imp" class="section-title flex items-center gap-2"><app-icon name="Upload" [size]="18" />Importer</h2>
        <p class="mt-2 text-sm text-muted">Les lignes existantes sont reconnues par leur nom (ou l’e-mail pour les résidents) et mises à jour ;
          les cellules vides ne changent rien. Un aperçu s’affiche avant tout enregistrement.</p>
        <label class="mt-4 block">
          <span class="label">Fichier Excel (.xlsx, 5 Mo max.)</span>
          <input class="input" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            aria-label="Fichier Excel" (change)="pick($event)" />
        </label>
        @if (error()) { <p class="field-error mt-2" role="alert">{{ error() }}</p> }
        <button type="button" class="btn-secondary mt-3" [disabled]="!file() || busy()" (click)="run(true)">
          <app-icon name="Search" [size]="16" />Prévisualiser</button>
      </section>
    </div>

    @if (report(); as r) {
      <section class="card mt-4 p-5" aria-label="Résultat de l’import">
        <h2 class="section-title">
          @if (r.applied) { Import enregistré }
          @else if (r.errors.length) { {{ r.errors.length }} erreur{{ r.errors.length > 1 ? 's' : '' }} — rien n’a été enregistré }
          @else { Aperçu — rien n’a encore été enregistré }
        </h2>
        @if (r.sheets.length) {
          <dl class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            @for (s of r.sheets; track s.sheet) {
              <div class="rounded-control bg-sunken px-3 py-2">
                <dt class="text-xs font-semibold text-muted">{{ s.sheet }}</dt>
                <dd class="text-sm text-ink"><strong>{{ s.created }}</strong> créé(s) · <strong>{{ s.updated }}</strong> mis à jour</dd>
              </div>
            }
          </dl>
        } @else if (!r.errors.length) {
          <p class="mt-2 text-sm text-muted">Aucune feuille reconnue (Agences, Résidences, Logements, Résidents).</p>
        }
        @if (r.errors.length) {
          <div class="mt-4 overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead><tr class="text-xs text-muted"><th class="py-1 pr-3">Feuille</th><th class="py-1 pr-3">Ligne</th><th class="py-1">Problème</th></tr></thead>
              <tbody>
                @for (e of r.errors; track $index) {
                  <tr class="border-t border-line"><td class="py-1.5 pr-3">{{ e.sheet }}</td><td class="py-1.5 pr-3">{{ e.row || '—' }}</td>
                    <td class="py-1.5 text-danger-ink">{{ e.message }}</td></tr>
                }
              </tbody>
            </table>
          </div>
          <p class="mt-3 text-sm text-muted">Corrigez le fichier puis prévisualisez à nouveau.</p>
        } @else if (!r.applied) {
          <button type="button" class="btn-primary mt-4" [disabled]="busy()" (click)="run(false)">
            <app-icon name="Check" [size]="16" />Confirmer l’import</button>
        }
      </section>
    }

    <section class="card mt-4 p-5" aria-labelledby="help">
      <h2 id="help" class="section-title">Format du fichier</h2>
      <ul class="mt-2 space-y-1 text-sm">
        @for (s of sheets; track s.name) { <li><strong>{{ s.name }}</strong>&nbsp;<span class="text-muted">— {{ s.cols }}</span></li> }
      </ul>
      <p class="mt-3 text-sm text-muted">Les feuilles sont facultatives et traitées dans cet ordre. Les codes d’accès des nouveaux logements sont générés automatiquement.
        Chaque résident importé reçoit un compte sans mot de passe, rattaché à son logement : il l’active en s’inscrivant dans l’application
        avec la même adresse e-mail et le code de son logement.</p>
    </section>`,
})
export class ImportExport {
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  protected readonly sheets = SHEETS;
  protected readonly file = signal<File | null>(null);
  protected readonly report = signal<ImportReportDto | null>(null);
  protected readonly busy = signal(false);
  protected readonly exporting = signal(false);
  protected readonly error = signal('');

  async exportFile() {
    this.exporting.set(true);
    try {
      const blob = await this.api.exportWorkbook();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `immo-agency-${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      this.toasts.error('Export impossible. Réessayez.');
    } finally {
      this.exporting.set(false);
    }
  }

  pick(ev: Event) {
    const f = (ev.target as HTMLInputElement).files?.[0] ?? null;
    this.file.set(f);
    this.report.set(null);
    this.error.set(f && !f.name.toLowerCase().endsWith('.xlsx') ? 'Choisissez un fichier Excel .xlsx.' : '');
  }

  async run(dryRun: boolean) {
    const f = this.file();
    if (!f) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const r = await this.api.importWorkbook(f, dryRun);
      this.report.set(r);
      if (r.applied) this.toasts.show('Import enregistré');
    } catch (e) {
      const p = problem(e);
      this.report.set(null);
      this.error.set(p.code === 'invalid_file' ? 'Ce fichier n’est pas un classeur Excel (.xlsx) lisible.'
        : p.code === 'file_too_large' ? 'Fichier trop volumineux (5 Mo maximum).' : p.detail ?? 'Import impossible.');
    } finally {
      this.busy.set(false);
    }
  }
}
