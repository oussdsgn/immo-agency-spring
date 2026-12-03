import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18n, Vars } from './i18n.service';

/** {{ 'reports.title' | t }} — impur pour suivre le changement de langue. */
@Pipe({ name: 't', pure: false })
export class TPipe implements PipeTransform {
  private readonly i18n = inject(I18n);
  transform(key: string, vars?: Vars): string {
    return this.i18n.t(key, vars);
  }
}
