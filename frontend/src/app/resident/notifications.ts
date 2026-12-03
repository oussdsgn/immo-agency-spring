import { ChangeDetectionStrategy, Component, OnInit, effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Api } from '../core/api.service';
import { I18n } from '../core/i18n/i18n.service';
import { TPipe } from '../core/i18n/t.pipe';
import { Loader } from '../core/load';
import { AnnouncementDto, NotificationDto, ReportSummaryDto } from '../core/models';
import { Icon } from '../shared/icon';
import { EmptyState, ErrorState, Loading } from '../shared/states';
import { ResidentStore } from './store';

const ICON: Record<string, string> = {
  REPORT_SUBMITTED: 'ClipboardCheck', REPORT_STATUS_CHANGED: 'RefreshCw', INFO_REQUESTED: 'MessageCircleQuestion',
  REPORT_RESOLVED: 'CircleCheck', AGENCY_MESSAGE: 'MessageSquare', INTERVENTION_SCHEDULED: 'CalendarClock', ANNOUNCEMENT: 'Megaphone',
};

@Component({
  selector: 'app-notifications',
  imports: [TPipe, Icon, EmptyState, ErrorState, Loading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h1 class="page-title">{{ 'notifications.title' | t }}</h1>
      @if (store.unread() > 0) { <button type="button" class="btn-ghost" (click)="readAll()">{{ 'notifications.markAllRead' | t }}</button> }
    </div>
    <div class="mt-5 flex flex-col gap-2">
      @if (list.error()) {
        <app-error [message]="list.error()! | t" [retryLabel]="'common.retry' | t" (retry)="list.load()" />
      } @else if (!list.data()) {
        <app-loading />
      } @else {
        @for (n of list.data(); track n.id) {
          <button type="button" class="card flex items-start gap-3 p-4 text-start hover:shadow-raised" [class.border-brand]="!n.read" (click)="open(n)">
            <span class="grid size-10 shrink-0 place-items-center rounded-full" [class]="n.read ? 'bg-sunken text-muted' : 'bg-brand-soft text-brand-ink'"><app-icon [name]="icon(n)" /></span>
            <span class="min-w-0 flex-1">
              <span class="block text-sm" [class]="n.read ? 'text-ink-soft' : 'font-semibold text-ink'">{{ text(n) }}</span>
              <span class="mt-0.5 block text-xs text-muted">{{ i18n.relative(n.at) }}@if (!n.read) { · <span class="font-bold text-brand-ink">{{ 'notifications.unread' | t }}</span> }</span>
            </span>
          </button>
        } @empty {
          <app-empty icon="BellOff" [title]="'notifications.emptyTitle' | t" [body]="'notifications.emptyBody' | t" />
        }
      }
    </div>`,
})
export class Notifications implements OnInit {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(ResidentStore);
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private refs = new Map<string, ReportSummaryDto>();
  private news = new Map<string, AnnouncementDto>();
  protected readonly list = new Loader(async () => {
    const [n, reports, ann] = await Promise.all([this.api.notifications(), this.api.reports(), this.api.announcements()]);
    this.refs = new Map(reports.map((r) => [r.id, r]));
    this.news = new Map(ann.map((a) => [a.id, a]));
    return n;
  });

  constructor() { effect(() => { if (this.store.tick()) void this.list.load(true); }); }
  ngOnInit() { void this.list.load(); }

  icon(n: NotificationDto) { return ICON[n.type] ?? 'Bell'; }

  text(n: NotificationDto): string {
    const key = `notifications.${n.type.toLowerCase()}`;
    if (n.type === 'ANNOUNCEMENT') {
      const a = n.announcementId ? this.news.get(n.announcementId) : undefined;
      return this.i18n.t(key, { title: a ? this.i18n.pick(a, 'title') : '' });
    }
    const r = n.reportId ? this.refs.get(n.reportId) : undefined;
    return this.i18n.t(key, { ref: r?.reference ?? '', status: this.i18n.enumLabel('status', n.status) });
  }

  async open(n: NotificationDto) {
    if (!n.read) {
      await this.api.markRead(n.id).catch(() => undefined);
      void this.store.refreshUnread();
    }
    void this.router.navigateByUrl(n.reportId ? `/signalements/${n.reportId}` : '/');
  }

  async readAll() {
    await this.api.markAllRead();
    this.store.unread.set(0);
    void this.list.load(true);
  }
}
