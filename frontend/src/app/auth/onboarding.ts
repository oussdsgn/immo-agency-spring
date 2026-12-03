import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { markOnboarded } from '../core/guards';
import { I18n } from '../core/i18n/i18n.service';
import { TPipe } from '../core/i18n/t.pipe';
import { Building } from '../shared/building';
import { Icon } from '../shared/icon';
import { LangSwitch } from '../shared/lang-switch';
import { Logo } from '../shared/logo';

const SLIDES = [
  { key: 'welcome', icon: 'House', palette: 'sand', style: 'block' },
  { key: 'report', icon: 'Camera', palette: 'terracotta', style: 'tower' },
  { key: 'track', icon: 'ListChecks', palette: 'stone', style: 'terrace' },
  { key: 'informed', icon: 'Megaphone', palette: 'olive', style: 'villa' },
];

@Component({
  selector: 'app-onboarding',
  imports: [TPipe, Building, Icon, Logo, LangSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),1.25rem)] pb-8" [attr.aria-label]="'onboarding.label' | t">
      <div class="flex items-center justify-between">
        <app-logo />
        <div class="flex items-center gap-2">
          <app-lang-switch />
          @if (index() < slides.length - 1) { <button type="button" class="btn-ghost" (click)="finish()">{{ 'onboarding.skip' | t }}</button> }
        </div>
      </div>
      @let s = slides[index()];
      <div class="mt-8 flex flex-1 flex-col animate-fade-up" aria-live="polite">
        <div class="relative aspect-[4/3] overflow-hidden rounded-sheet">
          <app-building class="absolute inset-0" [palette]="s.palette" [styleName]="s.style" [floors]="5" />
          <span class="absolute start-4 bottom-4 grid size-12 place-items-center rounded-full bg-surface text-brand shadow-raised"><app-icon [name]="s.icon" [size]="22" /></span>
        </div>
        <p class="mt-6 text-xs font-semibold text-muted">{{ 'onboarding.slideOf' | t: { current: index() + 1, total: slides.length } }}</p>
        <h1 class="mt-2 text-2xl font-extrabold tracking-tight text-ink">{{ 'onboarding.slides.' + s.key + '.title' | t }}</h1>
        <p class="mt-3 text-ink-soft">{{ 'onboarding.slides.' + s.key + '.body' | t }}</p>
      </div>
      <div class="mt-8 flex items-center justify-between gap-3">
        <div class="flex gap-1.5">
          @for (x of slides; track x.key; let i = $index) {
            <button type="button" class="h-2 rounded-full transition-all" [class]="i === index() ? 'w-6 bg-brand' : 'w-2 bg-line-strong'"
              [attr.aria-label]="i18n.t('onboarding.goTo', { number: i + 1 })" [attr.aria-current]="i === index()" (click)="index.set(i)"></button>
          }
        </div>
        <div class="flex gap-2">
          @if (index() > 0) { <button type="button" class="btn-secondary" (click)="index.set(index() - 1)">{{ 'onboarding.previous' | t }}</button> }
          @if (index() < slides.length - 1) {
            <button type="button" class="btn-primary" (click)="index.set(index() + 1)">{{ 'onboarding.next' | t }}</button>
          } @else {
            <button type="button" class="btn-primary" (click)="finish()">{{ 'onboarding.start' | t }}</button>
          }
        </div>
      </div>
    </main>`,
})
export class Onboarding {
  protected readonly i18n = inject(I18n);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  protected readonly slides = SLIDES;
  protected readonly index = signal(0);
  finish() {
    markOnboarded();
    void this.router.navigateByUrl(this.auth.user() ? this.auth.home() : '/connexion');
  }
}
