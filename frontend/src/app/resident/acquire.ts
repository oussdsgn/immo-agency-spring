import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { I18n } from '../core/i18n/i18n.service';
import { TPipe } from '../core/i18n/t.pipe';
import { Loader } from '../core/load';
import { ListingDto, ListingKind, ListingTransaction } from '../core/models';
import { Building } from '../shared/building';
import { EmptyState, ErrorState, Loading } from '../shared/states';

export function priceLabel(i18n: I18n, l: ListingDto): string {
  if (l.price === null) return i18n.t('acquire.priceOnRequest');
  const p = i18n.currency(l.price);
  return l.transaction === 'RENT' ? i18n.t('acquire.perMonth', { price: p }) : p;
}

@Component({
  selector: 'app-acquire',
  imports: [RouterLink, TPipe, Building, EmptyState, ErrorState, Loading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title">{{ 'acquire.title' | t }}</h1>
    <p class="mt-1 text-muted">{{ 'acquire.subtitle' | t }}</p>
    <div class="mt-5 flex flex-wrap gap-2">
      <div class="flex gap-2" role="group" [attr.aria-label]="'acquire.kindLabel' | t">
        <button type="button" class="chip" [attr.aria-pressed]="kind() === null" (click)="setKind(null)">{{ 'acquire.filters.all' | t }}</button>
        <button type="button" class="chip" [attr.aria-pressed]="kind() === 'APARTMENT'" (click)="setKind('APARTMENT')">{{ 'acquire.filters.apartment' | t }}</button>
        <button type="button" class="chip" [attr.aria-pressed]="kind() === 'HOUSE'" (click)="setKind('HOUSE')">{{ 'acquire.filters.house' | t }}</button>
      </div>
      <div class="flex gap-2" role="group" [attr.aria-label]="'acquire.transactionLabel' | t">
        <button type="button" class="chip" [attr.aria-pressed]="tx() === 'SALE'" (click)="setTx(tx() === 'SALE' ? null : 'SALE')">{{ 'acquire.filters.sale' | t }}</button>
        <button type="button" class="chip" [attr.aria-pressed]="tx() === 'RENT'" (click)="setTx(tx() === 'RENT' ? null : 'RENT')">{{ 'acquire.filters.rent' | t }}</button>
      </div>
    </div>
    <div class="mt-5">
      @if (list.error()) {
        <app-error [message]="list.error()! | t" [retryLabel]="'common.retry' | t" (retry)="list.load()" />
      } @else if (!list.data()) {
        <app-loading />
      } @else {
        <div class="grid gap-4 sm:grid-cols-2">
          @for (l of list.data(); track l.id) {
            <a [routerLink]="['/acquerir', l.id]" class="card overflow-hidden transition-shadow hover:shadow-raised">
              <div class="relative"><app-building class="h-40" [palette]="l.palette" [styleName]="l.style" [floors]="l.floors" [photo]="l.photo" [seed]="l.id" />
                <span class="absolute start-3 top-3 rounded-full bg-surface/95 px-2.5 py-1 text-xs font-bold text-ink">{{ 'acquire.filters.' + l.transaction.toLowerCase() | t }}</span></div>
              <div class="p-4">
                <p class="font-bold text-ink">{{ i18n.pick(l, 'title') }}</p>
                <p class="text-sm text-muted">{{ l.district ? l.district + ', ' : '' }}{{ l.city }}</p>
                <p class="mt-2 text-lg font-extrabold text-brand-ink">{{ price(l) }}</p>
                <p class="mt-1 text-sm text-muted">
                  @if (l.areaSqm) { {{ 'properties.area' | t: { value: i18n.number(l.areaSqm) } }} }
                  @if (l.rooms) { · {{ i18n.plural('rooms', l.rooms) }} }
                </p>
              </div>
            </a>
          } @empty {
            <app-empty class="sm:col-span-2" icon="SearchX" [title]="'acquire.emptyTitle' | t" [body]="'acquire.emptyBody' | t" />
          }
        </div>
      }
    </div>`,
})
export class Acquire implements OnInit {
  protected readonly i18n = inject(I18n);
  private readonly api = inject(Api);
  protected readonly kind = signal<ListingKind | null>(null);
  protected readonly tx = signal<ListingTransaction | null>(null);
  protected readonly list = new Loader(() => this.api.listings(this.kind(), this.tx()));
  protected price(l: ListingDto) { return priceLabel(this.i18n, l); }
  ngOnInit() { void this.list.load(); }
  setKind(k: ListingKind | null) { this.kind.set(k); void this.list.load(); }
  setTx(t: ListingTransaction | null) { this.tx.set(t); void this.list.load(); }
}
