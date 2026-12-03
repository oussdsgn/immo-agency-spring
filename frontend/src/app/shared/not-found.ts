import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/t.pipe';
import { Logo } from './logo';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, TPipe, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <app-logo />
      <h1 class="page-title">{{ 'errors.pageNotFound' | t }}</h1>
      <p class="text-muted">{{ 'errors.pageNotFoundBody' | t }}</p>
      <a routerLink="/" class="btn-primary">{{ 'confirmation.backHome' | t }}</a>
    </main>`,
})
export class NotFound {}
