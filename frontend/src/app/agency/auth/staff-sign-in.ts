import { PasswordReveal } from '../../shared/password-reveal';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { problem } from '../../core/http';
import { ServerWake } from '../../core/server-wake';
import { StaffLayout } from './staff-layout';

@Component({
  selector: 'app-staff-sign-in',
  imports: [PasswordReveal, FormsModule, RouterLink, StaffLayout],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-staff-layout [title]="admin ? 'Administration' : 'Connexion'" [subtitle]="admin ? 'Accès réservé à l’administrateur.' : 'Accès réservé à l’équipe de l’agence.'" [area]="admin ? 'Administration' : 'Espace agence'">
      <form class="space-y-4" (ngSubmit)="submit()">
        <div><label class="label" for="email">E-mail</label><input id="email" name="email" class="input" type="email" autocomplete="email" required [(ngModel)]="email" /></div>
        <div>
          <div class="flex items-baseline justify-between"><label class="label" for="pw">Mot de passe</label>
            <a routerLink="/mot-de-passe-oublie" class="text-xs link">Mot de passe oublié ?</a></div>
          <app-password-reveal><input #pw id="pw" name="pw" class="input" type="password" autocomplete="current-password" required [(ngModel)]="password" /></app-password-reveal>
        </div>
        @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
        <button type="submit" class="btn-primary w-full" [disabled]="busy() || !email || !password">{{ busy() ? 'Connexion…' : 'Se connecter' }}</button>
        @if (busy() && wake.waking()) { <p class="text-center text-sm text-muted" role="status">Le serveur se réveille, cela peut prendre une à deux minutes…</p> }
      </form>
      @if (admin) {
        <p class="mt-6 text-center text-sm text-muted">Membre de l’équipe ? <a routerLink="/agence/connexion" class="font-bold text-brand-ink hover:underline">Espace agence</a></p>
      } @else {
        <p class="mt-6 text-center text-sm text-muted">Nouveau dans l’équipe ? <a routerLink="/agence/inscription" class="font-bold text-brand-ink hover:underline">Demander un accès</a></p>
      }
    </app-staff-layout>`,
})
export class StaffSignIn {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly wake = inject(ServerWake);
  /** Même formulaire pour /agence/connexion et /admin/connexion. */
  protected readonly admin = inject(ActivatedRoute).snapshot.data['area'] === 'admin';
  email = '';
  password = '';
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  async submit() {
    this.busy.set(true);
    this.error.set('');
    try {
      const user = await this.auth.login({ email: this.email.trim(), password: this.password });
      if (user.role === 'RESIDENT') {
        this.auth.clear();
        this.error.set('Ce compte est un compte résident : utilisez l’application résident.');
        return;
      }
      if (this.admin && user.role !== 'ADMIN') {
        this.auth.clear();
        this.error.set('Ce compte n’a pas accès à l’administration : utilisez l’espace agence.');
        return;
      }
      void this.router.navigateByUrl(this.auth.home(user));
    } catch (e) {
      const p = problem(e);
      this.error.set(p.status === 0 ? 'Connexion au serveur impossible.' : p.status === 429 ? 'Trop de tentatives. Réessayez dans quelques minutes.' : 'E-mail ou mot de passe incorrect.');
    } finally {
      this.busy.set(false);
    }
  }
}
