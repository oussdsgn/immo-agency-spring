import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';
import { Avatar } from '../shared/avatar';
import { FullscreenToggle } from '../shared/fullscreen-toggle';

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
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo, Avatar, FullscreenToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-dvh lg:flex">
      <aside class="glass-sidebar">
        <div class="flex items-center justify-between gap-3 px-4 py-3 lg:block lg:px-5 lg:py-6">
          <a routerLink="/admin" class="block"><app-logo /></a>
          <p class="mt-2 hidden items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-xs font-bold tracking-wide text-canvas uppercase lg:inline-flex">
            <app-icon name="ShieldCheck" [size]="14" />Administration</p>
          <div class="flex items-center gap-1 lg:hidden">
            <app-fullscreen-toggle />
            <button type="button" class="btn-ghost" (click)="auth.logout()"><app-icon name="LogOut" [size]="16" />Quitter</button>
          </div>
        </div>
        <nav aria-label="Navigation administration" class="flex gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none] lg:mt-2 lg:flex-col lg:overflow-visible lg:pb-0">
          @for (n of nav; track n.to) {
            <a [routerLink]="n.to" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: n.exact }" class="nav-item">
              <app-icon [name]="n.icon" />{{ n.label }}
            </a>
          }
          <a routerLink="/agence" class="flex min-h-10 shrink-0 items-center gap-3 rounded-control border border-dashed border-line-strong px-3 text-sm font-semibold whitespace-nowrap text-ink-soft hover:bg-sunken lg:mt-4">
            <app-icon name="ArrowRight" />Espace agence</a>
        </nav>
        <div class="mt-auto hidden p-3 lg:block">
          <div class="rounded-card border border-line bg-canvas/60 p-3">
            <div class="flex items-center gap-3">
              <app-avatar [name]="auth.user()?.fullName ?? '?'" [size]="38" />
              <div class="min-w-0"><p class="truncate text-sm font-bold text-ink">{{ auth.user()?.fullName }}</p>
                <p class="text-xs text-muted">Administrateur</p></div>
            </div>
            <button type="button" class="mt-2 flex w-full items-center gap-2 rounded-control px-2 py-1.5 text-sm font-semibold text-ink-soft hover:bg-sunken hover:text-ink" (click)="auth.logout()">
              <app-icon name="LogOut" [size]="16" />Se déconnecter</button>
          </div>
        </div>
      </aside>
      <div class="min-w-0 flex-1">
        <div class="pointer-events-none sticky top-0 z-10 hidden justify-end px-8 pt-3.5 lg:flex">
          <div class="glass-bar pointer-events-auto flex items-center rounded-full p-1.5"><app-fullscreen-toggle /></div>
        </div>
        <main class="mx-auto w-full max-w-6xl min-w-0 animate-fade-up px-4 py-6 sm:px-6 lg:px-8"><router-outlet /></main>
      </div>
    </div>`,
})
export class AdminShell {
  protected readonly auth = inject(AuthService);
  protected readonly nav = NAV;
}
