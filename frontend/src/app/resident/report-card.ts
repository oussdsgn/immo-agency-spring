import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../core/i18n/i18n.service';
import { ReportSummaryDto } from '../core/models';
import { Icon } from '../shared/icon';
import { StatusBadge } from '../shared/status';

@Component({
  selector: 'app-report-card',
  imports: [RouterLink, StatusBadge, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let r = report();
    <a [routerLink]="['/signalements', r.id]" class="card flex items-start gap-3 p-4 transition-shadow hover:shadow-raised">
      <span class="grid size-10 shrink-0 place-items-center rounded-full"
        [class]="r.status === 'AWAITING_RESIDENT' ? 'bg-attention-soft text-attention-ink' : 'bg-sunken text-ink-soft'">
        <app-icon [name]="r.status === 'AWAITING_RESIDENT' ? 'MessageCircleQuestion' : 'Wrench'" />
      </span>
      <span class="min-w-0 flex-1">
        <span class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-semibold text-muted" dir="ltr">{{ r.reference }}</span>
          <app-status [status]="r.status" />
        </span>
        <span class="mt-1 block font-bold text-ink">{{ r.title }}</span>
        <span class="mt-0.5 block text-sm text-muted">{{ i18n.enumLabel('categories', r.category, '.name') }} · {{ r.residenceName }}, {{ i18n.t('properties.unit', { value: r.unitNumber }) }}</span>
        <span class="mt-1 block text-xs text-muted">{{ i18n.t('reports.updated', { relative: i18n.relative(r.updatedAt) }) }}</span>
      </span>
    </a>`,
})
export class ReportCard {
  protected readonly i18n = inject(I18n);
  readonly report = input.required<ReportSummaryDto>();
}
