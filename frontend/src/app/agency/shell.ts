import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { I18n } from '../core/i18n/i18n.service';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';
import { Avatar } from '../shared/avatar';
import { FullscreenToggle } from '../shared/fullscreen-toggle';
import { ALERT_LABEL, AgencyAlerts } from './alerts';
import { fr } from './ui';

/** Travail quotidien de l’agence ; la gestion des comptes et de la structure est dans /admin. */
const NAV = [
  { to: '/agence', label: 'Vue d’ensemble', icon: 'LayoutDashboard', exact: true },
  { to: '/agence/signalements', label: 'Signalements', icon: 'ClipboardList', exact: false },
  { to: '/agence/interventions', label: 'Interventions', icon: 'CalendarClock', exact: false },
  { to: '/agence/immeubles', label: 'Immeubles', icon: 'Building2', exact: false },
  { to: '/agence/techniciens', label: 'Techniciens', icon: 'HardHat', exact: false },
  { to: '/agence/annonces', label: 'Annonces', icon: 'Megaphone', exact: false },
  { to: '/agence/demandes', label: 'Demandes', icon: 'Inbox', exact: false },
];

@Component({
  selector: 'app-agency-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgTemplateOutlet, Icon, Logo, Avatar, FullscreenToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-dvh lg:flex">
      <aside class="glass-sidebar">
        <div class="flex items-center justify-between gap-3 px-4 py-3 lg:block lg:px-5 lg:py-6">
          <a routerLink="/agence" class="block"><app-logo /></a>
          <p class="hidden text-xs font-semibold tracking-wide text-muted uppercase lg:mt-2 lg:block">{{ auth.user()?.agencyName ?? 'Espace agence' }}</p>
          <div class="lg:hidden"><ng-container *ngTemplateOutlet="actions" /></div>
        </div>
        <nav aria-label="Navigation principale" class="flex gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none] lg:mt-2 lg:flex-col lg:overflow-visible lg:pb-0">
          @for (n of nav(); track n.to) {
            <a [routerLink]="n.to" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: n.exact }" class="nav-item lg:py-2 lg:leading-snug lg:whitespace-normal">
              <app-icon [name]="n.icon" />{{ n.label }}
            </a>
          }
        </nav>
        @if (auth.isAdmin()) {
          <div class="px-3 pb-2 lg:mt-4">
            <a routerLink="/admin" class="flex min-h-10 items-center gap-3 rounded-control border border-dashed border-line-strong px-3 text-sm font-semibold text-ink-soft hover:bg-sunken">
              <app-icon name="ShieldCheck" />Administration</a>
          </div>
        }
        <div class="mt-auto hidden p-3 lg:block">
          <div class="rounded-card border border-line bg-canvas/60 p-3">
            <div class="flex items-center gap-3">
              <app-avatar [name]="auth.user()?.fullName ?? '?'" [size]="38" />
              <div class="min-w-0"><p class="truncate text-sm font-bold text-ink">{{ auth.user()?.fullName }}</p>
                <p class="truncate text-xs text-muted">{{ auth.isAdmin() ? 'Administrateur · toutes les agences' : 'Agent' }}</p></div>
            </div>
            @if (auth.user()?.agencyName; as ag) {
              <p class="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-ink"><app-icon name="Landmark" [size]="12" />{{ ag }}</p>
            }
            <button type="button" class="mt-2 flex w-full items-center gap-2 rounded-control px-2 py-1.5 text-sm font-semibold text-ink-soft hover:bg-sunken hover:text-ink" (click)="signOut()">
              <app-icon name="LogOut" [size]="16" />Se déconnecter</button>
          </div>
        </div>
      </aside>
      <div class="min-w-0 flex-1">
        <div class="pointer-events-none sticky top-0 z-10 hidden justify-end px-8 pt-3.5 lg:flex">
          <div class="glass-bar pointer-events-auto flex items-center rounded-full px-2 py-1.5"><ng-container *ngTemplateOutlet="actions" /></div>
        </div>
        <main class="mx-auto w-full max-w-7xl animate-fade-up px-4 py-6 sm:px-6 lg:px-8"><router-outlet /></main>
      </div>
    </div>

    <ng-template #actions>
      <div class="flex items-center gap-2">
        <span class="hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex" title="État de la connexion temps réel"
          [class]="alerts.link() === 'live' ? 'bg-success-soft text-success-ink' : alerts.link() === 'offline' ? 'bg-danger-soft text-danger-ink' : 'bg-sunken text-muted'">
          <span class="size-2 rounded-full bg-current" [class.animate-pulse]="alerts.link() === 'live'"></span>
          {{ alerts.link() === 'live' ? 'En direct' : alerts.link() === 'offline' ? 'Hors ligne' : 'Connexion…' }}
        </span>
        <button type="button" class="grid size-10 place-items-center rounded-full border border-line bg-surface text-ink-soft hover:border-line-strong"
          [attr.aria-label]="alerts.sound() ? 'Couper le son des alertes' : 'Activer le son des alertes'" [attr.aria-pressed]="alerts.sound()" (click)="alerts.setSound(!alerts.sound())">
          <app-icon [name]="alerts.sound() ? 'Volume2' : 'VolumeX'" />
        </button>
        <div class="relative" data-bell>
          <button type="button" class="relative grid size-10 place-items-center rounded-full border border-line bg-surface text-ink-soft hover:border-line-strong"
            [attr.aria-label]="'Alertes' + (alerts.unread() ? ' (' + alerts.unread() + ' non lues)' : '')" [attr.aria-expanded]="open()" (click)="open.set(!open())">
            <app-icon name="Bell" />
            @if (alerts.unread() > 0) {
              <span class="absolute -end-0.5 -top-0.5 grid min-w-4.5 place-items-center rounded-full bg-brand px-1 text-2xs leading-4.5 font-bold text-white ring-2 ring-canvas">{{ alerts.unread() > 9 ? '9+' : alerts.unread() }}</span>
            }
          </button>
          @if (open()) {
            <div class="absolute end-0 top-12 z-30 w-[min(22rem,calc(100vw-2rem))] glass-bar rounded-card">
              <div class="flex items-center justify-between border-b border-line px-4 py-3">
                <p class="text-sm font-bold text-ink">Alertes de la session</p>
                @if (alerts.unread() > 0) { <button type="button" class="text-xs link" (click)="alerts.markAllRead()">Tout marquer comme lu</button> }
              </div>
              <ul class="max-h-96 divide-y divide-line overflow-y-auto">
                @for (a of alerts.alerts(); track a.id) {
                  <li><a [routerLink]="['/agence/signalements', a.reportId]" (click)="alerts.markRead(a.id); open.set(false)" class="flex gap-3 px-4 py-3 hover:bg-sunken/60" [class.bg-brand-soft]="!a.read">
                    <app-icon [name]="icon(a.kind)" [class]="a.urgent ? 'text-danger-ink' : 'text-brand-ink'" />
                    <span class="min-w-0 flex-1"><span class="block text-xs font-semibold text-muted">{{ label(a.kind) }} · {{ rel(a.at) }}</span>
                      <span class="block truncate text-sm font-semibold text-ink">{{ a.reference }} — {{ a.title }}</span></span></a></li>
                } @empty {
                  <li class="p-4 text-sm text-muted">Aucune alerte depuis l’ouverture de la page.</li>
                }
              </ul>
              @if (alerts.permission() === 'default') {
                <button type="button" class="w-full border-t border-line px-4 py-3 text-start text-xs font-semibold text-brand-ink hover:bg-sunken" (click)="alerts.enableBrowserNotifications()">
                  Recevoir aussi les alertes quand l’onglet est en arrière-plan</button>
              }
            </div>
          }
        </div>
        <app-fullscreen-toggle />
      </div>
    </ng-template>

    <div class="pointer-events-none fixed end-4 bottom-4 z-40 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
      @for (a of alerts.toasts(); track a.id) {
        <a [routerLink]="['/agence/signalements', a.reportId]" (click)="alerts.dismissToast(a.id); alerts.markRead(a.id)"
          class="glass-bar pointer-events-auto animate-fade-up rounded-card p-4" [class]="a.urgent ? 'border-danger-ink/40' : 'border-line'">
          <p class="flex items-center gap-2 text-xs font-bold" [class]="a.urgent ? 'text-danger-ink' : 'text-brand-ink'">
            <app-icon [name]="icon(a.kind)" [size]="16" />{{ label(a.kind) }}{{ a.urgent ? ' · URGENT' : '' }}{{ a.rating ? ' · ' + a.rating + '/5' : '' }}</p>
          <p class="mt-1 text-sm font-semibold text-ink">{{ a.reference }} — {{ a.title }}</p>
        </a>
      }
    </div>`,
})
export class AgencyShell implements OnInit {
  protected readonly auth = inject(AuthService);
  protected readonly alerts = inject(AgencyAlerts);
  private readonly i18n = inject(I18n);
  protected readonly open = signal(false);
  protected readonly nav = computed(() => NAV);
  protected readonly rel = fr.relative;

  ngOnInit() {
    this.i18n.locale.set('fr'); // l’espace agence est en français
    this.alerts.start();
  }

  @HostListener('document:mousedown', ['$event'])
  close(e: MouseEvent) {
    if (this.open() && !(e.target as HTMLElement).closest('[data-bell]')) this.open.set(false);
  }

  label(k: keyof typeof ALERT_LABEL) { return ALERT_LABEL[k]; }
  icon(k: string) { return k === 'new_report' ? 'Inbox' : k === 'feedback' ? 'Star' : k === 'reopened' ? 'RotateCcw' : 'MessageSquare'; }

  signOut() {
    this.alerts.stop();
    this.auth.logout();
  }
}
