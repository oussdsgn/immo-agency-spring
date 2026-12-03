import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { TPipe } from '../core/i18n/t.pipe';
import { Loader } from '../core/load';
import { isOpen } from '../core/models';
import { Icon } from '../shared/icon';
import { EmptyState, ErrorState, Loading } from '../shared/states';
import { ReportCard } from './report-card';
import { ResidentStore } from './store';

type Filter = 'all' | 'open' | 'awaiting_resident' | 'done';

@Component({
  selector: 'app-reports',
  imports: [RouterLink, TPipe, Icon, ReportCard, EmptyState, ErrorState, Loading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div><h1 class="page-title">{{ 'reports.title' | t }}</h1><p class="mt-1 text-muted">{{ 'reports.subtitle' | t }}</p></div>
      <a routerLink="/signaler" class="btn-primary"><app-icon name="Plus" />{{ 'reports.newReport' | t }}</a>
    </div>
    <div class="mt-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" [attr.aria-label]="'reports.filterLabel' | t">
      @for (f of filters; track f) {
        <button type="button" class="chip" [attr.aria-pressed]="filter() === f" (click)="filter.set(f)">{{ 'reports.filters.' + f | t }}</button>
      }
    </div>
    @if ((store.properties()?.length ?? 0) > 1) {
      <label class="mt-3 block max-w-xs">
        <span class="sr-only">{{ 'reports.propertyFilterLabel' | t }}</span>
        <select class="input" [value]="unit()" (change)="unit.set($any($event.target).value)">
          <option value="">{{ 'reports.allProperties' | t }}</option>
          @for (p of store.properties(); track p.id) { <option [value]="p.id">{{ p.residenceName }} · {{ 'properties.unit' | t: { value: p.unit } }}</option> }
        </select>
      </label>
    }
    <div class="mt-5 flex flex-col gap-3">
      @if (list.error()) {
        <app-error [message]="list.error()! | t" [retryLabel]="'common.retry' | t" (retry)="list.load()" />
      } @else if (!list.data()) {
        <app-loading />
      } @else {
        @for (r of shown(); track r.id) { <app-report-card [report]="r" /> }
        @empty {
          @if (list.data()!.length) { <app-empty icon="Filter" [title]="'reports.emptyFilteredTitle' | t" [body]="'reports.emptyFilteredBody' | t" /> }
          @else { <app-empty icon="ClipboardList" [title]="'reports.emptyTitle' | t" [body]="'reports.emptyBody' | t" /> }
        }
      }
    </div>`,
})
export class Reports implements OnInit {
  protected readonly store = inject(ResidentStore);
  private readonly api = inject(Api);
  protected readonly filters: Filter[] = ['all', 'open', 'awaiting_resident', 'done'];
  protected readonly filter = signal<Filter>('all');
  protected readonly unit = signal('');
  protected readonly list = new Loader(() => this.api.reports());
  protected readonly shown = computed(() =>
    (this.list.data() ?? []).filter((r) => {
      if (this.unit() && r.unitId !== this.unit()) return false;
      switch (this.filter()) {
        case 'open': return isOpen(r.status);
        case 'awaiting_resident': return r.status === 'AWAITING_RESIDENT';
        case 'done': return !isOpen(r.status);
        default: return true;
      }
    }),
  );
  constructor() { effect(() => { if (this.store.tick()) void this.list.load(true); }); }
  ngOnInit() { void this.list.load(); void this.store.loadProperties().catch(() => undefined); }
}
