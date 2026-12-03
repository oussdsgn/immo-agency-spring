import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, input } from '@angular/core';
import { ICONS } from './icons';

type Node = [string, Record<string, string | number>, Node[]?];

/** Icône Lucide : <app-icon name="Bell" />. Construit le SVG avec l’API DOM (aucun innerHTML). */
@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0', 'aria-hidden': 'true' },
  template: '',
})
export class Icon {
  private readonly host = inject(ElementRef<HTMLElement>);
  readonly name = input.required<string>();
  readonly size = input(18);
  readonly stroke = input(2);

  constructor() {
    effect(() => {
      const el = this.host.nativeElement as HTMLElement;
      el.replaceChildren();
      const def = ICONS[this.name()] as Node | undefined;
      if (!def && typeof ngDevMode !== 'undefined' && ngDevMode) console.warn('[icon] inconnue :', this.name());
      if (!def) return;
      const build = ([tag, attrs, children]: Node): SVGElement => {
        const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
        (children ?? []).forEach((c) => n.appendChild(build(c)));
        return n;
      };
      const svg = build(def);
      svg.setAttribute('width', String(this.size()));
      svg.setAttribute('height', String(this.size()));
      svg.setAttribute('stroke-width', String(this.stroke()));
      el.appendChild(svg);
    });
  }
}
