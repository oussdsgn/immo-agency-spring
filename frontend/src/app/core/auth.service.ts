import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthResponse, LoginRequest, RegisterResidentRequest, RegisterStaffRequest, UserDto } from './models';

const TOKEN_KEY = 'immo.token';

/**
 * Session : jeton JWT émis par l’API et compte connecté.
 * Le jeton est conservé dans le stockage local de l’appareil (WebView Capacitor ou navigateur)
 * et ajouté à chaque requête par l’intercepteur. Le rôle affiché vient toujours de l’API (/me).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly api = environment.apiUrl;

  readonly token = signal<string | null>(this.readToken());
  readonly user = signal<UserDto | null>(null);
  readonly ready = signal(false);
  readonly isStaff = computed(() => ['AGENT', 'ADMIN'].includes(this.user()?.role ?? ''));
  readonly isAdmin = computed(() => this.user()?.role === 'ADMIN');

  private readToken(): string | null {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  }

  private save(res: AuthResponse) {
    try { localStorage.setItem(TOKEN_KEY, res.token); } catch { /* session en mémoire seulement */ }
    this.token.set(res.token);
    this.user.set(res.user);
    this.ready.set(true);
    return res.user;
  }

  /** Recharge le compte au démarrage ; un jeton invalide ou expiré est oublié. */
  async restore(): Promise<UserDto | null> {
    if (this.ready()) return this.user();
    if (this.token()) {
      try {
        this.user.set(await firstValueFrom(this.http.get<UserDto>(`${this.api}/auth/me`)));
      } catch {
        this.clear();
      }
    }
    this.ready.set(true);
    return this.user();
  }

  async refresh() {
    this.user.set(await firstValueFrom(this.http.get<UserDto>(`${this.api}/auth/me`)));
  }

  login(body: LoginRequest) {
    return firstValueFrom(this.http.post<AuthResponse>(`${this.api}/auth/login`, body)).then((r) => this.save(r));
  }
  register(body: RegisterResidentRequest) {
    return firstValueFrom(this.http.post<AuthResponse>(`${this.api}/auth/register`, body)).then((r) => this.save(r));
  }
  registerStaff(body: RegisterStaffRequest) {
    return firstValueFrom(this.http.post<AuthResponse>(`${this.api}/auth/register-staff`, body)).then((r) => this.save(r));
  }
  async bootstrapAdmin(): Promise<boolean> {
    const r = await firstValueFrom(this.http.post<{ promoted: boolean }>(`${this.api}/auth/bootstrap-admin`, {}));
    if (r.promoted) await this.refresh();
    return r.promoted;
  }
  requestReset(email: string) {
    return firstValueFrom(this.http.post<void>(`${this.api}/auth/password-reset/request`, { email }));
  }
  confirmReset(token: string, password: string) {
    return firstValueFrom(this.http.post<void>(`${this.api}/auth/password-reset/confirm`, { token, password }));
  }

  clear() {
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* rien */ }
    this.token.set(null);
    this.user.set(null);
  }

  logout() {
    const role = this.user()?.role;
    this.clear();
    void this.router.navigateByUrl(role === 'ADMIN' ? '/admin/connexion' : role === 'AGENT' ? '/agence/connexion' : '/connexion');
  }

  /** Page d’accueil selon le rôle. */
  home(user = this.user()): string {
    if (!user) return '/connexion';
    if (user.role === 'ADMIN') return '/admin';
    if (user.role === 'AGENT') return user.agencyActive === false ? '/agence/suspendue' : '/agence';
    if (user.role === 'PENDING_STAFF') return '/agence/en-attente';
    return '/';
  }
}
