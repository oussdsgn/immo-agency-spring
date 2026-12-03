import { Injectable, inject, signal } from '@angular/core';
import { filter } from 'rxjs';
import { Api } from '../core/api.service';
import { PropertyDto } from '../core/models';
import { Realtime } from '../core/realtime.service';

/**
 * État partagé de l’espace résident : logements et nombre de notifications non lues.
 * Les événements temps réel « notification » incrémentent le compteur et préviennent les pages ouvertes.
 */
@Injectable({ providedIn: 'root' })
export class ResidentStore {
  private readonly api = inject(Api);
  private readonly realtime = inject(Realtime);
  readonly unread = signal(0);
  readonly properties = signal<PropertyDto[] | null>(null);
  /** Incrémenté à chaque mise à jour reçue : les pages le lisent pour se recharger. */
  readonly tick = signal(0);
  private started = false;

  start() {
    if (this.started) return;
    this.started = true;
    this.realtime.start();
    this.realtime.events.pipe(filter((e) => e.type === 'notification')).subscribe(() => {
      this.tick.update((n) => n + 1);
      void this.refreshUnread();
    });
    void this.refreshUnread();
  }

  stop() {
    this.started = false;
    this.realtime.stop();
    this.properties.set(null);
    this.unread.set(0);
  }

  async refreshUnread() {
    try {
      const list = await this.api.notifications();
      this.unread.set(list.filter((n) => !n.read).length);
    } catch { /* hors ligne : le compteur reste tel quel */ }
  }

  async loadProperties(force = false): Promise<PropertyDto[]> {
    if (!force && this.properties()) return this.properties()!;
    const list = await this.api.properties();
    this.properties.set(list);
    return list;
  }
}
