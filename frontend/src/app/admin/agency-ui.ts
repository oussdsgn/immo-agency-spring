import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { environment } from '../../environments/environment';
import { AgencyDocumentCategory, AgencyDto } from '../core/models';

/** Adresse publique du logo ou de la couverture (versionnée : cache long côté navigateur). */
export function agencyImage(a: Pick<AgencyDto, 'id' | 'logoVersion' | 'coverVersion'>, kind: 'logo' | 'cover'): string | null {
  const v = kind === 'logo' ? a.logoVersion : a.coverVersion;
  return v ? `${environment.apiUrl}/agency-images/${a.id}/${kind}?v=${v}` : null;
}

/** Teinte stable dérivée du nom : monogramme et couverture par défaut. */
function hue(name: string): number {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

export function initials(name: string): string {
  const words = name.replace(/^(agence|sarl|eurl|spa)\s+/i, '').split(/[\s’'-]+/).filter((w) => w.length > 2 || /^[A-Z]/.test(w));
  return (words.slice(0, 2).map((w) => w[0]).join('') || name.slice(0, 2)).toUpperCase();
}

/** Logo de l’agence, ou monogramme coloré à défaut. */
@Component({
  selector: 'app-agency-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'inline-grid shrink-0 place-items-center overflow-hidden rounded-tile border-2 border-surface bg-surface shadow-card',
    '[style.width.px]': 'size()', '[style.height.px]': 'size()',
  },
  template: `
    @if (src(); as s) { <img [src]="s" [alt]="'Logo ' + agency().name" class="size-full object-contain p-1" /> }
    @else {
      <span class="grid size-full place-items-center font-extrabold text-white" [style.background]="tint()" [style.font-size.px]="size() * 0.36"
        aria-hidden="true">{{ letters() }}</span>
    }`,
})
export class AgencyLogo {
  readonly agency = input.required<Pick<AgencyDto, 'id' | 'name' | 'logoVersion' | 'coverVersion'>>();
  readonly size = input(56);
  protected readonly src = computed(() => agencyImage(this.agency(), 'logo'));
  protected readonly letters = computed(() => initials(this.agency().name));
  protected readonly tint = computed(() => `linear-gradient(135deg, hsl(${hue(this.agency().name)} 55% 42%), hsl(${(hue(this.agency().name) + 40) % 360} 60% 32%))`);
}

/** Couverture de la fiche : photo importée, ou dégradé aux couleurs de l’agence. */
@Component({
  selector: 'app-agency-cover',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block overflow-hidden bg-sunken' },
  template: `
    @if (src(); as s) { <img [src]="s" alt="" class="size-full object-cover" /> }
    @else { <span class="block size-full" [style.background]="tint()" aria-hidden="true"></span> }`,
})
export class AgencyCover {
  readonly agency = input.required<Pick<AgencyDto, 'id' | 'name' | 'logoVersion' | 'coverVersion'>>();
  protected readonly src = computed(() => agencyImage(this.agency(), 'cover'));
  protected readonly tint = computed(() => {
    const h = hue(this.agency().name);
    return `radial-gradient(circle at 85% 20%, hsl(${(h + 40) % 360} 70% 70% / .55), transparent 55%), linear-gradient(120deg, hsl(${h} 45% 30%), hsl(${(h + 25) % 360} 55% 45%))`;
  });
}

export type ContractTone = 'success' | 'progress' | 'danger' | 'neutral';
export interface ContractState { tone: ContractTone; label: string; daysLeft: number | null; progress: number | null }

const DAY = 86_400_000;
const toDate = (iso: string) => new Date(iso + 'T00:00:00');

/** État du contrat à date : en cours, à renouveler (≤ 60 jours), échu, à venir ou non renseigné. */
export function contractState(a: Pick<AgencyDto, 'contractStart' | 'contractEnd' | 'contractAutoRenew'>, today = new Date()): ContractState {
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  if (!a.contractEnd) {
    return a.contractStart ? { tone: 'success', label: 'Contrat sans échéance', daysLeft: null, progress: null }
      : { tone: 'neutral', label: 'Contrat non renseigné', daysLeft: null, progress: null };
  }
  const end = toDate(a.contractEnd).getTime();
  const start = a.contractStart ? toDate(a.contractStart).getTime() : null;
  const daysLeft = Math.round((end - t) / DAY);
  const progress = start !== null && end > start ? Math.min(100, Math.max(0, ((t - start) / (end - start)) * 100)) : null;
  if (start !== null && t < start) return { tone: 'neutral', label: `Débute le ${fmt(a.contractStart!)}`, daysLeft, progress: 0 };
  if (daysLeft < 0) {
    return a.contractAutoRenew ? { tone: 'progress', label: 'Échu — reconduction tacite', daysLeft, progress: 100 }
      : { tone: 'danger', label: `Échu depuis ${-daysLeft} j`, daysLeft, progress: 100 };
  }
  if (daysLeft <= 60) return { tone: 'progress', label: daysLeft === 0 ? 'Échéance aujourd’hui' : `Échéance dans ${daysLeft} j`, daysLeft, progress };
  return { tone: 'success', label: `En cours jusqu’au ${fmt(a.contractEnd)}`, daysLeft, progress };
}

const dateFmt = new Intl.DateTimeFormat('fr-DZ', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmt = (iso: string) => dateFmt.format(toDate(iso));
const moneyFmt = new Intl.NumberFormat('fr-DZ', { maximumFractionDigits: 2 });
export const money = (n: number | null) => (n === null ? '—' : `${moneyFmt.format(n)} DA`);

export const TONES: Record<ContractTone, string> = {
  success: 'bg-success-soft text-success-ink', progress: 'bg-progress-soft text-progress-ink',
  danger: 'bg-danger-soft text-danger-ink', neutral: 'bg-neutral-soft text-neutral-ink',
};

export const DOC_CATEGORIES: Record<AgencyDocumentCategory, string> = {
  CONTRACT: 'Contrat signé', AMENDMENT: 'Avenant', LEGAL: 'Document légal', INVOICE: 'Facture', OTHER: 'Autre',
};

export const LEGAL_FORMS = ['SARL', 'EURL', 'SPA', 'SNC', 'SCS', 'Entreprise individuelle', 'Autre'];
export const PLANS = ['Essentiel', 'Standard', 'Premium', 'Entreprise'];
