import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';

const NAV = [
  { to: '/admin', label: 'Vue d’ensemble', icon: 'LayoutDashboard', exact: true },
  { to: '/admin/agences', label: 'Agences', icon: 'Landmark', exact: false },
  { to: '/admin/comptes', label: 'Comptes', icon: 'Users', exact: false },
  { to: '/admin/immeubles', label: 'Immeubles', icon: 'Building2', exact: false },
  { to: '/admin/import-export', label: 'Import / export', icon: 'FileSpreadsheet', exact: false },
];

/** Espace administration : séparé de l’espace agence (/agence), réservé au rôle ADMIN. */
@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-dvh lg:flex">
      <aside class="sticky top-0 z-20 flex shrink-0 flex-col border-b border-line bg-surface lg:h-dvh lg:w-64 lg:border-e lg:border-b-0">
        <div class="flex items-center justify-between gap-3 px-4 py-3 lg:block lg:px-5 lg:py-6">
          <a routerLink="/admin" class="block"><app-logo /></a>
          <p class="mt-2 hidden items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-xs font-bold tracking-wide text-canvas uppercase lg:inline-flex">
            <app-icon name="ShieldCheck" [size]="14" />Administration</p>
          <button type="button" class="btn-ghost lg:hidden" (click)="auth.logout()"><app-icon name="LogOut" [size]="16" />Quitter</button>
        </div>
        <nav aria-label="Navigation administration" class="flex gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none] lg:mt-2 lg:flex-col lg:overflow-visible lg:pb-0">
          @for (n of nav; track n.to) {
            <a [routerLink]="n.to" routerLinkActive="bg-ink! text-canvas!" [routerLinkActiveOptions]="{ exact: n.exact }"
              class="flex min-h-10 shrink-0 items-center gap-3 rounded-control px-3 text-sm font-semibold whitespace-nowrap text-ink-soft transition-colors hover:bg-sunken">
              <app-icon [name]="n.icon" />{{ n.label }}
            </a>
          }
          <a routerLink="/agence" class="flex min-h-10 shrink-0 items-center gap-3 rounded-control border border-dashed border-line-strong px-3 text-sm font-semibold whitespace-nowrap text-ink-soft hover:bg-sunken lg:mt-4">
            <app-icon name="ArrowRight" />Espace agence</a>
        </nav>
        <div class="mt-auto hidden border-t border-line p-4 lg:block">
          <p class="truncate text-sm font-bold text-ink">{{ auth.user()?.fullName }}</p>
          <p class="text-xs text-muted">Administrateur</p>
          <button type="button" class="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-ink-soft hover:text-ink" (click)="auth.logout()">
            <app-icon name="LogOut" [size]="16" />Se déconnecter</button>
        </div>
      </aside>
      <main class="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8"><router-outlet /></main>
    </div>`,
})
export class AdminShell {
  protected readonly auth = inject(AuthService);
  protected readonly nav = NAV;
}
