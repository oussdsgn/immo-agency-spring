import { ChangeDetectionStrategy, Component, inject, input, model, signal } from '@angular/core';
import { I18n } from '../core/i18n/i18n.service';
import { PhotoUpload } from '../core/models';
import { preparePhoto } from '../core/photos';
import { Icon } from '../shared/icon';

/** Sélection de photos (appareil photo ou galerie), avec aperçu et suppression. */
@Component({
  selector: 'app-photo-picker',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap gap-2">
      @for (p of photos(); track p.dataUrl; let i = $index) {
        <div class="relative size-20 overflow-hidden rounded-control border border-line">
          <img [src]="p.dataUrl" [alt]="p.name" class="size-full object-cover" />
          <button type="button" class="absolute end-1 top-1 grid size-6 place-items-center rounded-full bg-ink/75 text-white"
            [attr.aria-label]="i18n.t('newReport.removePhoto')" (click)="remove(i)"><app-icon name="X" [size]="14" /></button>
        </div>
      }
      @if (photos().length < max()) {
        <label class="grid size-20 cursor-pointer place-items-center rounded-control border border-dashed border-line-strong bg-surface text-muted hover:bg-sunken">
          @if (busy()) { <app-icon name="LoaderCircle" class="animate-spin" /> } @else { <app-icon name="Camera" [size]="22" /> }
          <span class="sr-only">{{ i18n.t('newReport.addPhoto') }}</span>
          <input type="file" accept="image/*" class="sr-only" multiple (change)="add($event)" [disabled]="busy()" />
        </label>
      }
    </div>
    @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }`,
})
export class PhotoPicker {
  protected readonly i18n = inject(I18n);
  readonly photos = model<PhotoUpload[]>([]);
  readonly max = input(4);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  async add(e: Event) {
    const inputEl = e.target as HTMLInputElement;
    const files = Array.from(inputEl.files ?? []);
    inputEl.value = '';
    this.error.set('');
    const room = this.max() - this.photos().length;
    if (files.length > room) this.error.set(this.i18n.t('validation.photoLimit', { max: this.max() }));
    this.busy.set(true);
    for (const f of files.slice(0, room)) {
      try {
        const p = await preparePhoto(f);
        this.photos.update((l) => [...l, p]);
      } catch (err) {
        this.error.set(this.i18n.t(`validation.${(err as Error).message === 'photoTooLarge' ? 'photoTooLarge' : 'photoInvalid'}`));
      }
    }
    this.busy.set(false);
  }

  remove(i: number) { this.photos.update((l) => l.filter((_, j) => j !== i)); }
}
