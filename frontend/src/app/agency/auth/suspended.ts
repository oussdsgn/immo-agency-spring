import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Icon } from '../../shared/icon';
import { StaffLayout } from './staff-layout';

/** Agent dont l’agence a été suspendue par l’administrateur de la plateforme. */
@Component({
  selector: 'app-suspended',
  imports: [StaffLayout, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-staff-layout title="Accès suspendu">
      <p class="flex gap-3 rounded-card bg-danger-soft p-4 text-sm text-danger-ink" role="alert"><app-icon name="ShieldAlert" />
        <span>L’accès de votre agence{{ auth.user()?.agencyName ? ' (' + auth.user()?.agencyName + ')' : '' }} à IMMO Agency est suspendu.
          Contactez l’administrateur de la plateforme pour en connaître la raison et rétablir l’accès.</span></p>
      <div class="mt-5 flex flex-col gap-2">
        <button type="button" class="btn-secondary" [disabled]="busy()" (click)="check()"><app-icon name="RefreshCw" [size]="16" />Vérifier à nouveau</button>
        <button type="button" class="btn-ghost" (click)="auth.logout()">Se déconnecter</button>
      </div>
      @if (message()) { <p class="mt-3 text-sm font-semibold text-ink-soft" role="status">{{ message() }}</p> }
    </app-staff-layout>`,
})
export class Suspended {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly busy = signal(false);
  protected readonly message = signal('');

  async check() {
    this.busy.set(true);
    try {
      await this.auth.refresh();
      if (this.auth.user()?.agencyActive !== false) void this.router.navigateByUrl(this.auth.home());
      else this.message.set('L’accès est toujours suspendu.');
    } finally {
      this.busy.set(false);
    }
  }
}
