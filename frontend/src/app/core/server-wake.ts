import { Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment';

/**
 * L’API gratuite (Render) s’endort après quelques minutes sans visite et met jusqu’à une minute à repartir.
 * On la réveille dès l’ouverture de l’application, pendant que la personne tape ses identifiants,
 * et on signale à l’écran qu’elle démarre quand une requête doit attendre.
 */
@Injectable({ providedIn: 'root' })
export class ServerWake {
  /** Vrai pendant qu’une requête attend que le serveur se réveille. */
  readonly waking = signal(false);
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
