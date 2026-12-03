import { Routes } from '@angular/router';
import { adminGuard, guestGuard, pendingGuard, residentGuard, staffGuard, suspendedGuard } from './core/guards';

/**
 * Une seule application, deux espaces :
 *  - « / »        : espace résident (rôle RESIDENT) — aussi empaqueté en APK avec Capacitor ;
 *  - « /agence »  : espace agence, le travail quotidien (rôles AGENT et ADMIN) ;
 *  - « /admin »   : administration — comptes, rôles, structure des immeubles, chiffres clés (ADMIN).
 * Les gardes ne servent qu’à l’ergonomie : l’API Spring revérifie le rôle à chaque requête.
 */
export const routes: Routes = [
  { path: 'bienvenue', loadComponent: () => import('./auth/onboarding').then((m) => m.Onboarding) },
  { path: 'connexion', canActivate: [guestGuard], loadComponent: () => import('./auth/sign-in').then((m) => m.SignIn) },
  { path: 'inscription', canActivate: [guestGuard], loadComponent: () => import('./auth/sign-up').then((m) => m.SignUp) },
  { path: 'mot-de-passe-oublie', loadComponent: () => import('./auth/forgot').then((m) => m.Forgot) },
  { path: 'reinitialiser', loadComponent: () => import('./auth/reset').then((m) => m.Reset) },

  { path: 'agence/connexion', canActivate: [guestGuard], loadComponent: () => import('./agency/auth/staff-sign-in').then((m) => m.StaffSignIn) },
  { path: 'agence/inscription', canActivate: [guestGuard], loadComponent: () => import('./agency/auth/staff-sign-up').then((m) => m.StaffSignUp) },
  { path: 'agence/suspendue', canActivate: [suspendedGuard], loadComponent: () => import('./agency/auth/suspended').then((m) => m.Suspended) },
  { path: 'agence/en-attente', canActivate: [pendingGuard], loadComponent: () => import('./agency/auth/pending').then((m) => m.Pending) },
  {
    path: 'agence',
    canActivate: [staffGuard],
    loadComponent: () => import('./agency/shell').then((m) => m.AgencyShell),
    children: [
      { path: '', loadComponent: () => import('./agency/overview').then((m) => m.Overview) },
      { path: 'signalements', loadComponent: () => import('./agency/reports').then((m) => m.AgencyReports) },
      { path: 'signalements/:id', loadComponent: () => import('./agency/report-detail').then((m) => m.AgencyReportDetail) },
      { path: 'interventions', loadComponent: () => import('./agency/dispatch').then((m) => m.Dispatch) },
      { path: 'immeubles', loadComponent: () => import('./agency/residences').then((m) => m.Residences) },
      { path: 'immeubles/:id', loadComponent: () => import('./agency/residence-detail').then((m) => m.ResidenceDetail) },
      { path: 'techniciens', loadComponent: () => import('./agency/technicians').then((m) => m.Technicians) },
      { path: 'annonces', loadComponent: () => import('./agency/announcements').then((m) => m.Announcements) },
      { path: 'demandes', loadComponent: () => import('./agency/leads').then((m) => m.Leads) },
    ],
  },

  { path: 'admin/connexion', canActivate: [guestGuard], data: { area: 'admin' }, loadComponent: () => import('./agency/auth/staff-sign-in').then((m) => m.StaffSignIn) },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/shell').then((m) => m.AdminShell),
    children: [
      { path: '', loadComponent: () => import('./admin/overview').then((m) => m.AdminOverview) },
      { path: 'agences', loadComponent: () => import('./admin/agencies').then((m) => m.Agencies) },
      { path: 'agences/nouvelle', loadComponent: () => import('./admin/agency-form').then((m) => m.AgencyForm) },
      { path: 'agences/:id', loadComponent: () => import('./admin/agency-detail').then((m) => m.AgencyDetail) },
      { path: 'agences/:id/modifier', loadComponent: () => import('./admin/agency-form').then((m) => m.AgencyForm) },
      { path: 'import-export', loadComponent: () => import('./admin/import-export').then((m) => m.ImportExport) },
      { path: 'comptes', loadComponent: () => import('./admin/accounts').then((m) => m.Accounts) },
      { path: 'immeubles', data: { manage: true }, loadComponent: () => import('./agency/residences').then((m) => m.Residences) },
      { path: 'immeubles/:id', data: { manage: true }, loadComponent: () => import('./agency/residence-detail').then((m) => m.ResidenceDetail) },
    ],
  },

  {
    path: '',
    canActivate: [residentGuard],
    loadComponent: () => import('./resident/shell').then((m) => m.ResidentShell),
    children: [
      { path: '', loadComponent: () => import('./resident/home').then((m) => m.Home) },
      { path: 'biens', loadComponent: () => import('./resident/properties').then((m) => m.Properties) },
      { path: 'biens/:id', loadComponent: () => import('./resident/property-detail').then((m) => m.PropertyDetail) },
      { path: 'signalements', loadComponent: () => import('./resident/reports').then((m) => m.Reports) },
      { path: 'signalements/:id', loadComponent: () => import('./resident/report-detail').then((m) => m.ReportDetail) },
      { path: 'signaler', loadComponent: () => import('./resident/new-report').then((m) => m.NewReport) },
      { path: 'notifications', loadComponent: () => import('./resident/notifications').then((m) => m.Notifications) },
      { path: 'acquerir', loadComponent: () => import('./resident/acquire').then((m) => m.Acquire) },
      { path: 'acquerir/:id', loadComponent: () => import('./resident/listing-detail').then((m) => m.ListingDetail) },
      { path: 'urgences', loadComponent: () => import('./resident/emergency').then((m) => m.Emergency) },
      { path: 'profil', loadComponent: () => import('./resident/profile').then((m) => m.Profile) },
    ],
  },
  { path: '**', loadComponent: () => import('./shared/not-found').then((m) => m.NotFound) },
];
