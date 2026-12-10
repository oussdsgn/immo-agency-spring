import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { TPipe } from '../core/i18n/t.pipe';
import { Icon } from '../shared/icon';
import { LangSwitch } from '../shared/lang-switch';
import { Logo } from '../shared/logo';
import { ResidentStore } from './store';

const PRIMARY = [
  { to: '/', label: 'nav.home', icon: 'House', exact: true },
  { to: '/biens', label: 'nav.properties', icon: 'Building2', exact: false },
  { to: '/signalements', label: 'nav.reports', icon: 'ClipboardList', exact: false },
  { to: '/acquerir', label: 'nav.acquire', icon: 'KeyRound', exact: false },
  { to: '/profil', label: 'nav.profile', icon: 'UserRound', exact: false },
];

@Component({
  selector: 'app-resident-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TPipe, Icon, Logo, LangSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-dvh lg:flex">
      <a href="#main" class="sr-only z-50 rounded-control bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:start-4 focus:top-4">{{ 'nav.skipToContent' | t }}</a>

      <aside class="glass-bar sticky top-3.5 m-3.5 hidden h-[calc(100dvh-1.75rem)] w-68 shrink-0 flex-col rounded-[1.75rem] px-4 py-6 lg:flex">
        <a routerLink="/" class="px-2"><app-logo /></a>
        <p class="mt-2 px-2 text-xs text-muted">{{ 'common.tagline' | t }}</p>
        <nav [attr.aria-label]="'nav.main' | t" class="mt-8 flex flex-col gap-1">
          @for (item of primary; track item.to) {
            <a [routerLink]="item.to" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: item.exact }" class="nav-item min-h-11">
              <app-icon [name]="item.icon" />{{ item.label | t }}
            </a>
          }
          <div class="my-3 h-px bg-line"></div>
          <a routerLink="/notifications" routerLinkActive="bg-brand-soft text-brand-ink"
            class="flex min-h-11 items-center gap-3 rounded-control px-3 text-sm font-semibold text-ink-soft hover:bg-sunken">
            <app-icon name="Bell" />{{ 'nav.notifications' | t }}
            @if (store.unread() > 0) { <span class="ms-auto rounded-full bg-brand px-2 text-xs leading-5 font-bold text-white">{{ store.unread() }}</span> }
          </a>
          <a routerLink="/urgences" routerLinkActive="bg-brand-soft text-brand-ink"
            class="flex min-h-11 items-center gap-3 rounded-control px-3 text-sm font-semibold text-danger-ink hover:bg-danger-soft">
            <app-icon name="Siren" />{{ 'nav.emergency' | t }}
          </a>
        </nav>
        <div class="mt-auto px-1"><app-lang-switch /></div>
      </aside>

      <div class="min-w-0 flex-1">
        <div class="sticky top-0 z-30 px-2.5 pt-[calc(env(safe-area-inset-top)+0.625rem)] lg:hidden"><header class="glass-bar rounded-[1.375rem]">
          <div class="mx-auto flex h-15 max-w-2xl items-center justify-between gap-2 px-4">
            <a routerLink="/" [attr.aria-label]="'nav.home' | t"><app-logo /></a>
            <div class="flex items-center gap-2">
              <a routerLink="/urgences" class="grid size-10 place-items-center rounded-full border border-danger-soft bg-surface text-danger-ink" [attr.aria-label]="'nav.emergency' | t"><app-icon name="Siren" /></a>
              <app-lang-switch />
              <a routerLink="/notifications" class="relative grid size-10 place-items-center rounded-full border border-line bg-surface text-ink-soft"
                [attr.aria-label]="('nav.notifications' | t) + (store.unread() ? ' (' + store.unread() + ')' : '')">
                <app-icon name="Bell" />
                @if (store.unread() > 0) {
                  <span class="absolute -end-0.5 -top-0.5 grid min-w-4.5 place-items-center rounded-full bg-brand px-1 text-2xs leading-4.5 font-bold text-white ring-2 ring-canvas">{{ store.unread() > 9 ? '9+' : store.unread() }}</span>
                }
              </a>
            </div>
          </div>
        </header></div>
        <main id="main" tabindex="-1" class="mx-auto w-full max-w-2xl px-4 pt-5 outline-none sm:px-6 lg:max-w-4xl lg:px-10 lg:pt-10 lg:pb-12" [class]="focus() ? 'pb-10' : 'pb-28'">
          <router-outlet />
        </main>
      </div>

      @if (!focus()) {
        <nav [attr.aria-label]="'nav.main' | t" class="glass-bar fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-30 rounded-[1.75rem] lg:hidden">
          <ul class="mx-auto grid max-w-2xl grid-cols-5">
            @for (item of primary; track item.to) {
              <li>
                <a [routerLink]="item.to" routerLinkActive="text-brand! [&_.pill]:bg-white [&_.pill]:shadow-[inset_0_1px_0_#fff,0_4px_12px_-4px_rgb(226_98_43/0.45),0_0_0_1px_rgb(226_98_43/0.18)]" [routerLinkActiveOptions]="{ exact: item.exact }"
                  class="flex min-h-16 flex-col items-center justify-center gap-1 px-0.5 text-2xs font-semibold tracking-tight text-muted">
                  <span class="pill grid h-7 w-12 place-items-center rounded-full transition-[background-color,box-shadow] duration-200"><app-icon [name]="item.icon" [size]="20" /></span>
                  <span class="max-w-full truncate">{{ item.label | t }}</span>
                </a>
              </li>
            }
          </ul>
        </nav>
      }
    </div>`,
})
export class ResidentShell implements OnInit, OnDestroy {
  protected readonly store = inject(ResidentStore);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly primary = PRIMARY;
  private readonly url = toSignal(this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map(() => this.router.url)), { initialValue: this.router.url });
  /** Pendant la saisie d’un signalement, la barre du bas est masquée. */
  protected readonly focus = computed(() => this.url().startsWith('/signaler'));

  ngOnInit() { this.store.start(); }
  ngOnDestroy() { if (!this.auth.user()) this.store.stop(); }
}
