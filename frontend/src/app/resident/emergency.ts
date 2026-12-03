import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/t.pipe';
import { Icon } from '../shared/icon';
import { ResidentStore } from './store';

const NUMBERS = [
  { id: 'civil_protection', number: '14', icon: 'Flame' },
  { id: 'police', number: '17', icon: 'Shield' },
  { id: 'gendarmerie', number: '1055', icon: 'BadgeCheck' },
  { id: 'gas_electricity', number: '3303', icon: 'Zap' },
];
const TIPS = [
  { id: 'gas_smell', category: 'other' },
  { id: 'water_leak', category: 'water_leak' },
  { id: 'power_cut', category: 'electricity' },
  { id: 'elevator', category: 'common_areas' },
];

@Component({
  selector: 'app-emergency',
  imports: [RouterLink, TPipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title">{{ 'emergency.title' | t }}</h1>
    <p class="mt-1 text-muted">{{ 'emergency.subtitle' | t }}</p>
    <div class="mt-5 rounded-card border border-danger-ink/20 bg-danger-soft p-4">
      <p class="flex items-center gap-2 font-bold text-danger-ink"><app-icon name="TriangleAlert" />{{ 'emergency.dangerTitle' | t }}</p>
      <p class="mt-1 text-sm text-ink-soft">{{ 'emergency.dangerBody' | t }}</p>
    </div>

    <h2 class="section-title mt-6">{{ 'emergency.national' | t }}</h2>
    <div class="mt-3 grid gap-2 sm:grid-cols-2">
      @for (n of numbers; track n.id) {
        <a [href]="'tel:' + n.number" class="card flex items-center gap-3 p-4 hover:shadow-raised" [attr.aria-label]="('emergency.numbers.' + n.id | t) + ' — ' + ('emergency.call' | t: { number: n.number })">
          <span class="grid size-11 shrink-0 place-items-center rounded-full bg-danger-soft text-danger-ink"><app-icon [name]="n.icon" /></span>
          <span class="min-w-0 flex-1"><span class="block font-bold text-ink">{{ 'emergency.numbers.' + n.id | t }}</span>
            <span class="block text-xs text-muted">{{ 'emergency.numberHints.' + n.id | t }}</span></span>
          <span class="text-xl font-extrabold text-danger-ink" dir="ltr">{{ n.number }}</span>
        </a>
      }
    </div>

    @for (p of store.properties() ?? []; track p.id) {
      @if (p.contact.emergencyPhone || p.contact.guardPhone || p.contact.phone) {
        <h2 class="section-title mt-6">{{ 'emergency.residence' | t }} — {{ p.residenceName }}</h2>
        <div class="card mt-3 divide-y divide-line">
          @if (p.contact.emergencyPhone) { <a [href]="'tel:' + p.contact.emergencyPhone" class="flex items-center gap-3 p-4 hover:bg-sunken"><app-icon name="PhoneCall" class="text-brand" />
            <span class="flex-1"><span class="block font-semibold text-ink">{{ 'emergency.agencyEmergency' | t }}</span><span class="block text-xs text-muted">{{ 'emergency.agencyEmergencyHint' | t }}</span></span>
            <span class="font-bold text-ink" dir="ltr">{{ p.contact.emergencyPhone }}</span></a> }
          @if (p.contact.guardPhone) { <a [href]="'tel:' + p.contact.guardPhone" class="flex items-center gap-3 p-4 hover:bg-sunken"><app-icon name="ShieldCheck" class="text-brand" />
            <span class="flex-1 font-semibold text-ink">{{ 'emergency.guard' | t }}</span><span class="font-bold text-ink" dir="ltr">{{ p.contact.guardPhone }}</span></a> }
          @if (p.contact.phone) { <a [href]="'tel:' + p.contact.phone" class="flex items-center gap-3 p-4 hover:bg-sunken"><app-icon name="Phone" class="text-brand" />
            <span class="flex-1 font-semibold text-ink">{{ 'emergency.office' | t }}</span><span class="font-bold text-ink" dir="ltr">{{ p.contact.phone }}</span></a> }
        </div>
      }
    }

    <h2 class="section-title mt-6">{{ 'emergency.tips' | t }}</h2>
    <div class="mt-3 flex flex-col gap-3">
      @for (tip of tips; track tip.id) {
        <details class="card p-4">
          <summary class="cursor-pointer font-bold text-ink">{{ 'emergency.tipTitles.' + tip.id | t }}</summary>
          <p class="mt-2 text-sm text-ink-soft">{{ 'emergency.tipBodies.' + tip.id | t }}</p>
          <a routerLink="/signaler" [queryParams]="{ categorie: tip.category }" class="btn-secondary mt-3">{{ 'emergency.reportCta' | t }}</a>
        </details>
      }
    </div>
    <p class="mt-6 text-xs text-muted">{{ 'emergency.offlineNote' | t }}</p>`,
})
export class Emergency implements OnInit {
  protected readonly store = inject(ResidentStore);
  protected readonly numbers = NUMBERS;
  protected readonly tips = TIPS;
  ngOnInit() { void this.store.loadProperties().catch(() => undefined); }
}
