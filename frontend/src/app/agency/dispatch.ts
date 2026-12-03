import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Loader } from '../core/load';
import { AgencyReportSummaryDto, TechnicianDto, isOpen } from '../core/models';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { AgencyAlerts } from './alerts';
import { ReportRow } from './report-row';
import { FR, PageHeader, fr, unitLabel } from './ui';

/** File des signalements à planifier et planning par technicien. */
@Component({
  selector: 'app-dispatch',
  imports: [RouterLink, Icon, Loading, ReportRow, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Interventions" subtitle="Planification des techniciens" />
    @if (!list.data()) {
      <app-loading [count]="3" />
    } @else {
      <div class="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section class="min-w-0" aria-labelledby="q">
          <h2 id="q" class="section-title mb-3">À planifier ({{ queue().length }})</h2>
          <div class="card overflow-hidden"><ul class="divide-y divide-line">
            @for (r of queue(); track r.id) { <li><app-report-row [report]="r" /></li> }
            @empty { <li class="p-6 text-center text-sm text-muted">File vide : chaque signalement ouvert a un technicien.</li> }
          </ul></div>
        </section>
        <section class="min-w-0" aria-labelledby="plan">
          <h2 id="plan" class="section-title mb-3">Planning par technicien</h2>
          <div class="space-y-3">
            @for (t of techs(); track t.id) {
              <div class="card overflow-hidden">
                <div class="flex items-center gap-3 border-b border-line bg-sunken/50 px-4 py-3">
                  <span class="grid size-9 place-items-center rounded-full bg-surface text-brand-ink"><app-icon name="HardHat" [size]="16" /></span>
                  <div class="min-w-0 flex-1"><p class="truncate font-bold text-ink">{{ t.name }}</p><p class="truncate text-xs text-muted">{{ cat[t.trade.toUpperCase()] }}{{ t.company ? ' · ' + t.company : '' }}{{ auth.isAdmin() ? ' · ' + t.agencyName : '' }}</p></div>
                  @if (t.phone) { <a [href]="'tel:' + t.phone" class="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-surface" [attr.aria-label]="'Appeler ' + t.name"><app-icon name="Phone" [size]="16" /></a> }
                </div>
                <ul class="divide-y divide-line">
                  @for (r of jobsOf(t.id); track r.id) {
                    <li><a [routerLink]="['/agence/signalements', r.id]" class="flex items-center gap-3 px-4 py-2.5 hover:bg-sunken/60">
                      <span class="w-28 shrink-0 text-xs font-bold text-ink tabular-nums">{{ r.scheduledAt ? dt(r.scheduledAt) : 'Sans date' }}</span>
                      <span class="min-w-0 flex-1"><span class="block truncate text-sm font-semibold text-ink">{{ r.title }}</span>
                        <span class="block truncate text-xs text-muted">{{ unit(r) }}</span></span></a></li>
                  } @empty { <li class="px-4 py-3 text-sm text-muted">Aucune intervention en cours.</li> }
                </ul>
              </div>
            } @empty {
              <p class="card p-6 text-center text-sm text-muted">Aucun technicien. <a routerLink="/agence/techniciens" class="font-semibold text-brand-ink underline">Ajoutez vos techniciens</a> pour pouvoir planifier.</p>
            }
          </div>
        </section>
      </div>
    }`,
})
export class Dispatch implements OnInit {
  private readonly api = inject(Api);
  private readonly alerts = inject(AgencyAlerts);
  protected readonly list = new Loader(() => this.api.agencyReports());
  protected readonly auth = inject(AuthService);
  protected readonly techs = signal<TechnicianDto[]>([]);
  protected readonly cat = FR.category;
  protected readonly dt = fr.dateTime;
  protected readonly unit = unitLabel;
  private readonly open = computed(() => (this.list.data() ?? []).filter((r) => isOpen(r.status)));
  protected readonly queue = computed(() => this.open().filter((r) => !r.assigneeId)
    .sort((a, b) => Number(b.urgency === 'URGENT') - Number(a.urgency === 'URGENT') || a.createdAt.localeCompare(b.createdAt)));
  protected jobsOf(id: string): AgencyReportSummaryDto[] {
    return this.open().filter((r) => r.assigneeId === id).sort((a, b) => (a.scheduledAt ?? '9').localeCompare(b.scheduledAt ?? '9'));
  }
  constructor() { effect(() => { if (this.alerts.tick()) void this.list.load(true); }); }
  ngOnInit() {
    void this.list.load();
    void this.api.technicians().then((t) => this.techs.set(t)).catch(() => undefined);
  }
}
