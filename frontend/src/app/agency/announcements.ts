import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { problem } from '../core/http';
import { Loader } from '../core/load';
import { AnnouncementDto, ResidenceSummaryDto } from '../core/models';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { Confirm } from '../shared/confirm';
import { Toasts } from '../shared/toast';
import { PageHeader, fr } from './ui';

/** Annonces bilingues (FR/AR) envoyées aux résidents d’une résidence ou de toutes les résidences. */
@Component({
  selector: 'app-announcements',
  imports: [FormsModule, Icon, Loading, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Annonces" [subtitle]="auth.isAdmin() ? 'Informez les résidents d’une résidence, d’une agence ou de toutes les agences' : 'Informez les résidents d’une résidence ou de toutes celles de ' + (auth.user()?.agencyName ?? 'votre agence')" />
    <form class="card mb-6 grid gap-4 p-5 lg:grid-cols-2" (ngSubmit)="publish()">
      <label class="lg:col-span-2"><span class="label">Résidence</span>
        <select class="input" name="res" [ngModel]="target()" (ngModelChange)="target.set($event)" required>
          <option value="" disabled>Choisir…</option>
          @if (auth.isAdmin()) {
            <option value="all">Toutes les résidences — toutes les agences</option>
            @for (g of groups(); track g.id) {
              <optgroup [label]="g.name">
                <option [value]="'agency:' + g.id">Toutes les résidences de {{ g.name }}</option>
                @for (r of g.residences; track r.id) { <option [value]="r.id">{{ r.name }} — {{ r.residentCount }} résident(s)</option> }
              </optgroup>
            }
          } @else {
            <option value="all">Toutes les résidences{{ auth.user()?.agencyName ? ' de ' + auth.user()?.agencyName : '' }}</option>
            @for (r of residences(); track r.id) { <option [value]="r.id">{{ r.name }} — {{ r.residentCount }} résident(s)</option> }
          }
        </select>
        @if (target()) {
          @if (audience() === 0) {
            <p class="mt-2 flex items-center gap-2 rounded-control bg-attention-soft px-3 py-2 text-sm font-semibold text-attention-ink" role="status">
              <app-icon name="TriangleAlert" [size]="16" />Aucun résident inscrit dans cette résidence : personne ne recevra l’annonce.</p>
          } @else {
            <p class="mt-2 text-sm text-muted" role="status">Sera envoyée à {{ audience() }} résident(s).</p>
          }
        }</label>
      <label><span class="label">Titre (français)</span><input class="input" name="tf" maxlength="120" [(ngModel)]="titleFr" /></label>
      <label><span class="label">العنوان (arabe)</span><input class="input" name="ta" dir="rtl" lang="ar" maxlength="120" [(ngModel)]="titleAr" /></label>
      <label><span class="label">Message (français)</span><textarea class="input" name="bf" rows="4" maxlength="2000" [(ngModel)]="bodyFr"></textarea></label>
      <label><span class="label">الرسالة (arabe)</span><textarea class="input" name="ba" dir="rtl" lang="ar" rows="4" maxlength="2000" [(ngModel)]="bodyAr"></textarea></label>
      <label class="flex items-center gap-2 text-sm font-semibold text-ink"><input type="checkbox" class="size-4 accent-brand" name="imp" [(ngModel)]="important" />Annonce importante</label>
      <div class="lg:text-end"><button type="submit" class="btn-primary" [disabled]="busy()"><app-icon name="Megaphone" [size]="16" />Publier</button></div>
      @if (error()) { <p class="field-error lg:col-span-2" role="alert">{{ error() }}</p> }
    </form>
    @if (!list.data()) { <app-loading /> } @else {
      <div class="space-y-3">
        @for (a of list.data(); track a.id) {
          <article class="card p-4">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="text-xs text-muted">@if (a.important) { <span class="me-1 rounded-full bg-attention-soft px-2 py-0.5 font-bold text-attention-ink">Important</span> }{{ a.residenceName ?? (a.agencyName ? 'Toutes les résidences' : 'Toutes les agences') }}@if (auth.isAdmin() && a.agencyName) { · {{ a.agencyName }} } · {{ date(a.publishedAt) }} · envoyée à {{ a.recipients }} résident(s)</p>
                <h3 class="mt-1 font-bold text-ink">{{ a.titleFr }}</h3>
                <p class="mt-1 text-sm whitespace-pre-line text-ink-soft">{{ a.bodyFr }}</p>
                <p class="mt-2 text-sm text-ink-soft" dir="rtl" lang="ar"><strong>{{ a.titleAr }}</strong> — {{ a.bodyAr }}</p>
              </div>
              <button type="button" class="btn-ghost-danger" (click)="remove(a)" aria-label="Supprimer l’annonce"><app-icon name="Trash2" [size]="16" /></button>
            </div>
          </article>
        } @empty { <p class="card p-6 text-center text-sm text-muted">Aucune annonce publiée.</p> }
      </div>
    }`,
})
export class Announcements implements OnInit {
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  private readonly confirm = inject(Confirm);
  protected readonly auth = inject(AuthService);
  protected readonly list = new Loader(() => this.api.agencyAnnouncements());
  protected readonly residences = signal<ResidenceSummaryDto[]>([]);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly date = fr.date;
  /**
   * '' = pas encore choisi ; 'all' = toutes les résidences visibles (celles de l’agence de l’agent,
   * ou de toutes les agences pour l’administrateur) ; 'agency:<id>' = une agence (administrateur) ;
   * sinon l’id de la résidence.
   */
  protected readonly target = signal('');
  protected readonly groups = computed(() => {
    const map = new Map<string, { id: string; name: string; residences: ResidenceSummaryDto[] }>();
    for (const r of this.residences()) {
      if (!map.has(r.agencyId)) map.set(r.agencyId, { id: r.agencyId, name: r.agencyName, residences: [] });
      map.get(r.agencyId)!.residences.push(r);
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  });
  protected readonly audience = computed(() => {
    const t = this.target(), list = this.residences();
    const sum = (rs: ResidenceSummaryDto[]) => rs.reduce((n, r) => n + r.residentCount, 0);
    if (t === 'all') return sum(list);
    if (t.startsWith('agency:')) return sum(list.filter((r) => r.agencyId === t.slice(7)));
    return list.find((r) => r.id === t)?.residentCount ?? 0;
  });
  titleFr = ''; titleAr = ''; bodyFr = ''; bodyAr = ''; important = false;

  ngOnInit() {
    void this.list.load();
    void this.api.residences().then((r) => this.residences.set(r)).catch(() => undefined);
  }

  async publish() {
    if (!this.target()) return this.error.set('Choisissez une résidence, ou « Toutes les résidences ».');
    if (this.titleFr.trim().length < 3 || !this.titleAr.trim() || this.bodyFr.trim().length < 3 || !this.bodyAr.trim())
      return this.error.set('Renseignez le titre et le message dans les deux langues.');
    this.busy.set(true);
    this.error.set('');
    try {
      const t = this.target();
      const agencyId = t.startsWith('agency:') ? t.slice(7) : null;
      const residenceId = t === 'all' || agencyId ? null : t;
      const sent = await this.api.publish({ residenceId, agencyId, titleFr: this.titleFr.trim(), titleAr: this.titleAr.trim(),
        bodyFr: this.bodyFr.trim(), bodyAr: this.bodyAr.trim(), important: this.important });
      this.titleFr = this.titleAr = this.bodyFr = this.bodyAr = '';
      this.important = false;
      this.toasts.show(`Annonce publiée — envoyée à ${sent.recipients} résident(s)`);
      await this.list.load(true);
    } catch (e) {
      this.error.set(problem(e).detail ?? 'Publication impossible.');
    } finally {
      this.busy.set(false);
    }
  }

  async remove(a: AnnouncementDto) {
    if (!(await this.confirm.ask({ title: 'Supprimer cette annonce ?', message: `« ${a.titleFr} » ne sera plus visible par les résidents.`, confirmLabel: 'Supprimer', danger: true }))) return;
    await this.api.deleteAnnouncement(a.id);
    await this.list.load(true);
  }
}
