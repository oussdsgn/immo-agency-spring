import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { AuthService } from '../core/auth.service';
import { RouterLink } from '@angular/router';
import { AgencyReportSummaryDto } from '../core/models';
import { Icon } from '../shared/icon';
import { StatusBadge } from '../shared/status';
import { FR, fr, unitLabel } from './ui';

@Component({
  selector: 'app-report-row',
  imports: [RouterLink, StatusBadge, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let r = report();
    <a [routerLink]="['/agence/signalements', r.id]" class="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-sunken/60">
      <span class="min-w-0 flex-1 basis-60">
        <span class="flex items-center gap-2 text-xs text-muted">
          <span class="font-semibold" dir="ltr">{{ r.reference }}</span>
          @if (r.urgency === 'URGENT') { <span class="rounded-full bg-danger-soft px-2 font-bold text-danger-ink">Urgent</span> }
          @if (r.residentActivity && r.residentActivityAt) {
            <span class="inline-flex items-center gap-1 rounded-full bg-attention-soft px-2 font-bold text-attention-ink"><app-icon name="MessageSquare" [size]="12" />{{ activity[r.residentActivity] }}</span>
          }
        </span>
        <span class="mt-0.5 block truncate font-semibold text-ink">{{ r.title }}</span>
        <span class="block truncate text-xs text-muted">{{ category[r.category] }} · {{ unit(r) }} · {{ r.residentName }}{{ admin ? ' · ' + r.agencyName : '' }}</span>
      </span>
      <span class="flex items-center gap-3">
        @if (r.assigneeName) { <span class="hidden text-xs text-muted md:inline">{{ r.assigneeName }}</span> }
        <app-status [status]="r.status" />
        <span class="w-24 text-end text-xs text-muted">{{ rel(r.updatedAt) }}</span>
      </span>
    </a>`,
})
export class ReportRow {
  readonly report = input.required<AgencyReportSummaryDto>();
  /** L’administrateur voit toutes les agences : on précise laquelle gère le signalement. */
  protected readonly admin = inject(AuthService).isAdmin();
  protected readonly category = FR.category;
  protected readonly activity = FR.activity;
  protected readonly unit = unitLabel;
  protected readonly rel = fr.relative;
}
