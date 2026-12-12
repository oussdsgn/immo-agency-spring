import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-empty',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col items-center rounded-card border border-dashed border-line-strong bg-surface/80 px-6 py-10 text-center">
      <span class="relative grid size-16 place-items-center" aria-hidden="true">
        <span class="absolute inset-0 rounded-full bg-linear-to-br from-brand-soft to-info-soft"></span>
        <span class="absolute -end-1 top-1 size-2.5 rounded-full bg-brand/40"></span>
        <span class="absolute -start-1.5 bottom-2 size-1.5 rounded-full bg-info-ink/40"></span>
        <span class="relative grid size-11 animate-float place-items-center rounded-tile bg-surface text-brand-ink shadow-raised"><app-icon [name]="icon()" [size]="22" /></span>
      </span>
      <p class="mt-4 font-bold text-ink">{{ title() }}</p>
      @if (body()) { <p class="mt-1 max-w-sm text-sm text-muted">{{ body() }}</p> }
      <ng-content />
    </div>`,
})
export class EmptyState {
  readonly title = input.required<string>();
  readonly body = input('');
  readonly icon = input('Inbox');
}

@Component({
  selector: 'app-loading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="flex flex-col gap-3" role="status" aria-busy="true">
    @for (i of rows(); track $index) { <div class="h-20 animate-pulse rounded-card bg-sunken"></div> }
  </div>`,
})
export class Loading {
  readonly count = input(3);
  protected rows() { return Array.from({ length: this.count() }); }
}

@Component({
  selector: 'app-error',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col items-center rounded-card border border-danger-soft bg-surface px-6 py-8 text-center" role="alert">
      <span class="grid size-11 place-items-center rounded-full bg-danger-soft text-danger-ink"><app-icon name="TriangleAlert" /></span>
      <p class="mt-3 text-sm font-semibold text-ink">{{ message() }}</p>
      <button type="button" class="btn-secondary mt-4" (click)="retry.emit()">{{ retryLabel() }}</button>
    </div>`,
})
export class ErrorState {
  readonly message = input.required<string>();
  readonly retryLabel = input('Réessayer');
  readonly retry = output();
}
