import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, contentChild, signal } from '@angular/core';
import { TPipe } from '../core/i18n/t.pipe';
import { Icon } from './icon';

/**
 * Bouton « œil » pour afficher ou masquer le mot de passe saisi.
 * Usage : <app-password-reveal><input type="password" … /></app-password-reveal>
 */
@Component({
  selector: 'app-password-reveal',
  imports: [Icon, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block' },
  template: `
    <ng-content />
    <button type="button" class="absolute inset-y-0 end-0 grid w-11 place-items-center rounded-e-control text-muted hover:text-ink focus-visible:text-ink"
      [attr.aria-label]="(visible() ? 'auth.hidePassword' : 'auth.showPassword') | t" [attr.aria-pressed]="visible()"
      [attr.aria-controls]="input()?.nativeElement?.id || null" (click)="toggle()">
      <app-icon [name]="visible() ? 'EyeOff' : 'Eye'" [size]="18" />
    </button>`,
})
export class PasswordReveal {
  protected readonly input = contentChild<ElementRef<HTMLInputElement>>('pw');
  protected readonly visible = signal(false);

  constructor() {
    afterNextRender(() => this.input()?.nativeElement.classList.add('pe-11'));
  }

  toggle() {
    const el = this.input()?.nativeElement;
    if (!el) return;
    this.visible.update((v) => !v);
    el.type = this.visible() ? 'text' : 'password';
    el.focus();
  }
}
