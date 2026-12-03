import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';

/** En-tête de page de l’espace agence. */
@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div class="min-w-0"><h1 class="page-title">{{ title() }}</h1>@if (subtitle()) { <p class="mt-1 text-muted">{{ subtitle() }}</p> }</div>
      <div class="flex flex-wrap gap-2"><ng-content /></div>
    </div>`,
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly subtitle = input('');
}

@Component({
  selector: 'app-kpi',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a [routerLink]="to()" [queryParams]="query()" class="card card-hover group relative block h-full overflow-hidden p-4">
      <span class="absolute -end-6 -top-6 size-20 rounded-full opacity-60 transition-transform duration-300 group-hover:scale-125" [class]="soft[tone()]" aria-hidden="true"></span>
      <span class="relative grid size-10 place-items-center rounded-control" [class]="tones[tone()]"><app-icon [name]="icon()" [size]="20" /></span>
      <span class="relative mt-4 block text-3xl leading-none font-extrabold tracking-tight text-ink tabular-nums">{{ value() }}</span>
      <span class="relative mt-1.5 flex items-center gap-1 text-sm font-semibold text-ink-soft">{{ label() }}
        <app-icon name="ArrowRight" [size]="14" class="flip-rtl -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" /></span>
      @if (hint()) { <span class="relative block text-xs text-muted">{{ hint() }}</span> }
    </a>`,
})
export class Kpi {
  readonly icon = input.required<string>();
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly to = input('/agence');
  readonly query = input<Record<string, string> | null>(null);
  readonly hint = input('');
  readonly tone = input<'brand' | 'danger' | 'progress' | 'info' | 'success' | 'neutral'>('neutral');
  protected readonly tones = {
    brand: 'bg-brand-soft text-brand-ink', danger: 'bg-danger-soft text-danger-ink', progress: 'bg-progress-soft text-progress-ink',
    info: 'bg-info-soft text-info-ink', success: 'bg-success-soft text-success-ink', neutral: 'bg-sunken text-ink-soft',
  };
  protected readonly soft = {
    brand: 'bg-brand-soft', danger: 'bg-danger-soft', progress: 'bg-progress-soft', info: 'bg-info-soft', success: 'bg-success-soft', neutral: 'bg-sunken',
  };
}

/** Libellés français des énumérations (l’espace agence est en français). */
export const FR = {
  status: {
    SUBMITTED: 'Soumis', UNDER_REVIEW: 'En cours d’examen', IN_PROGRESS: 'En cours de traitement', AWAITING_RESIDENT: 'Informations requises',
    RESOLVED: 'Résolu', CLOSED: 'Clôturé', REJECTED: 'Refusé',
  } as Record<string, string>,
  category: {
    PLUMBING: 'Plomberie', WATER_LEAK: 'Fuite d’eau', ELECTRICITY: 'Électricité', HVAC: 'Chauffage / Climatisation', DOORS_WINDOWS: 'Portes, fenêtres',
    COMMON_AREAS: 'Parties communes', STRUCTURAL: 'Structure', CLEANING: 'Nettoyage', OTHER: 'Autre',
  } as Record<string, string>,
  urgency: { LOW: 'Faible', NORMAL: 'Normal', URGENT: 'Urgent' } as Record<string, string>,
  location: {
    KITCHEN: 'Cuisine', BATHROOM: 'Salle de bain', BEDROOM: 'Chambre', LIVING_ROOM: 'Salon', BALCONY: 'Balcon / Terrasse', ENTRANCE: 'Entrée',
    COMMON_AREA: 'Partie commune', PARKING: 'Parking', OTHER: 'Autre',
  } as Record<string, string>,
  activity: { REPLY: 'Réponse du résident', FEEDBACK: 'Avis du résident', REOPEN: 'Problème toujours présent' } as Record<string, string>,
};

export const unitLabel = (r: { residenceName: string; buildingName: string; unitNumber: string }) =>
  `${r.residenceName} · Bât. ${r.buildingName} · Appt ${r.unitNumber}`;

const fmtDateTime = new Intl.DateTimeFormat('fr-DZ', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const fmtDate = new Intl.DateTimeFormat('fr-DZ', { day: 'numeric', month: 'long', year: 'numeric' });
const fmtTime = new Intl.DateTimeFormat('fr-DZ', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const rel = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });
export const fr = {
  dateTime: (iso: string) => fmtDateTime.format(new Date(iso)),
  date: (iso: string) => fmtDate.format(new Date(iso)),
  time: (iso: string) => fmtTime.format(new Date(iso)),
  relative: (iso: string) => {
    const d = Math.round((new Date(iso).getTime() - Date.now()) / 1000), a = Math.abs(d);
    if (a < 60) return 'à l’instant';
    if (a < 3600) return rel.format(Math.round(d / 60), 'minute');
    if (a < 86_400) return rel.format(Math.round(d / 3600), 'hour');
    if (a < 86_400 * 30) return rel.format(Math.round(d / 86_400), 'day');
    return fmtDate.format(new Date(iso));
  },
};
