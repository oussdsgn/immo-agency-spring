import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { I18n } from './core/i18n/i18n.service';
import { BackButton } from './core/back-button';
import { ServerWake } from './core/server-wake';
import { ConfirmHost } from './shared/confirm';
import { ToastHost } from './shared/toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastHost, ConfirmHost],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<router-outlet /><app-toasts /><app-confirm />`,
})
export class App {
  // Instancié dès le démarrage pour appliquer la langue et le sens d’écriture.
  protected readonly i18n = inject(I18n);

  constructor() {
    inject(BackButton).start();
    inject(ServerWake).start();
  }
}
