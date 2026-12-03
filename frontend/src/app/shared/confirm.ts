import { ChangeDetectionStrategy, Component, ElementRef, Injectable, effect, inject, signal, viewChild } from '@angular/core';
import { Icon } from './icon';

export interface ConfirmOptions {
  title: string;
  message?: string;
  /** Libellé du bouton de confirmation (« Supprimer », « Abandonner »…). */
  confirmLabel?: string;
  cancelLabel?: string;
  /** Action destructrice : bouton rouge, focus initial sur « Annuler ». */
  danger?: boolean;
}

interface Pending extends ConfirmOptions { resolve: (ok: boolean) => void }

/**
 * Confirmation avant une action irréversible, à la place de window.confirm() :
 * fenêtre modale accessible (dialog natif, Échap = annuler), aux couleurs de l’application.
 */
@Injectable({ providedIn: 'root' })
export class Confirm {
  readonly pending = signal<Pending | null>(null);

  ask(options: ConfirmOptions): Promise<boolean> {
    this.pending()?.resolve(false);
    return new Promise((resolve) => this.pending.set({ ...options, resolve }));
  }

  close(ok: boolean) {
    const p = this.pending();
    this.pending.set(null);
    p?.resolve(ok);
  }
}

@Component({
  selector: 'app-confirm',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg class="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-sheet border border-line bg-surface p-0 text-ink shadow-raised backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]"
      aria-labelledby="confirm-title" (cancel)="$event.preventDefault(); confirm.close(false)" (click)="backdrop($event)">
      @if (confirm.pending(); as p) {
        <div class="p-5 sm:p-6">
          <div class="flex gap-3">
            @if (p.danger) {
              <span class="grid size-10 shrink-0 place-items-center rounded-full bg-danger-soft text-danger-ink"><app-icon name="TriangleAlert" [size]="20" /></span>
            }
            <div class="min-w-0">
              <h2 id="confirm-title" class="text-lg font-bold text-ink">{{ p.title }}</h2>
              @if (p.message) { <p class="mt-1 text-sm text-ink-soft">{{ p.message }}</p> }
            </div>
          </div>
          <div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button #cancelBtn type="button" class="btn-secondary" (click)="confirm.close(false)">{{ p.cancelLabel ?? 'Annuler' }}</button>
            <button #okBtn type="button" [class]="p.danger ? 'btn-danger bg-danger-ink! text-white! hover:bg-danger-ink/90!' : 'btn-primary'"
              (click)="confirm.close(true)">{{ p.confirmLabel ?? 'Confirmer' }}</button>
          </div>
        </div>
      }
    </dialog>`,
})
export class ConfirmHost {
  protected readonly confirm = inject(Confirm);
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  private readonly cancelBtn = viewChild<ElementRef<HTMLButtonElement>>('cancelBtn');
  private readonly okBtn = viewChild<ElementRef<HTMLButtonElement>>('okBtn');

  constructor() {
    effect(() => {
      const p = this.confirm.pending();
      const d = this.dlg().nativeElement;
      if (p && !d.open) {
        d.showModal();
        // Action destructrice : le focus part sur « Annuler » (Entrée ne supprime pas par mégarde).
        queueMicrotask(() => (p.danger ? this.cancelBtn() : this.okBtn())?.nativeElement.focus());
      } else if (!p && d.open) {
        d.close();
      }
    });
  }

  protected backdrop(e: MouseEvent) {
    if (e.target === this.dlg().nativeElement) this.confirm.close(false);
  }
}
