import { DestroyRef, Injectable, inject } from '@angular/core';
import { Location } from '@angular/common';
import { Router } from '@angular/router';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { App } from '@capacitor/app';

/** Home screens: a back gesture here puts the app in the background instead of closing it. */
const ROOTS = ['/', '/agence', '/admin', '/bienvenue', '/connexion', '/agence/connexion'];

/**
 * Android back gesture / back button in the installed app.
 * Without this, Capacitor closes the app on the first back swipe.
 * Order: close an open dialog → go back in the app's history → from a home screen, minimise.
 */
@Injectable({ providedIn: 'root' })
export class BackButton {
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  start() {
    if (!Capacitor.isNativePlatform()) return;
    let handle: PluginListenerHandle | undefined;
    App.addListener('backButton', ({ canGoBack }) => this.onBack(canGoBack)).then((h) => (handle = h));
    inject(DestroyRef, { optional: true })?.onDestroy(() => handle?.remove());
  }

  private onBack(canGoBack: boolean) {
    const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]');
    if (dialogs.length) {
      const top = dialogs[dialogs.length - 1];
      // Same path as the Escape key, so the dialog's own cancel logic runs.
      if (top.dispatchEvent(new Event('cancel', { cancelable: true }))) top.close();
      return;
    }
    const path = this.router.url.split(/[?#]/)[0];
    if (canGoBack && !ROOTS.includes(path)) this.location.back();
    else if (!ROOTS.includes(path)) this.router.navigateByUrl(this.home(path), { replaceUrl: true });
    else App.minimizeApp();
  }

  private home(path: string) {
    if (path.startsWith('/admin')) return '/admin';
    if (path.startsWith('/agence')) return '/agence';
    return '/';
  }
}
