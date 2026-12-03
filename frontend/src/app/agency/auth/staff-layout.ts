import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Logo } from '../../shared/logo';

@Component({
  selector: 'app-staff-layout',
  imports: [Logo, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="grid min-h-dvh place-items-center bg-sunken px-4 py-10">
      <div class="card w-full max-w-md p-6 sm:p-8">
        <a routerLink="/agence"><app-logo /></a>
        <p class="mt-2 text-xs font-semibold tracking-wide text-muted uppercase">{{ area() }}</p>
        <h1 class="page-title mt-6">{{ title() }}</h1>
        @if (subtitle()) { <p class="mt-1 text-sm text-muted">{{ subtitle() }}</p> }
        <div class="mt-6"><ng-content /></div>
      </div>
    </main>`,
})
export class StaffLayout {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly area = input('Espace agence');
}
