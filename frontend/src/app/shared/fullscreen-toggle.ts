import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Icon } from './icon';

/**
 * Full-screen toggle for the staff dashboards (wall screens, presentations).
 * Hidden where the browser cannot go full screen (e.g. iPhone Safari, some in-app web views).
 * Esc or the browser's own controls also leave full screen; the icon follows either way.
 */
@Component({
  selector: 'app-fullscreen-toggle',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (supported) {
      <button type="button" class="grid size-10 place-items-center rounded-full border border-line bg-surface text-ink-soft hover:border-line-strong"
        [attr.aria-label]="active() ? 'Quitter le plein écran' : 'Plein écran'" [attr.title]="active() ? 'Quitter le plein écran (Échap)' : 'Plein écran'"
        [attr.aria-pressed]="active()" (click)="toggle()">
        <app-icon [name]="active() ? 'Minimize' : 'Maximize'" />
      </button>
    }`,
})
export class FullscreenToggle {
  private readonly doc = inject(DOCUMENT);
  protected readonly supported = !!this.doc.fullscreenEnabled;
  protected readonly active = signal(!!this.doc.fullscreenElement);

  constructor() {
    const sync = () => this.active.set(!!this.doc.fullscreenElement);
    this.doc.addEventListener('fullscreenchange', sync);
    inject(DestroyRef).onDestroy(() => this.doc.removeEventListener('fullscreenchange', sync));
  }

  protected toggle() {
    if (this.doc.fullscreenElement) this.doc.exitFullscreen().catch(() => {});
    else this.doc.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  }
}
