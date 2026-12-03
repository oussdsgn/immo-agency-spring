import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18n } from '../core/i18n/i18n.service';
import { ReportStatus, Urgency } from '../core/models';

const TONES: Record<ReportStatus, string> = {
  SUBMITTED: 'bg-neutral-soft text-neutral-ink',
  UNDER_REVIEW: 'bg-info-soft text-info-ink',
  IN_PROGRESS: 'bg-progress-soft text-progress-ink',
  AWAITING_RESIDENT: 'bg-attention-soft text-attention-ink',
  RESOLVED: 'bg-success-soft text-success-ink',
  CLOSED: 'bg-neutral-soft text-neutral-ink',
  REJECTED: 'bg-danger-soft text-danger-ink',
};

@Component({
  selector: 'app-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap" [class]="tone()">
    <span class="size-1.5 rounded-full bg-current"></span>{{ i18n.enumLabel('status', status()) }}</span>`,
})
export class StatusBadge {
  protected readonly i18n = inject(I18n);
  readonly status = input.required<ReportStatus>();
  protected readonly tone = computed(() => TONES[this.status()]);
}

@Component({
  selector: 'app-urgency',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="inline-flex rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap"
    [class]="level() === 'URGENT' ? 'bg-danger-soft text-danger-ink' : level() === 'NORMAL' ? 'bg-sunken text-ink-soft' : 'bg-neutral-soft text-neutral-ink'">
    {{ i18n.t('urgency.' + level().toLowerCase()) }}</span>`,
})
export class UrgencyBadge {
  protected readonly i18n = inject(I18n);
  readonly level = input.required<Urgency>();
}
