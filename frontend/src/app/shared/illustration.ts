import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Silhouette d’immeubles décorative pour les bandeaux d’accueil (purement visuelle). */
@Component({
  selector: 'app-skyline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pointer-events-none block', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 260 150" class="size-full" fill="none">
      <circle cx="205" cy="34" r="16" fill="#fff" fill-opacity=".35" class="animate-float" />
      <g fill="#fff">
        <rect x="18" y="62" width="54" height="88" rx="4" fill-opacity=".22" />
        <rect x="80" y="28" width="62" height="122" rx="5" fill-opacity=".32" />
        <rect x="150" y="76" width="46" height="74" rx="4" fill-opacity=".24" />
        <rect x="202" y="96" width="44" height="54" rx="4" fill-opacity=".18" />
      </g>
      <g fill="#fff" fill-opacity=".7">
        @for (y of [44, 62, 80, 98, 116]; track y) {
          @for (x of [92, 106, 120]; track x) { <rect [attr.x]="x" [attr.y]="y" width="9" height="10" rx="1.5" /> }
        }
        @for (y of [76, 94, 112]; track y) {
          @for (x of [28, 44]; track x) { <rect [attr.x]="x" [attr.y]="y" width="9" height="10" rx="1.5" fill-opacity=".55" /> }
        }
        @for (y of [90, 108]; track y) {
          @for (x of [160, 176]; track x) { <rect [attr.x]="x" [attr.y]="y" width="8" height="9" rx="1.5" fill-opacity=".55" /> }
        }
      </g>
      <rect x="0" y="146" width="260" height="4" rx="2" fill="#fff" fill-opacity=".35" />
    </svg>`,
})
export class Skyline {}

/** Salutation selon l’heure : « Bonjour », « Bon après-midi », « Bonsoir ». */
export function dayPart(d = new Date()): 'morning' | 'afternoon' | 'evening' {
  const h = d.getHours();
  return h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
}
export const FR_GREETING = { morning: 'Bonjour', afternoon: 'Bon après-midi', evening: 'Bonsoir' } as const;
export const frToday = () => new Intl.DateTimeFormat('fr-DZ', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
