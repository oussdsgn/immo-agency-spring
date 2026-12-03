import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { ApiProblem } from './models';

/** Ajoute le jeton aux appels de l’API (et seulement à ceux-là) ; une réponse 401 ferme la session. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();
  const toApi = req.url.startsWith(environment.apiUrl);
  const request = token && toApi ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(request).pipe(
    catchError((e: unknown) => {
      if (e instanceof HttpErrorResponse && e.status === 401 && token && !req.url.endsWith('/auth/me')) auth.logout();
      // Agence suspendue pendant la session : l’agent est conduit vers l’écran d’explication.
      if (e instanceof HttpErrorResponse && e.status === 403 && (e.error as Partial<ApiProblem> | null)?.code === 'agency_suspended') {
        void auth.refresh().then(() => router.navigateByUrl('/agence/suspendue'));
      }
      return throwError(() => e);
    }),
  );
};

/** Lit le ProblemDetail renvoyé par l’API (code, champs invalides). */
export function problem(e: unknown): ApiProblem {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return { status: 0, code: 'network' };
    const body = (e.error ?? {}) as Partial<ApiProblem>;
    return { status: e.status, code: body.code, detail: body.detail, fields: body.fields };
  }
  return { status: -1, code: 'unknown' };
}

/** Clé de traduction d’erreur adaptée à la réponse. */
export function errorKey(e: unknown): string {
  const p = problem(e);
  if (p.status === 0) return 'errors.network';
  if (p.status === 401) return 'auth.invalidCredentials';
  if (p.code === 'invalid_token') return 'auth.resetInvalid';
  if (p.status === 404) return 'errors.not_found';
  if (p.status === 429) return 'errors.tooMany';
  if (p.code === 'email_taken') return 'auth.emailTaken';
  if (p.code === 'invalid_code') return 'errors.invalidCode';
  if (p.code === 'invalid_photo') return 'validation.photoInvalid';
  if (p.status === 400) return 'errors.validation';
  return 'errors.unknown';
}
