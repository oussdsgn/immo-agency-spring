import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n } from '../core/i18n/i18n.service';
import { Icon } from './icon';

@Component({
  selector: 'app-lang-switch',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-sm font-semibold text-ink-soft hover:border-line-strong"
      (click)="i18n.toggle()" [attr.aria-label]="i18n.t('language.switchTo', { lang: other() })">
      <app-icon name="Languages" [size]="16" />
      <span [attr.lang]="i18n.locale() === 'fr' ? 'ar' : 'fr'">{{ other() }}</span>
    </button>`,
})
export class LangSwitch {
  protected readonly i18n = inject(I18n);
  protected other() { return this.i18n.locale() === 'fr' ? 'العربية' : 'Français'; }
}
