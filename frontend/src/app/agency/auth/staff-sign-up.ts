import { PasswordReveal } from '../../shared/password-reveal';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { problem } from '../../core/http';
import { StaffLayout } from './staff-layout';

@Component({
  selector: 'app-staff-sign-up',
  imports: [PasswordReveal, FormsModule, RouterLink, StaffLayout],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-staff-layout title="Demander un accès" subtitle="Un administrateur de l’agence validera votre compte.">
      <form class="space-y-4" (ngSubmit)="submit()">
        <div><label class="label" for="n">Nom complet</label><input id="n" name="n" class="input" maxlength="120" autocomplete="name" required [(ngModel)]="fullName" /></div>
        <div><label class="label" for="e">E-mail professionnel</label><input id="e" name="e" class="input" type="email" maxlength="254" autocomplete="email" required [(ngModel)]="email" /></div>
        <div><label class="label" for="p">Mot de passe</label><app-password-reveal><input #pw id="p" name="p" class="input" type="password" minlength="8" maxlength="128" autocomplete="new-password" required [(ngModel)]="password" /></app-password-reveal>
          <p class="hint">Au moins 8 caractères.</p></div>
        @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
        <button type="submit" class="btn-primary w-full" [disabled]="busy()">Envoyer la demande</button>
      </form>
      <p class="mt-6 text-center text-sm text-muted">Déjà un compte ? <a routerLink="/agence/connexion" class="font-bold text-brand-ink hover:underline">Se connecter</a></p>
    </app-staff-layout>`,
})
export class StaffSignUp {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  fullName = '';
  email = '';
  password = '';
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  async submit() {
    if (!this.fullName.trim()) return this.error.set('Indiquez votre nom.');
    if (this.password.length < 8) return this.error.set('Le mot de passe doit contenir au moins 8 caractères.');
    this.busy.set(true);
    this.error.set('');
    try {
      const user = await this.auth.registerStaff({ fullName: this.fullName.trim(), email: this.email.trim(), password: this.password });
      void this.router.navigateByUrl(this.auth.home(user));
    } catch (e) {
      const p = problem(e);
      this.error.set(p.code === 'email_taken' ? 'Un compte existe déjà avec cette adresse.' : p.status === 400 ? 'Adresse e-mail invalide.' : 'Une erreur est survenue.');
    } finally {
      this.busy.set(false);
    }
  }
}
