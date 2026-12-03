import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Api } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { problem } from '../core/http';
import { Loader } from '../core/load';
import { Role, StaffDto } from '../core/models';
import { Loading } from '../shared/states';
import { Toasts } from '../shared/toast';
import { PageHeader, fr } from './ui';

const ROLE: Record<string, string> = { PENDING_STAFF: 'En attente', AGENT: 'Agent', ADMIN: 'Administrateur' };

@Component({
  selector: 'app-team',
  imports: [Loading, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Équipe" subtitle="Validez les demandes d’accès et gérez les rôles" />
    <div class="card mb-6 flex flex-wrap items-center justify-between gap-3 p-4">
      <p class="text-sm text-ink-soft">Données de démonstration : résidences, logements (codes BAHIA12A…), techniciens, annonces et biens.</p>
      <button type="button" class="btn-secondary" (click)="demo()">Charger les données de démonstration</button>
    </div>
    @if (!list.data()) { <app-loading /> } @else {
      <div class="card overflow-hidden"><ul class="divide-y divide-line">
        @for (m of list.data(); track m.id) {
          <li class="flex flex-wrap items-center gap-3 px-4 py-3">
            <span class="min-w-0 flex-1"><span class="block font-semibold text-ink">{{ m.fullName }}{{ m.id === auth.user()?.id ? ' (vous)' : '' }}</span>
              <span class="block text-xs text-muted">{{ m.email }} · depuis le {{ date(m.createdAt) }}</span></span>
            <span class="rounded-full px-2.5 py-0.5 text-xs font-bold" [class]="m.role === 'PENDING_STAFF' ? 'bg-progress-soft text-progress-ink' : m.role === 'ADMIN' ? 'bg-brand-soft text-brand-ink' : 'bg-sunken text-ink-soft'">{{ role[m.role] }}</span>
            @if (m.id !== auth.user()?.id) {
              <select class="input w-auto min-h-9 py-1.5 text-sm" [value]="m.role" (change)="setRole(m, $any($event.target).value)" [attr.aria-label]="'Rôle de ' + m.fullName">
                <option value="PENDING_STAFF">En attente</option><option value="AGENT">Agent</option><option value="ADMIN">Administrateur</option>
              </select>
            }
          </li>
        }
      </ul></div>
    }`,
})
export class Team implements OnInit {
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  protected readonly auth = inject(AuthService);
  protected readonly list = new Loader(() => this.api.team());
  protected readonly role = ROLE;
  protected readonly date = fr.date;
  ngOnInit() { void this.list.load(); }
  async setRole(m: StaffDto, role: Role) {
    try { await this.api.setRole(m.id, role); this.toasts.show('Rôle mis à jour'); }
    catch (e) { this.toasts.error(problem(e).detail ?? 'Modification impossible.'); }
    await this.list.load(true);
  }
  async demo() {
    try { await this.api.loadDemoData(); this.toasts.show('Données de démonstration chargées'); }
    catch { this.toasts.error('Chargement impossible.'); }
  }
}
