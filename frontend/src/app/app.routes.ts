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
  { path: 'bienvenue', title: 'Bienvenue', loadComponent: () => import('./auth/onboarding').then((m) => m.Onboarding) },
  { path: 'connexion', title: 'Connexion', canActivate: [guestGuard], loadComponent: () => import('./auth/sign-in').then((m) => m.SignIn) },
  { path: 'inscription', title: 'Créer un compte', canActivate: [guestGuard], loadComponent: () => import('./auth/sign-up').then((m) => m.SignUp) },
  { path: 'mot-de-passe-oublie', title: 'Mot de passe oublié', loadComponent: () => import('./auth/forgot').then((m) => m.Forgot) },
  { path: 'reinitialiser', title: 'Nouveau mot de passe', loadComponent: () => import('./auth/reset').then((m) => m.Reset) },

  { path: 'agence/connexion', title: 'Connexion agence', canActivate: [guestGuard], loadComponent: () => import('./agency/auth/staff-sign-in').then((m) => m.StaffSignIn) },
  { path: 'agence/inscription', title: 'Demande d’accès agence', canActivate: [guestGuard], loadComponent: () => import('./agency/auth/staff-sign-up').then((m) => m.StaffSignUp) },
  { path: 'agence/suspendue', title: 'Agence suspendue', canActivate: [suspendedGuard], loadComponent: () => import('./agency/auth/suspended').then((m) => m.Suspended) },
  { path: 'agence/en-attente', title: 'Accès en attente', canActivate: [pendingGuard], loadComponent: () => import('./agency/auth/pending').then((m) => m.Pending) },
  {
    path: 'agence',
    canActivate: [staffGuard],
    loadComponent: () => import('./agency/shell').then((m) => m.AgencyShell),
    children: [
      { path: '', title: 'Tableau de bord agence', loadComponent: () => import('./agency/overview').then((m) => m.Overview) },
      { path: 'signalements', title: 'Signalements', loadComponent: () => import('./agency/reports').then((m) => m.AgencyReports) },
      { path: 'signalements/:id', title: 'Signalement', loadComponent: () => import('./agency/report-detail').then((m) => m.AgencyReportDetail) },
      { path: 'interventions', title: 'Interventions', loadComponent: () => import('./agency/dispatch').then((m) => m.Dispatch) },
      { path: 'immeubles', title: 'Immeubles', loadComponent: () => import('./agency/residences').then((m) => m.Residences) },
      { path: 'immeubles/:id', title: 'Immeuble', loadComponent: () => import('./agency/residence-detail').then((m) => m.ResidenceDetail) },
      { path: 'techniciens', title: 'Techniciens', loadComponent: () => import('./agency/technicians').then((m) => m.Technicians) },
      { path: 'annonces', title: 'Annonces', loadComponent: () => import('./agency/announcements').then((m) => m.Announcements) },
      { path: 'demandes', title: 'Demandes', loadComponent: () => import('./agency/leads').then((m) => m.Leads) },
    ],
  },

  { path: 'admin/connexion', title: 'Connexion administration', canActivate: [guestGuard], data: { area: 'admin' }, loadComponent: () => import('./agency/auth/staff-sign-in').then((m) => m.StaffSignIn) },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/shell').then((m) => m.AdminShell),
    children: [
      { path: '', title: 'Administration', loadComponent: () => import('./admin/overview').then((m) => m.AdminOverview) },
      { path: 'agences', title: 'Agences', loadComponent: () => import('./admin/agencies').then((m) => m.Agencies) },
      { path: 'agences/nouvelle', title: 'Nouvelle agence', loadComponent: () => import('./admin/agency-form').then((m) => m.AgencyForm) },
      { path: 'agences/:id', title: 'Fiche agence', loadComponent: () => import('./admin/agency-detail').then((m) => m.AgencyDetail) },
      { path: 'agences/:id/modifier', title: 'Modifier l’agence', loadComponent: () => import('./admin/agency-form').then((m) => m.AgencyForm) },
      { path: 'import-export', title: 'Import / export', loadComponent: () => import('./admin/import-export').then((m) => m.ImportExport) },
      { path: 'comptes', title: 'Comptes', loadComponent: () => import('./admin/accounts').then((m) => m.Accounts) },
      { path: 'immeubles', title: 'Immeubles', data: { manage: true }, loadComponent: () => import('./agency/residences').then((m) => m.Residences) },
      { path: 'immeubles/:id', title: 'Immeuble', data: { manage: true }, loadComponent: () => import('./agency/residence-detail').then((m) => m.ResidenceDetail) },
    ],
  },

  {
    path: '',
    canActivate: [residentGuard],
    loadComponent: () => import('./resident/shell').then((m) => m.ResidentShell),
    children: [
      { path: '', title: 'Accueil', loadComponent: () => import('./resident/home').then((m) => m.Home) },
      { path: 'biens', title: 'Mes biens', loadComponent: () => import('./resident/properties').then((m) => m.Properties) },
      { path: 'biens/:id', title: 'Mon bien', loadComponent: () => import('./resident/property-detail').then((m) => m.PropertyDetail) },
      { path: 'signalements', title: 'Mes signalements', loadComponent: () => import('./resident/reports').then((m) => m.Reports) },
      { path: 'signalements/:id', title: 'Signalement', loadComponent: () => import('./resident/report-detail').then((m) => m.ReportDetail) },
      { path: 'signaler', title: 'Signaler un problème', loadComponent: () => import('./resident/new-report').then((m) => m.NewReport) },
      { path: 'notifications', title: 'Notifications', loadComponent: () => import('./resident/notifications').then((m) => m.Notifications) },
      { path: 'acquerir', title: 'Acheter ou louer', loadComponent: () => import('./resident/acquire').then((m) => m.Acquire) },
      { path: 'acquerir/:id', title: 'Bien à vendre ou à louer', loadComponent: () => import('./resident/listing-detail').then((m) => m.ListingDetail) },
      { path: 'urgences', title: 'Urgences', loadComponent: () => import('./resident/emergency').then((m) => m.Emergency) },
      { path: 'profil', title: 'Mon profil', loadComponent: () => import('./resident/profile').then((m) => m.Profile) },
    ],
  },
  { path: '**', title: 'Page introuvable', loadComponent: () => import('./shared/not-found').then((m) => m.NotFound) },
];
