import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Building } from '../shared/building';
import { LangSwitch } from '../shared/lang-switch';
import { Logo } from '../shared/logo';

/** Mise en page commune aux écrans de connexion. */
@Component({
  selector: 'app-auth-layout',
  imports: [Logo, LangSwitch, Building, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-dvh lg:grid lg:grid-cols-2">
      <div class="relative hidden overflow-hidden bg-sunken lg:block">
        <app-building class="absolute inset-0" palette="sand" styleName="block" [floors]="6" />
      </div>
      <main class="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),1.25rem)] pb-10">
        <div class="flex justify-end"><app-lang-switch /></div>
        <div class="flex flex-1 items-center justify-center py-8">
          <a [routerLink]="homeLink()" class="rounded-tile"><app-logo [stacked]="true" /></a>
        </div>
        <div>
          <h1 class="page-title">{{ title() }}</h1>
          @if (subtitle()) { <p class="mt-2 text-muted">{{ subtitle() }}</p> }
          <div class="mt-7"><ng-content /></div>
        </div>
      </main>
    </div>`,
})
export class AuthLayout {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly homeLink = input('/connexion');
}
