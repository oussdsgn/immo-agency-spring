import { Injectable, computed, signal } from '@angular/core';
import { environment } from '../../environments/environment';

/**
 * L’API gratuite (Render) s’endort après quelques minutes sans visite et met jusqu’à une minute à repartir.
 * On la réveille dès l’ouverture de l’application, pendant que la personne tape ses identifiants,
 * et on signale à l’écran qu’elle démarre quand une requête doit attendre.
 */
@Injectable({ providedIn: 'root' })
export class ServerWake {
  private readonly pending = signal(0);
  /** Vrai pendant qu’au moins une requête attend que le serveur se réveille. */
  readonly waking = computed(() => this.pending() > 0);
  begin() { this.pending.update((n) => n + 1); }
  end() { this.pending.update((n) => Math.max(0, n - 1)); }
  private lastPing = 0;

  start() {
    this.ping();
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && this.ping());
  }

  /** Requête légère, sans CORS ni jeton : seul compte le fait de réveiller le serveur. */
  ping() {
    const now = Date.now();
    if (now - this.lastPing < 60_000) return;
    this.lastPing = now;
    const root = environment.apiUrl.replace(/\/api\/?$/, '');
    fetch(`${root}/actuator/health`, { mode: 'no-cors', cache: 'no-store' }).catch(() => undefined);
  }
}
