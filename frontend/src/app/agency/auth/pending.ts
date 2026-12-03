import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Icon } from '../../shared/icon';
import { StaffLayout } from './staff-layout';

/** Compte agence en attente de validation par un administrateur. */
@Component({
  selector: 'app-pending',
  imports: [StaffLayout, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-staff-layout title="Demande en attente">
      <p class="flex gap-3 rounded-card bg-progress-soft p-4 text-sm text-progress-ink"><app-icon name="Hourglass" />
        Votre compte ({{ auth.user()?.email }}) est créé. Un administrateur doit maintenant vous attribuer le rôle d’agent.</p>
      <div class="mt-5 flex flex-col gap-2">
        <button type="button" class="btn-secondary" [disabled]="busy()" (click)="check()"><app-icon name="RefreshCw" [size]="16" />Vérifier à nouveau</button>
        <button type="button" class="btn-ghost" (click)="auth.logout()">Se déconnecter</button>
      </div>
      <details class="mt-6 rounded-card border border-line p-4 text-sm">
        <summary class="cursor-pointer font-semibold text-ink">Première installation ?</summary>
        <p class="mt-2 text-muted">Si aucun administrateur n’existe encore, le premier compte agence peut devenir administrateur. Cette action n’est possible qu’une seule fois.</p>
        <button type="button" class="btn-primary mt-3" [disabled]="busy()" (click)="bootstrap()">Devenir administrateur</button>
        @if (message()) { <p class="mt-2 text-sm font-semibold text-ink-soft" role="status">{{ message() }}</p> }
      </details>
    </app-staff-layout>`,
})
export class Pending {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly busy = signal(false);
  protected readonly message = signal('');

  async check() {
    this.busy.set(true);
    try {
      await this.auth.refresh();
      if (this.auth.isStaff()) void this.router.navigateByUrl(this.auth.home());
      else this.message.set('Toujours en attente de validation.');
    } finally {
      this.busy.set(false);
    }
  }

  async bootstrap() {
    this.busy.set(true);
    try {
      if (await this.auth.bootstrapAdmin()) void this.router.navigateByUrl('/admin');
      else this.message.set('Un administrateur existe déjà : demandez-lui de valider votre compte.');
    } catch {
      this.message.set('Une erreur est survenue.');
    } finally {
      this.busy.set(false);
    }
  }
}
