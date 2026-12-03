import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Teinte stable dérivée d’un texte (nom), pour que chaque personne garde sa couleur. */
export function hueOf(text: string): number {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/[\s’'-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : parts[0]?.[1] ?? '')).toUpperCase() || '?';
}

/** Pastille ronde aux initiales, colorée de façon stable selon le nom. */
@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'inline-grid shrink-0 place-items-center rounded-full font-bold text-white select-none',
    'aria-hidden': 'true',
    '[style.width.px]': 'size()', '[style.height.px]': 'size()', '[style.font-size.px]': 'size() * 0.38',
    '[style.background]': 'tint()',
  },
  template: `{{ letters() }}`,
})
export class Avatar {
  readonly name = input.required<string>();
  readonly size = input(36);
  protected readonly letters = computed(() => initialsOf(this.name()));
  protected readonly tint = computed(() => {
    const h = hueOf(this.name());
    return `linear-gradient(135deg, hsl(${h} 62% 58%), hsl(${(h + 35) % 360} 58% 44%))`;
  });
}
