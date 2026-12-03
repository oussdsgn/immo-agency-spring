import { ChangeDetectionStrategy, Component, Injectable, inject, signal } from '@angular/core';

export interface Toast { id: number; text: string; tone: 'success' | 'error' | 'info' }

/** Messages éphémères (« Message envoyé », erreurs…). */
@Injectable({ providedIn: 'root' })
export class Toasts {
  readonly items = signal<Toast[]>([]);
  private seq = 0;
  show(text: string, tone: Toast['tone'] = 'success') {
    const id = ++this.seq;
    this.items.update((l) => [...l, { id, text, tone }]);
    setTimeout(() => this.dismiss(id), 4200);
  }
  error(text: string) { this.show(text, 'error'); }
  dismiss(id: number) { this.items.update((l) => l.filter((t) => t.id !== id)); }
}

@Component({
  selector: 'app-toasts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
      @for (t of toasts.items(); track t.id) {
        <button type="button" (click)="toasts.dismiss(t.id)"
          class="pointer-events-auto animate-fade-up rounded-control px-4 py-3 text-sm font-semibold shadow-raised"
          [class]="t.tone === 'error' ? 'bg-danger-ink text-white' : t.tone === 'info' ? 'bg-ink text-white' : 'bg-success-ink text-white'">
          {{ t.text }}
        </button>
      }
    </div>`,
})
export class ToastHost {
  protected readonly toasts = inject(Toasts);
}
