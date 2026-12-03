import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import ar from './ar';
import fr, { type Dictionary } from './fr';

export type Locale = 'fr' | 'ar';
export type Vars = Record<string, string | number>;
type PluralKey = keyof Dictionary['plurals'];

const DICTIONARIES: Record<Locale, Dictionary> = { fr, ar };
const INTL: Record<Locale, string> = { fr: 'fr-DZ', ar: 'ar-DZ' };
const STORAGE_KEY = 'immo.locale';

function lookup(dict: unknown, path: string): string | undefined {
  let node = dict;
  for (const part of path.split('.')) {
    if (node && typeof node === 'object' && part in node) node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof node === 'string' ? node : undefined;
}

const interpolate = (s: string, vars?: Vars) =>
  vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;

/** Traductions FR/AR, sens d’écriture et formats (dates, nombres, prix en DZD). */
@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly doc = inject(DOCUMENT);
  readonly locale = signal<Locale>(this.initial());
  readonly dir = computed(() => (this.locale() === 'ar' ? 'rtl' : 'ltr'));

  private readonly fmt = computed(() => {
    const tag = INTL[this.locale()];
    return {
      date: new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'long', year: 'numeric' }),
      short: new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short' }),
      dateTime: new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
      number: new Intl.NumberFormat(tag),
      currency: new Intl.NumberFormat(tag, { style: 'currency', currency: 'DZD', maximumFractionDigits: 0 }),
      relative: new Intl.RelativeTimeFormat(tag, { numeric: 'auto' }),
      plural: new Intl.PluralRules(tag),
    };
  });

  constructor() {
    effect(() => {
      const html = this.doc.documentElement;
      html.lang = this.locale();
      html.dir = this.dir();
      try { localStorage.setItem(STORAGE_KEY, this.locale()); } catch { /* stockage indisponible */ }
    });
  }

  private initial(): Locale {
    try { return localStorage.getItem(STORAGE_KEY) === 'ar' ? 'ar' : 'fr'; } catch { return 'fr'; }
  }

  toggle() { this.locale.update((l) => (l === 'fr' ? 'ar' : 'fr')); }

  /** Traduit une clé (« reports.title ») ; les valeurs latines sont isolées en arabe. */
  t(key: string, vars?: Vars): string {
    const l = this.locale();
    const value = lookup(DICTIONARIES[l], key) ?? lookup(fr, key) ?? key;
    if (vars && l === 'ar') {
      vars = Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, typeof v === 'string' ? `⁨${v}⁩` : v]));
    }
    return interpolate(value, vars);
  }

  plural(key: PluralKey, count: number, vars?: Vars): string {
    const forms = DICTIONARIES[this.locale()].plurals[key];
    const rule = this.fmt().plural.select(count);
    const s = (count === 0 && forms.zero) || forms[rule] || forms.other;
    return interpolate(s, { count: this.fmt().number.format(count), ...vars });
  }

  /** Libellé d’une énumération de l’API : enumLabel('status', 'IN_PROGRESS'). */
  enumLabel(group: string, value: string | null | undefined, suffix = ''): string {
    if (!value) return '';
    return this.t(`${group}.${value.toLowerCase()}${suffix}`);
  }

  /** Champ bilingue d’une annonce ou d’un bien : pick(a, 'title') → titleFr / titleAr. */
  pick<T extends object>(o: T, base: string): string {
    const k = `${base}${this.locale() === 'ar' ? 'Ar' : 'Fr'}` as keyof T;
    return String(o[k] ?? '');
  }

  date = (iso: string) => this.fmt().date.format(new Date(iso));
  /** Jour courant en toutes lettres (« mercredi 3 décembre »), dans la langue active. */
  today = () => new Intl.DateTimeFormat(this.locale() === 'ar' ? 'ar-DZ' : 'fr-DZ', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  shortDate = (iso: string) => this.fmt().short.format(new Date(iso));
  dateTime = (iso: string) => this.fmt().dateTime.format(new Date(iso));
  number = (n: number) => this.fmt().number.format(n);
  currency = (n: number) => this.fmt().currency.format(n);
  relative = (iso: string) => {
    const diff = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
    const abs = Math.abs(diff);
    const r = this.fmt().relative;
    if (abs < 60) return r.format(0, 'second');
    if (abs < 3600) return r.format(Math.round(diff / 60), 'minute');
    if (abs < 86_400) return r.format(Math.round(diff / 3600), 'hour');
    if (abs < 86_400 * 30) return r.format(Math.round(diff / 86_400), 'day');
    return this.date(iso);
  };
}
