import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { problem } from '../core/http';
import { Loader } from '../core/load';
import { AgencyReportDetailDto, PhotoUpload, ReportStatus, TechnicianDto, isOpen } from '../core/models';
import { PhotoPicker } from '../resident/photo-picker';
import { Icon } from '../shared/icon';
import { Loading } from '../shared/states';
import { StatusBadge } from '../shared/status';
import { Toasts } from '../shared/toast';
import { AgencyAlerts } from './alerts';
import { FR, fr, unitLabel } from './ui';

const NOTES: Record<string, string> = {
  'timeline.notes.technicianScheduled': 'Intervention d’un technicien planifiée',
  'timeline.notes.repaired': 'Réparation effectuée',
  'timeline.notes.reopenedByResident': 'Le résident signale que le problème persiste',
};

@Component({
  selector: 'app-agency-report-detail',
  imports: [FormsModule, RouterLink, Icon, Loading, StatusBadge, PhotoPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/agence/signalements" class="btn-ghost -ms-3 mb-3"><app-icon name="ArrowLeft" />Signalements</a>
    @if (report.error()) {
      <p class="card p-4 text-sm text-danger-ink" role="alert">Signalement introuvable ou inaccessible.</p>
    } @else if (report.data(); as d) {
      @let r = d.summary;
      <div class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div class="min-w-0 space-y-6">
          <section class="card p-5">
            <div class="flex flex-wrap items-center gap-2 text-sm">
              <span class="font-semibold text-muted" dir="ltr">{{ r.reference }}</span><app-status [status]="r.status" />
              <span class="badge badge-md" [class]="r.urgency === 'URGENT' ? 'bg-danger-soft text-danger-ink' : 'bg-sunken text-ink-soft'">{{ fr.urgency[r.urgency] }}</span>
              <span class="badge badge-md bg-sunken font-semibold text-ink-soft">{{ fr.category[r.category] }} · {{ fr.location[d.location] }}</span>
            </div>
            <h1 class="mt-3 text-xl leading-snug font-bold text-ink">{{ r.title }}</h1>
            <p class="mt-3 text-sm whitespace-pre-line text-ink-soft">{{ d.description }}</p>
            <dl class="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              <div class="flex gap-2"><app-icon name="Building2" class="text-muted" /><div><dt class="text-xs text-muted">Logement</dt><dd class="font-semibold text-ink">{{ unit(r) }}{{ r.unitFloor !== null ? ' · Étage ' + r.unitFloor : '' }}</dd></div></div>
              <div class="flex gap-2"><app-icon name="CalendarClock" class="text-muted" /><div><dt class="text-xs text-muted">Reçu</dt><dd class="font-semibold text-ink">{{ dt(r.createdAt) }} ({{ rel(r.createdAt) }})</dd></div></div>
              <div class="flex gap-2"><app-icon name="UserRound" class="text-muted" /><div><dt class="text-xs text-muted">Résident</dt><dd class="font-semibold text-ink">{{ r.residentName }}</dd>
                <dd class="flex flex-wrap gap-x-3 text-xs">
                  @if (r.residentPhone) { <a class="text-brand-ink hover:underline" dir="ltr" [href]="'tel:' + r.residentPhone">{{ r.residentPhone }}</a> }
                  <a class="text-brand-ink hover:underline" [href]="'mailto:' + r.residentEmail">{{ r.residentEmail }}</a></dd></div></div>
              @if (r.assigneeName) {
                <div class="flex gap-2"><app-icon name="HardHat" class="text-muted" /><div><dt class="text-xs text-muted">Intervention</dt><dd class="font-semibold text-ink">{{ r.assigneeName }}</dd>
                  @if (r.scheduledAt) { <dd class="text-xs text-muted">{{ dt(r.scheduledAt) }}</dd> }</div></div>
              }
            </dl>
            @if (r.feedbackRating || d.feedbackComment) {
              <div class="mt-5 rounded-card bg-success-soft p-4 text-sm">
                <p class="font-bold text-success-ink">Avis du résident{{ r.feedbackRating ? ' : ' + r.feedbackRating + ' / 5' : '' }}</p>
                @if (d.feedbackComment) { <p class="mt-1 text-ink-soft">« {{ d.feedbackComment }} »</p> }
              </div>
            }
          </section>

          @if (d.photos.length) {
            <section aria-labelledby="ph">
              <h2 id="ph" class="section-title mb-3">Photos ({{ d.photos.length }})</h2>
              <div class="flex flex-wrap gap-2">
                @for (p of d.photos; track p.id) {
                  <a [href]="p.dataUrl" target="_blank" rel="noopener" class="block size-28 overflow-hidden rounded-control border border-line" [title]="p.addedBy === 'AGENCY' ? 'Ajoutée par l’agence' : 'Ajoutée par le résident'">
                    <img [src]="p.dataUrl" [alt]="p.name" class="size-full object-cover" /></a>
                }
              </div>
            </section>
          }

          <section aria-labelledby="conv">
            <h2 id="conv" class="section-title mb-3">Échanges avec le résident</h2>
            <div class="flex flex-col gap-3">
              @for (m of d.messages; track m.id) {
                <div class="max-w-[85%] rounded-card p-3.5" [class]="m.author === 'AGENCY' ? 'ms-auto bg-brand-soft' : 'me-auto border border-line bg-surface'">
                  <p class="text-xs font-semibold" [class]="m.infoRequest ? 'text-attention-ink' : 'text-muted'">{{ m.authorName }}{{ m.infoRequest ? ' · Demande d’informations' : '' }} · {{ rel(m.at) }}</p>
                  @if (m.body) { <p class="mt-1 text-sm whitespace-pre-line text-ink">{{ m.body }}</p> }
                  @for (p of photosOf(d, m.id); track p.id) {
                    <a [href]="p.dataUrl" target="_blank" rel="noopener" class="me-1.5 mt-2 inline-block size-16 overflow-hidden rounded-control"><img [src]="p.dataUrl" [alt]="p.name" class="size-full object-cover" /></a>
                  }
                </div>
              } @empty { <p class="text-sm text-muted">Aucun échange pour le moment.</p> }
            </div>
            @if (open()) {
              <form class="card mt-4 space-y-3 p-4" (ngSubmit)="send()">
                <label class="label" for="msg">Répondre au résident</label>
                <textarea id="msg" name="msg" rows="3" maxlength="1000" class="input" [(ngModel)]="message"></textarea>
                <app-photo-picker [(photos)]="photos" [max]="5" />
                <p class="hint">Par exemple la réparation terminée : le résident les voit dans l’application.</p>
                <button type="submit" class="btn-primary" [disabled]="busy()"><app-icon name="Send" [size]="16" />Envoyer</button>
              </form>
            }
          </section>
        </div>

        <aside class="min-w-0 space-y-5">
          <section class="card p-4">
            <h2 class="section-title">Statut</h2>
            @if (d.allowedTransitions.length) {
              <div class="mt-3 space-y-3">
                <div class="flex flex-wrap gap-2">
                  @for (s of d.allowedTransitions; track s) {
                    <button type="button" class="chip" [attr.aria-pressed]="target() === s" (click)="target.set(s)">{{ fr.status[s] }}</button>
                  }
                </div>
                <label class="block"><span class="label">Note pour le résident <span class="font-normal text-muted">(facultatif)</span></span>
                  <input class="input" maxlength="500" placeholder="Ex. : Pièce commandée, intervention jeudi" [(ngModel)]="statusNote" /></label>
                <button type="button" class="btn-primary w-full" [disabled]="!target() || busy()" (click)="move()">Appliquer</button>
              </div>
            } @else { <p class="mt-2 text-sm text-muted">Dossier dans un état final.</p> }
          </section>

          @if (open()) {
            <section class="card p-4">
              <h2 class="section-title">{{ r.assigneeId ? 'Réassigner l’intervention' : 'Planifier une intervention' }}</h2>
              <div class="mt-3 space-y-3">
                <label class="block"><span class="label">Technicien</span>
                  <select class="input" [(ngModel)]="techId">
                    <option value="">Choisir…</option>
                    @for (t of sortedTechs(); track t.id) { <option [value]="t.id">{{ t.name }}{{ t.company ? ' (' + t.company + ')' : '' }} — {{ fr.category[t.trade.toUpperCase()] }}</option> }
                  </select></label>
                <label class="block"><span class="label">Date et heure</span><input class="input" type="datetime-local" [(ngModel)]="when" /></label>
                <label class="block"><span class="label">Note <span class="font-normal text-muted">(facultatif)</span></span>
                  <input class="input" maxlength="500" placeholder="Ex. : Le technicien appellera 30 min avant" [(ngModel)]="dispatchNote" /></label>
                <button type="button" class="btn-primary w-full" [disabled]="!techId || !when || busy()" (click)="dispatch()"><app-icon name="CalendarCheck" [size]="16" />Planifier</button>
              </div>
            </section>

            <section class="card p-4">
              <h2 class="flex items-center gap-2 section-title"><app-icon name="MessageCircleQuestion" class="text-attention-ink" />Demander des informations</h2>
              <p class="hint">Le statut passe à « Informations requises » et le résident est notifié.</p>
              <textarea class="input mt-3" rows="3" maxlength="1000" placeholder="Ex. : Pouvez-vous envoyer une photo du compteur ?" [(ngModel)]="question"></textarea>
              <button type="button" class="btn-secondary mt-3 w-full" [disabled]="question.trim().length < 5 || busy()" (click)="ask()">Envoyer la question</button>
            </section>
          }

          <section aria-labelledby="hist">
            <h2 id="hist" class="section-title mb-3">Historique</h2>
            <ol class="border-s-2 border-line ps-4">
              @for (e of history(); track e.id) {
                <li class="relative pb-4 last:pb-0">
                  <span class="absolute -start-[1.4rem] top-1 size-2.5 rounded-full" [class]="$first ? 'bg-brand' : 'bg-line-strong'"></span>
                  <p class="text-sm font-semibold text-ink">{{ fr.status[e.status] }} <span class="font-normal text-muted">· {{ e.source === 'AGENCY' ? 'Agence' : 'Résident' }}</span></p>
                  <p class="text-xs text-muted">{{ dt(e.at) }}</p>
                  @if (e.note) { <p class="mt-0.5 text-sm text-ink-soft">{{ note(e.note) }}</p> }
                  @if (e.technicianName) { <p class="text-xs text-ink-soft">{{ e.technicianName }}{{ e.scheduledAt ? ' — ' + dt(e.scheduledAt) : '' }}</p> }
                </li>
              }
            </ol>
          </section>
        </aside>
      </div>
    } @else {
      <app-loading [count]="3" />
    }`,
})
export class AgencyReportDetail implements OnInit {
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  private readonly alerts = inject(AgencyAlerts);
  readonly id = input.required<string>();
  protected readonly fr = { ...FR, ...{ location: FR.location } };
  protected readonly report = new Loader(() => this.api.agencyReport(this.id()));
  protected readonly techs = signal<TechnicianDto[]>([]);
  protected readonly busy = signal(false);
  protected readonly target = signal<ReportStatus | null>(null);
  protected statusNote = '';
  protected techId = '';
  protected when = '';
  protected dispatchNote = '';
  protected question = '';
  protected message = '';
  protected photos = signal<PhotoUpload[]>([]);
  protected readonly unit = unitLabel;
  protected readonly dt = fr.dateTime;
  protected readonly rel = fr.relative;
  protected readonly open = computed(() => { const d = this.report.data(); return !!d && isOpen(d.summary.status); });
  protected readonly history = computed(() => [...(this.report.data()?.events ?? [])].reverse());
  /** Techniciens du même métier que la catégorie en premier. */
  protected readonly sortedTechs = computed(() => {
    const s = this.report.data()?.summary;
    // Métier adapté au signalement en tête de liste (une fuite d’eau relève de la plomberie).
    const cat = s?.category === 'WATER_LEAK' ? 'PLUMBING' : s?.category;
    const fits = (t: { trade: string }) => Number(t.trade.toUpperCase() === cat);
    // Seuls les techniciens de l’agence qui gère la résidence peuvent être missionnés.
    return this.techs().filter((t) => !s || t.agencyId === s.agencyId).sort((a, b) => fits(b) - fits(a) || a.name.localeCompare(b.name));
  });

  constructor() { effect(() => { if (this.alerts.tick()) void this.report.load(true); }); }

  ngOnInit() {
    void this.report.load();
    void this.api.technicians().then((t) => this.techs.set(t)).catch(() => undefined);
  }

  protected photosOf(d: AgencyReportDetailDto, id: string) { return d.photos.filter((p) => p.messageId === id); }
  protected note(n: string) { return NOTES[n] ?? n; }

  private async run(fn: () => Promise<AgencyReportDetailDto>, done: string) {
    this.busy.set(true);
    try {
      this.report.data.set(await fn());
      this.toasts.show(done);
      return true;
    } catch (e) {
      const p = problem(e);
      this.toasts.error(p.code === 'invalid_transition' ? 'Ce changement de statut n’est pas autorisé.' : p.detail ?? 'L’opération a échoué.');
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  async move() {
    if (await this.run(() => this.api.changeStatus(this.id(), this.target()!, this.statusNote.trim()), 'Statut mis à jour')) {
      this.target.set(null);
      this.statusNote = '';
    }
  }

  async dispatch() {
    const at = new Date(this.when);
    if (isNaN(at.getTime())) return this.toasts.error('Date invalide.');
    if (await this.run(() => this.api.dispatch(this.id(), this.techId, at.toISOString(), this.dispatchNote.trim()), 'Intervention planifiée')) {
      this.techId = ''; this.when = ''; this.dispatchNote = '';
    }
  }

  async ask() {
    if (await this.run(() => this.api.requestInfo(this.id(), this.question.trim()), 'Question envoyée au résident')) this.question = '';
  }

  async send() {
    if (!this.message.trim() && !this.photos().length) return this.toasts.error('Écrivez un message ou ajoutez une photo.');
    if (await this.run(() => this.api.agencyMessage(this.id(), this.message.trim(), this.photos()), 'Message envoyé')) {
      this.message = '';
      this.photos.set([]);
    }
  }
}
