import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Logo IMMO Agency : toujours en caractères latins, de gauche à droite. */
@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="inline-flex items-center gap-2" dir="ltr">
      <span class="sr-only">IMMO Agency</span>
      <img src="logo-mark.webp" alt="" aria-hidden="true" class="shrink-0 object-contain" [class]="large() ? 'size-14' : 'size-9'" />
      <span class="flex flex-col font-sans leading-none" aria-hidden="true">
        <span class="font-extrabold tracking-tight text-brand-blue" [class]="large() ? 'text-3xl' : 'text-[1.1875rem]'">IMMO</span>
        <span class="font-semibold text-brand" [class]="large() ? 'mt-1 text-xs tracking-[0.42em]' : 'mt-0.5 text-[0.5625rem] tracking-[0.38em]'">AGENCY</span>
      </span>
    </span>`,
})
export class Logo {
  readonly large = input(false);
}
