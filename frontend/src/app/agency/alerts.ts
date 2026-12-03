import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Api } from '../core/api.service';
import { AgencyReportSummaryDto } from '../core/models';
import { Realtime, RealtimeEvent } from '../core/realtime.service';

export type AlertKind = 'new_report' | 'resident_reply' | 'reopened' | 'feedback';
export interface AgencyAlert {
  id: string; kind: AlertKind; reportId: string; reference: string; title: string; urgent: boolean; rating: number | null; at: string; read: boolean;
}
export const ALERT_LABEL: Record<AlertKind, string> = {
  new_report: 'Nouveau signalement',
  resident_reply: 'Réponse d’un résident',
  reopened: 'Problème toujours présent',
  feedback: 'Nouvel avis',
};
const SOUND_KEY = 'immo.agency.sound';

function beep(urgent: boolean) {
  try {
    const ctx = new AudioContext();
    for (const start of urgent ? [0, 0.22] : [0]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = urgent ? 880 : 660;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + start);
      g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + 0.18);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + start);
      o.stop(ctx.currentTime + start + 0.2);
    }
    setTimeout(() => void ctx.close(), 800);
  } catch { /* audio indisponible avant toute interaction */ }
}

/**
 * Alertes en direct de l’espace agence, alimentées par le flux SSE /api/stream :
 * nouveaux signalements, réponses, relances et avis des résidents. Son et notifications
 * du navigateur en option ; `tick` prévient les pages ouvertes qu’elles doivent se recharger.
 */
@Injectable({ providedIn: 'root' })
export class AgencyAlerts {
  private readonly api = inject(Api);
  private readonly realtime = inject(Realtime);
  private readonly router = inject(Router);
  readonly link = this.realtime.link;
  readonly alerts = signal<AgencyAlert[]>([]);
  readonly toasts = signal<AgencyAlert[]>([]);
  readonly unread = signal(0);
  readonly tick = signal(0);
  readonly sound = signal(this.readSound());
  readonly permission = signal<NotificationPermission | 'unsupported'>(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
  private started = false;

  private readSound() { try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch { return true; } }

  start() {
    if (this.started) return;
    this.started = true;
    this.realtime.start();
    this.realtime.events.subscribe((e) => void this.handle(e));
  }

  stop() {
    this.started = false;
    this.realtime.stop();
    this.alerts.set([]);
    this.unread.set(0);
  }

  setSound(on: boolean) {
    this.sound.set(on);
    try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off'); } catch { /* rien */ }
  }

  async enableBrowserNotifications() {
    if (typeof Notification === 'undefined') return;
    this.permission.set(await Notification.requestPermission());
  }

  markAllRead() { this.alerts.update((l) => l.map((a) => ({ ...a, read: true }))); this.unread.set(0); }
  markRead(id: string) {
    this.alerts.update((l) => l.map((a) => (a.id === id ? { ...a, read: true } : a)));
    this.unread.set(this.alerts().filter((a) => !a.read).length);
  }
  dismissToast(id: string) { this.toasts.update((l) => l.filter((a) => a.id !== id)); }

  private async handle(e: RealtimeEvent) {
    this.tick.update((n) => n + 1);
    if (!e.reportId || (e.type !== 'report_created' && e.type !== 'resident_activity')) return;
    let s: AgencyReportSummaryDto;
    try { s = (await this.api.agencyReport(e.reportId)).summary; } catch { return; }
    const kind: AlertKind = e.type === 'report_created' ? 'new_report'
      : s.residentActivity === 'FEEDBACK' ? 'feedback' : s.residentActivity === 'REOPEN' ? 'reopened' : 'resident_reply';
    const alert: AgencyAlert = {
      id: crypto.randomUUID(), kind, reportId: s.id, reference: s.reference, title: s.title, urgent: s.urgency === 'URGENT',
      rating: kind === 'feedback' ? s.feedbackRating : null, at: new Date().toISOString(), read: false,
    };
    this.alerts.update((l) => [alert, ...l].slice(0, 100));
    this.unread.update((n) => n + 1);
    this.toasts.update((l) => [alert, ...l].slice(0, 4));
    setTimeout(() => this.dismissToast(alert.id), alert.urgent ? 15_000 : 8_000);
    if (this.sound()) beep(alert.urgent);
    if (this.permission() === 'granted' && document.hidden) {
      const n = new Notification(`${ALERT_LABEL[kind]} — ${alert.reference}`, { body: alert.title, tag: alert.id });
      n.onclick = () => { window.focus(); void this.router.navigate(['/agence/signalements', alert.reportId]); };
    }
  }
}
