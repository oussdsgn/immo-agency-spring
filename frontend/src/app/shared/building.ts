import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { environment } from '../../environments/environment';
import { DomSanitizer } from '@angular/platform-browser';

/**
 * Photos de résidences (public/photos, licence Unsplash), groupées par style.
 * Une résidence peut avoir sa photo ; sinon une photo de son style est choisie à partir de son identifiant.
 */
export const PHOTOS: Record<string, readonly string[]> = {
  block: ['block-1', 'block-2', 'block-3', 'block-4'],
  tower: ['tower-1', 'tower-2', 'tower-3'],
  villa: ['villa-1', 'villa-2', 'villa-3', 'villa-4', 'villa-5'],
  terrace: ['terrace-1', 'terrace-2'],
};
export const ALL_PHOTOS = Object.values(PHOTOS).flat();

export function photoFor(photo: string | null | undefined, style: string, seed: string): string {
  if (photo && ALL_PHOTOS.includes(photo)) return photo;
  const list = PHOTOS[style] ?? PHOTOS['block'];
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

/**
 * Façade dessinée, utilisée seulement si la photo ne peut pas être affichée.
 * Le SVG est construit uniquement à partir de constantes et de nombres : aucune donnée
 * saisie par un utilisateur n’y est insérée, d’où l’usage de bypassSecurityTrustHtml.
 */
interface P { sky: readonly [string, string]; wall: string; shade: string; win: string; accent: string; ground: string; leaf: string }
const PALETTES: Record<string, P> = {
  sand: { sky: ['#fbe9da', '#fdf6ee'], wall: '#efdcc3', shade: '#e0c7a6', win: '#7d93a6', accent: '#e2622b', ground: '#e8dccb', leaf: '#8aa66b' },
  terracotta: { sky: ['#f8e1d4', '#fdf3ec'], wall: '#e3a98a', shade: '#cf8d6c', win: '#6f8597', accent: '#f4efe6', ground: '#ead9c8', leaf: '#7f9b5f' },
  stone: { sky: ['#e7ecef', '#f7f5f1'], wall: '#f3efe8', shade: '#dcd4c8', win: '#73899c', accent: '#b98b5e', ground: '#e3dacd', leaf: '#6f9461' },
  olive: { sky: ['#eaefdf', '#f8f7f0'], wall: '#f1eadf', shade: '#d9cdb9', win: '#71879a', accent: '#8b9a5b', ground: '#dfe3cc', leaf: '#6c8f4e' },
  sky: { sky: ['#dfeaf5', '#f5f8fb'], wall: '#e9e6e1', shade: '#d2cdc5', win: '#5d7a92', accent: '#e2622b', ground: '#dfe2e4', leaf: '#76956a' },
};
let seq = 0;

const rect = (x: number, y: number, w: number, h: number, fill: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;

function windows(x: number, y: number, cols: number, rows: number, w: number, h: number, gx: number, gy: number, p: P, balcony = false) {
  let s = '';
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const wx = x + c * (w + gx), wy = y + r * (h + gy);
      s += rect(wx, wy, w, h, p.win, `rx="2" opacity="${0.78 + ((r * 3 + c) % 3) * 0.07}"`);
      s += rect(wx + 2, wy + 2, w / 2 - 3, h - 4, '#fff', 'rx="1" opacity="0.14"');
      if (balcony) s += rect(wx - 3, wy + h - 2, w + 6, 5, p.shade, 'rx="1"');
    }
  return s;
}

function block(p: P, floors: number, g: number) {
  const fh = Math.min(30, 150 / floors), h = floors * fh + 18, x = 110, w = 180, top = g - h;
  return rect(x - 6, top - 6, w + 12, 8, p.shade, 'rx="2"') + rect(x, top, w, h, p.wall) +
    rect(x + w - 26, top, 26, h, p.shade, 'opacity="0.55"') + windows(x + 16, top + 12, 4, floors - 1, 26, fh - 12, 14, 12, p, true) +
    rect(x + 70, g - 32, 40, 32, p.accent, 'rx="3"') + rect(x + 76, g - 26, 28, 26, p.win, 'rx="2" opacity="0.85"');
}
function tower(p: P, floors: number, g: number) {
  const fh = Math.min(22, 175 / floors), h = floors * fh + 14, x = 150, w = 100, top = g - h;
  return rect(x + 30, top - 12, 40, 12, p.shade) + rect(x, top, w, h, p.wall) + rect(x + w - 18, top, 18, h, p.shade, 'opacity="0.6"') +
    windows(x + 12, top + 10, 3, floors - 1, 18, fh - 9, 10, 9, p) + rect(x + 36, g - 24, 28, 24, p.accent, 'rx="2"') +
    rect(x - 60, g - 70, 56, 70, p.shade, 'opacity="0.5"') + windows(x - 52, g - 60, 2, 3, 16, 12, 8, 8, p);
}
function villa(p: P, g: number) {
  return rect(96, g - 46, 208, 46, p.wall) + rect(140, g - 96, 124, 52, p.wall) + rect(136, g - 100, 132, 6, p.shade, 'rx="2"') +
    rect(92, g - 50, 216, 6, p.shade, 'rx="2"') + windows(156, g - 84, 3, 1, 26, 30, 12, 0, p) + windows(112, g - 36, 2, 1, 30, 24, 12, 0, p) +
    rect(236, g - 38, 30, 38, p.accent, 'rx="3"') + rect(276, g - 36, 18, 24, p.win, 'rx="2" opacity="0.85"') + rect(40, g - 16, 320, 16, p.shade, 'opacity="0.7"');
}
function terrace(p: P, floors: number, g: number) {
  let s = '';
  const fh = 44;
  for (let i = 0; i < floors; i++) {
    const w = 220 - i * 46, x = 90 + i * 14, y = g - (i + 1) * fh;
    s += rect(x, y, w, fh, p.wall) + rect(x + w - 20, y, 20, fh, p.shade, 'opacity="0.5"') + rect(x - 4, y - 4, w + 8, 5, p.shade, 'rx="2"') +
      windows(x + 14, y + 10, Math.max(2, Math.floor((w - 30) / 40)), 1, 26, fh - 18, 14, 0, p);
    if (i > 0) s += `<circle cx="${x + w + 12}" cy="${y + fh - 8}" r="8" fill="${p.leaf}" opacity="0.85"/>`;
  }
  return s;
}
const tree = (x: number, y: number, p: P, k: number) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${rect(-2.5, -30, 5, 30, '#9b7b5c', 'rx="2"')}` +
  `<circle cx="0" cy="-44" r="20" fill="${p.leaf}"/><circle cx="-11" cy="-34" r="12" fill="${p.leaf}" opacity="0.85"/>` +
  `<circle cx="12" cy="-36" r="13" fill="${p.leaf}" opacity="0.9"/></g>`;

export function buildingSvg(palette: string, style: string, floorsIn: number): string {
  const p: P = PALETTES[palette] ?? PALETTES['sand'];
  const floors = Math.max(1, Math.min(60, Math.round(Number(floorsIn) || 4)));
  const g = 214, id = `sky${++seq}`;
  const body = style === 'tower' ? tower(p, Math.min(12, Math.max(6, floors)), g)
    : style === 'villa' ? villa(p, g)
    : style === 'terrace' ? terrace(p, Math.min(4, Math.max(2, floors)), g)
    : block(p, Math.min(8, Math.max(3, floors)), g);
  return `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="display:block;width:100%;height:100%">` +
    `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset="1" stop-color="${p.sky[1]}"/></linearGradient></defs>` +
    `<rect width="400" height="240" fill="url(#${id})"/><circle cx="322" cy="58" r="22" fill="#fff" opacity="0.7"/>` +
    `<path d="M40 70c10-8 26-8 34 0 6-5 18-4 22 3H34c0-1 2-2 6-3Z" fill="#fff" opacity="0.65"/>` +
    body + tree(58, g, p, 1) + tree(352, g, p, 0.8) + rect(0, g, 400, 26, p.ground) + rect(0, g, 400, 3, p.shade, 'opacity="0.6"') + '</svg>';
}

@Component({
  selector: 'app-building',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block overflow-hidden bg-sunken' },
  template: `
    @if (!failed()) {
      <img class="size-full object-cover" [src]="src()" alt="" loading="lazy" decoding="async" (error)="failed.set(true)" />
    } @else {
      <div class="h-full w-full" [innerHTML]="svg()"></div>
    }`,
})
export class Building {
  private readonly sanitizer = inject(DomSanitizer);
  readonly palette = input('sand');
  readonly styleName = input('block');
  readonly floors = input(4);
  /**
   * Photo choisie (ex. « villa-2 ») ; sinon une photo du style, stable pour un même `seed`.
   * « custom-<horodatage> » : photo importée par l’administrateur, servie par l’API ; `seed` est alors l’id de la résidence.
   */
  readonly photo = input<string | null | undefined>(null);
  readonly seed = input('');
  /** Aperçu local (data URL) d’une photo pas encore enregistrée. */
  readonly preview = input<string | null>(null);
  protected readonly failed = signal(false);
  protected readonly src = computed(() => {
    const preview = this.preview(), photo = this.photo();
    if (preview) return preview;
    if (photo?.startsWith('custom-') && this.seed()) return `${environment.apiUrl}/residence-photos/${this.seed()}?v=${photo.slice(7)}`;
    return 'photos/' + photoFor(photo, this.styleName(), this.seed()) + '.webp';
  });

  constructor() {
    // Une nouvelle photo a sa chance même si la précédente n’a pas pu être affichée.
    effect(() => { this.src(); this.failed.set(false); });
  }
  protected readonly svg = computed(() => this.sanitizer.bypassSecurityTrustHtml(buildingSvg(this.palette(), this.styleName(), this.floors())));
}
