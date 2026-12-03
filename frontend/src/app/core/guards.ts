import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Espace résident : connecté avec le rôle RESIDENT. */
export const residentGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = await auth.restore();
  if (!user) return router.parseUrl(seenOnboarding() ? '/connexion' : '/bienvenue');
  return user.role === 'RESIDENT' ? true : router.parseUrl(auth.home(user));
};

/** Espace agence : AGENT ou ADMIN (l’API revérifie le rôle à chaque appel). */
export const staffGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = await auth.restore();
  if (!user) return router.parseUrl('/agence/connexion');
  if (user.role === 'AGENT' && user.agencyActive === false) return router.parseUrl('/agence/suspendue');
  return auth.isStaff() ? true : router.parseUrl(auth.home(user));
};

/** Agent dont l’agence est suspendue par l’administrateur. */
export const suspendedGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const user = await auth.restore();
  return user?.role === 'AGENT' && user.agencyActive === false ? true : inject(Router).parseUrl(auth.home(user));
};

/** Espace administration : ADMIN uniquement (l’API revérifie le rôle sur /api/admin). */
export const adminGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = await auth.restore();
  if (!user) return router.parseUrl('/admin/connexion');
  return auth.isAdmin() ? true : router.parseUrl(auth.home(user));
};

export const pendingGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const user = await auth.restore();
  return user?.role === 'PENDING_STAFF' ? true : inject(Router).parseUrl(auth.home(user));
};

/** Pages de connexion : un utilisateur déjà connecté est renvoyé vers son espace. */
export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const user = await auth.restore();
  return user ? inject(Router).parseUrl(auth.home(user)) : true;
};

export function seenOnboarding(): boolean {
  try { return localStorage.getItem('immo.onboarded') === '1'; } catch { return true; }
}
export function markOnboarded() {
  try { localStorage.setItem('immo.onboarded', '1'); } catch { /* rien */ }
}
