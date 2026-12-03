import { Injectable, OnDestroy, inject, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

export interface RealtimeEvent { type: string; reportId: string | null }
export type LinkState = 'connecting' | 'live' | 'offline';

/**
 * Flux temps réel (Server-Sent Events) de /api/stream.
 * EventSource ne permet pas d’envoyer l’en-tête Authorization : on lit donc le flux avec fetch
 * et un ReadableStream, et on se reconnecte avec un délai croissant en cas de coupure.
 */
@Injectable({ providedIn: 'root' })
export class Realtime implements OnDestroy {
  private readonly auth = inject(AuthService);
  readonly events = new Subject<RealtimeEvent>();
  readonly link = signal<LinkState>('offline');
  private controller: AbortController | null = null;
  private retry = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;

  start() {
    if (this.controller) return;
    void this.connect();
  }

  stop() {
    this.controller?.abort();
    this.controller = null;
    if (this.timer) clearTimeout(this.timer);
    this.link.set('offline');
  }

  ngOnDestroy() { this.stop(); }

  private async connect() {
    const token = this.auth.token();
    if (!token) return;
    const controller = new AbortController();
    this.controller = controller;
    this.link.set('connecting');
    try {
      const res = await fetch(`${environment.apiUrl}/stream`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
        signal: controller.signal,
      });
      if (!res.ok || !res.body) throw new Error(String(res.status));
      this.link.set('live');
      this.retry = 0;
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        let idx: number;
        while ((idx = buffer.indexOf('\n\n')) >= 0) {
          this.dispatch(buffer.slice(0, idx));
          buffer = buffer.slice(idx + 2);
        }
      }
      throw new Error('closed');
    } catch {
      if (controller.signal.aborted) return;
      this.link.set('offline');
      this.controller = null;
      const delay = Math.min(30_000, 1000 * 2 ** this.retry++);
      this.timer = setTimeout(() => void this.connect(), delay);
    }
  }

  private dispatch(block: string) {
    const data = block.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('\n');
    if (!data) return;
    try {
      const e = JSON.parse(data) as RealtimeEvent;
      if (e && typeof e.type === 'string') this.events.next(e);
    } catch { /* message non JSON ignoré */ }
  }
}
