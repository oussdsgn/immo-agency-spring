import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { I18n } from '../core/i18n/i18n.service';
import { TPipe } from '../core/i18n/t.pipe';
import { Loader } from '../core/load';
import { Building } from '../shared/building';
import { Icon } from '../shared/icon';
import { ErrorState, Loading } from '../shared/states';
import { ReportCard } from './report-card';

@Component({
  selector: 'app-property-detail',
  imports: [RouterLink, TPipe, Building, Icon, ErrorState, Loading, ReportCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/biens" class="btn-ghost -ms-3 mb-2"><app-icon name="ArrowLeft" class="flip-rtl" />{{ 'common.back' | t }}</a>
    @if (property.error()) {
      <app-error [message]="property.error()! | t" [retryLabel]="'common.retry' | t" (retry)="property.load()" />
    } @else if (property.data(); as p) {
      <div class="overflow-hidden rounded-sheet"><app-building class="h-44 sm:h-56" [palette]="p.palette" [styleName]="p.style" [floors]="p.floors" [photo]="p.photo" [seed]="p.residenceId" /></div>
      <h1 class="page-title mt-5">{{ p.residenceName }}</h1>
      <p class="mt-1 text-muted">{{ p.address }}{{ p.city ? ', ' + p.city : '' }}</p>

      <dl class="card mt-5 grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
        <div><dt class="text-xs text-muted">{{ 'properties.buildingLabel' | t }}</dt><dd class="font-bold text-ink">{{ p.buildingName }}</dd></div>
        <div><dt class="text-xs text-muted">{{ 'properties.unitLabel' | t }}</dt><dd class="font-bold text-ink">{{ p.unit }}{{ p.floor !== null ? ' · ' + (p.floor === 0 ? ('properties.groundFloor' | t) : ('properties.floor' | t: { value: p.floor })) : '' }}</dd></div>
        @if (p.areaSqm) { <div><dt class="text-xs text-muted">{{ 'properties.surface' | t }}</dt><dd class="font-bold text-ink">{{ 'properties.area' | t: { value: i18n.number(p.areaSqm) } }}</dd></div> }
        @if (p.rooms) { <div><dt class="text-xs text-muted">{{ 'properties.roomsLabel' | t }}</dt><dd class="font-bold text-ink">{{ p.rooms }}</dd></div> }
      </dl>

      @if (p.amenities.length) {
        <h2 class="section-title mt-6">{{ 'properties.amenities' | t }}</h2>
        <ul class="mt-2 flex flex-wrap gap-2">
          @for (a of p.amenities; track a) { <li class="rounded-full border border-line bg-surface px-3 py-1 text-sm text-ink-soft">{{ 'amenities.' + a | t }}</li> }
        </ul>
      }

      <h2 class="section-title mt-6">{{ 'properties.contact' | t }}</h2>
      <div class="card mt-2 divide-y divide-line">
        @if (p.agencyName) {
          <p class="flex items-center gap-3 p-4 text-sm"><app-icon name="Landmark" class="text-muted" /><span class="text-muted">{{ 'properties.agency' | t }}</span>
            <span class="ms-auto text-end font-semibold text-ink">{{ p.agencyName }}</span></p>
          @if (p.agencyPhone && p.agencyPhone !== p.contact.phone) {
            <a [href]="'tel:' + p.agencyPhone" class="flex items-center gap-3 p-4 text-sm hover:bg-sunken"><app-icon name="Phone" class="text-muted" />{{ p.agencyName }}<span class="ms-auto font-semibold text-ink" dir="ltr">{{ p.agencyPhone }}</span></a>
          }
        }
        @if (p.contact.manager) { <p class="flex items-center gap-3 p-4 text-sm"><app-icon name="UserRound" class="text-muted" /><span class="text-muted">{{ 'properties.manager' | t }}</span><span class="ms-auto font-semibold text-ink">{{ p.contact.manager }}</span></p> }
        @if (p.contact.phone) { <a [href]="'tel:' + p.contact.phone" class="flex items-center gap-3 p-4 text-sm hover:bg-sunken"><app-icon name="Phone" class="text-muted" />{{ 'common.call' | t }}<span class="ms-auto font-semibold text-ink" dir="ltr">{{ p.contact.phone }}</span></a> }
        @if (p.contact.email) { <a [href]="'mailto:' + p.contact.email" class="flex items-center gap-3 p-4 text-sm hover:bg-sunken"><app-icon name="Mail" class="text-muted" />{{ 'common.email' | t }}<span class="ms-auto truncate font-semibold text-ink" dir="ltr">{{ p.contact.email }}</span></a> }
      </div>

      <div class="mt-6 flex items-baseline justify-between">
        <h2 class="section-title">{{ 'properties.reportsForProperty' | t }}</h2>
        <a routerLink="/signaler" [queryParams]="{ bien: p.id }" class="text-sm font-semibold text-brand-ink hover:underline">{{ 'properties.reportProblemHere' | t }}</a>
      </div>
      <div class="mt-3 flex flex-col gap-3">
        @for (r of reports.data() ?? []; track r.id) { <app-report-card [report]="r" /> }
        @empty { <p class="text-sm text-muted">{{ 'properties.noReportsForProperty' | t }}</p> }
      </div>
    } @else {
      <app-loading [count]="2" />
    }`,
})
export class PropertyDetail implements OnInit {
  protected readonly i18n = inject(I18n);
  private readonly api = inject(Api);
  readonly id = input.required<string>();
  protected readonly property = new Loader(() => this.api.property(this.id()));
  protected readonly reports = new Loader(() => this.api.reports(this.id()));
  ngOnInit() { void this.property.load(); void this.reports.load(); }
}
