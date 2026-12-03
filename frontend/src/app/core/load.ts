import { signal } from '@angular/core';
import { errorKey } from './http';

/** Chargement asynchrone avec états « en cours », « erreur » et rechargement. */
export class Loader<T> {
  readonly data = signal<T | undefined>(undefined);
  readonly error = signal<string | null>(null);
  readonly loading = signal(false);

  constructor(private readonly fetcher: () => Promise<T>) {}

  async load(silent = false): Promise<void> {
    if (!silent) this.loading.set(true);
    this.error.set(null);
    try {
      this.data.set(await this.fetcher());
    } catch (e) {
      if (!silent || this.data() === undefined) this.error.set(errorKey(e));
    } finally {
      this.loading.set(false);
    }
  }
}
