import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Logo IMMO Agency : toujours en caractères latins, de gauche à droite. */
@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (stacked()) {
      <span class="inline-flex flex-col items-center" dir="ltr">
        <span class="sr-only">IMMO Agency</span>
        <img src="logo-mark.svg" alt="" aria-hidden="true" class="size-20 shrink-0 object-contain drop-shadow-[0_10px_18px_rgba(47,99,170,0.18)]" />
        <span class="mt-3 flex flex-col items-center font-sans leading-none" aria-hidden="true">
          <span class="text-[2rem] font-extrabold tracking-tight text-brand-blue">IMMO</span>
          <span class="mt-1.5 ps-[0.42em] text-xs font-semibold tracking-[0.42em] text-brand">AGENCY</span>
        </span>
      </span>
    } @else {
    <span class="inline-flex items-center gap-2" dir="ltr">
      <span class="sr-only">IMMO Agency</span>
      <img src="logo-mark.svg" alt="" aria-hidden="true" class="shrink-0 object-contain" [class]="large() ? 'size-14' : 'size-9'" />
      <span class="flex flex-col font-sans leading-none" aria-hidden="true">
        <span class="font-extrabold tracking-tight text-brand-blue" [class]="large() ? 'text-3xl' : 'text-[1.1875rem]'">IMMO</span>
        <span class="font-semibold text-brand" [class]="large() ? 'mt-1 text-xs tracking-[0.42em]' : 'mt-0.5 text-[0.5625rem] tracking-[0.38em]'">AGENCY</span>
      </span>
    </span>
    }`,
})
export class Logo {
  readonly large = input(false);
  /** Logo vertical (symbole au-dessus du nom), centré : écrans d’accueil et de connexion. */
  readonly stacked = input(false);
}
