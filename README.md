# IMMO Agency — Spring Boot · Angular · PostgreSQL

Application de gestion locative pour une agence immobilière :

- **Espace résident** (web et APK Android) : signaler un problème avec photos, suivre l’intervention, échanger avec l’agence, noter l’intervention, recevoir les annonces de la résidence, consulter les biens à vendre ou à louer.
- **Espace agence** (même application, sous `/agence`) : le travail quotidien — signalements en temps réel, planification des techniciens, consultation des immeubles et des codes d’accès, annonces, demandes d’achat ou de location.
- **Administration** (sous `/admin`, rôle `ADMIN` uniquement) : chiffres clés, tous les comptes (validation des demandes d’accès, rôles, suppression), création et modification des résidences, bâtiments, logements et codes, données de démonstration. L’administrateur peut aussi ouvrir l’espace agence.

Interface en français et en arabe (affichage de droite à gauche).

> Cette version remplace la version Firebase (dépôt `immo-agency`), conservée telle quelle.

## Architecture

```
backend/    API REST Spring Boot 3.5 · Java 21 · Hibernate (JPA) · PostgreSQL · Flyway
frontend/   Angular 22 (composants autonomes, signals) · Tailwind 4 · Capacitor (APK)
docker-compose.yml   PostgreSQL + API + nginx (sert l’application et relaie /api)
```

### Backend : séparation des responsabilités

Package `com.immoagency` :

| Package | Rôle |
|---|---|
| `entity` | Modèle de la base de données : entités JPA/Hibernate (`User`, `Residence`, `Building`, `Unit`, `Membership`, `Report`, `ReportEvent`, `ReportMessage`, `ReportPhoto`, `Technician`, `Announcement`, `Notification`, `Listing`, `InterestRequest`, `PasswordResetToken`) et leurs énumérations. |
| `repository` | Communication avec la base : interfaces Spring Data JPA, requêtes JPQL avec `JOIN FETCH` pour éviter le N+1. |
| `dto` | Objets d’échange (`auth`, `resident`, `agency`) : les entités ne sont jamais exposées. Validation Bean Validation sur les requêtes. |
| `mapper` | Conversion entité → DTO (MapStruct et mappers écrits à la main). Les champs sensibles (mot de passe, jetons) ne sortent jamais. |
| `service` | Logique métier : interfaces dans `service`, implémentations dans `service.impl`. Transactions (`@Transactional`) sur toutes les écritures. |
| `controller` | Points d’accès REST : ils ne contiennent aucune logique et appellent uniquement les services. |
| `security` | Chiffrage et vérification des accès : JWT HS256 (`JwtService`, `JwtAuthenticationFilter`), hachage BCrypt(12) (`PasswordConfig`), hachage SHA-256 des jetons de réinitialisation (`TokenHasher`), règles d’accès par rôle et par logement (`AccessGuard`), protection contre la force brute (`LoginAttemptGuard`), génération des codes logement (`AccessCodeGenerator`), CORS et en-têtes (`SecurityConfig`). |
| `exception` | Erreurs métier (`ApiException`) et réponses d’erreur homogènes (`ProblemDetail` + `code`). |

Le schéma est créé par Flyway (`backend/src/main/resources/db/migration`) ; Hibernate le **valide** au démarrage (`ddl-auto: validate`).

### Rôles

- `RESIDENT` : voit uniquement ses logements, ses signalements et les annonces de ses résidences.
- `PENDING_STAFF` : compte agence en attente de validation.
- `AGENT` : espace agence (`/agence`) de **son agence** — signalements, interventions, techniciens, annonces, demandes ; consulte les immeubles et les codes d’accès sans pouvoir les modifier.
- `ADMIN` : administration (`/admin`, API `/api/admin/**`) — agences, comptes et rôles, structure des immeubles, chiffres clés — et accès à l’espace agence pour **toutes** les agences.

Un résident s’inscrit avec le **code logement** (8 caractères) fourni par l’agence. Il peut ensuite rattacher d’autres logements depuis « Mes biens ».

### Plusieurs agences

La plateforme accueille plusieurs agences immobilières (`agencies`, migration `V4__agencies.sql`) :

- chaque **résidence** (et donc ses bâtiments, logements et signalements), chaque **technicien** et chaque **bien publié** appartient à une agence ;
- chaque **agent** appartient à une agence et ne voit que ses données : résidences, signalements, interventions, techniciens, annonces, demandes et alertes en temps réel (`AgencyScope`) ; une ressource d’une autre agence répond 404 ;
- un **résident** est rattaché à l’agence de la résidence où il a un logement : son application affiche « Géré par … » et il reçoit les annonces de sa résidence et celles de son agence ;
- l’**administrateur** crée les agences (`/admin/agences`, avec leurs chiffres clés), confie chaque résidence à une agence, et valide chaque agent dans une agence (le demandeur indique son agence à l’inscription). Il peut publier une annonce pour une résidence, une agence ou toutes les agences.

Une agence qui gère encore des résidences ne peut pas être supprimée. Démo : **Agence Horizon** (Alger, Tipaza), **Immobilière de l’Ouest** (Oran), **Est Gestion** (Annaba, Constantine).

### Import / export Excel (administration)

Menu **Import / export** : l’export produit un classeur `.xlsx` (feuilles Agences, Résidences, Logements, Résidents) qui sert aussi de modèle d’import.
L’import affiche d’abord un aperçu (rien n’est enregistré), puis l’administrateur confirme. Il est « tout ou rien » : la moindre erreur
(feuille + numéro de ligne indiqués) annule tout. Les lignes existantes sont reconnues par leur nom (e-mail pour les résidents) et les cellules
vides ne modifient rien ; réimporter un export ne crée donc aucun doublon. Les codes d’accès des nouveaux logements sont générés.
Chaque résident importé reçoit un compte sans mot de passe rattaché à son logement : il l’active en s’inscrivant avec le même e-mail et le code de son logement.

### Fiche client des agences

Les agences sont nos clients. La page **Agences** présente le portefeuille (agences actives, revenu mensuel, contrats à renouveler ou échus,
filtres et recherche) ; chaque agence a sa fiche :
- identité visuelle : logo et photo de couverture (monogramme coloré à défaut) ;
- coordonnées, informations légales (raison sociale, forme juridique, RC, NIF, NIS, article d’imposition, représentant légal) et interlocuteur ;
- contrat : numéro, formule, période, reconduction tacite, mensualité, e-mail de facturation, notes internes ; l’échéance est suivie
  (bandeaux sur la vue d’ensemble pour les contrats échus ou à moins de 60 jours) ;
- dossier de documents (contrat signé, avenants, documents légaux, factures — PDF, image, Word ou Excel, 5 Mo), téléchargeables par l’administrateur seulement ;
- activité, suspension / réactivation et suppression.

Ces informations sont aussi dans la feuille « Agences » de l’import / export Excel.

### Suspension d’une agence

Sur la page **Agences**, l’administrateur peut suspendre une agence avec un motif obligatoire (visible par l’administration seulement), puis la réactiver.
Pendant la suspension, ses agents n’ont plus accès à l’espace agence (écran « accès suspendu ») et l’agence n’apparaît plus à l’inscription du personnel ;
ses résidents continuent d’utiliser l’application et l’administrateur garde la main sur ses immeubles.

## Comptes de test

Un compte par rôle est déclaré dans `backend/src/main/resources/application.yml` (`app.test-accounts`). Au démarrage, l'API crée ces comptes, ou remet leur rôle et leur mot de passe s'ils existent déjà, et charge les données de démonstration.

| Rôle | E-mail | Mot de passe | Où se connecter |
|---|---|---|---|
| Administrateur (`ADMIN`) | `admin@immo-agency.test` | `Admin-Test-2026` | `/admin` |
| Agent de l’Agence Horizon (`AGENT`) | `agent@immo-agency.test` | `Agent-Test-2026` | `/agence` |
| Agent de l’Immobilière de l’Ouest (`AGENT`) | `agent.ouest@immo-agency.test` | `Agent-Ouest-2026` | `/agence` |
| Compte agence en attente (`PENDING_STAFF`) | `attente@immo-agency.test` | `Attente-Test-2026` | `/agence` |
| Résident (`RESIDENT`, locataire du logement `BAHIA12A`) | `resident@immo-agency.test` | `Resident-Test-2026` | `/` ou l'APK |

Ces mots de passe sont publics : avant de mettre de vraies données, désactivez les comptes de test (`TEST_ACCOUNTS_ENABLED=false`) ou changez les mots de passe par variables d'environnement (`TEST_ADMIN_PASSWORD`, `TEST_AGENT_PASSWORD`, `TEST_AGENT_OUEST_PASSWORD`, `TEST_PENDING_PASSWORD`, `TEST_RESIDENT_PASSWORD`). Un compte de test désactivé n'est pas supprimé.

La migration `V2__remove_existing_accounts.sql` a supprimé une fois les comptes (et leurs signalements) créés avant les comptes de test.

### Données de démonstration « vitrine »

Pour présenter l'application à des clients, l'API ajoute aux données de base un jeu plus vivant (`app.demo.showcase`, variable `DEMO_SHOWCASE`, activé par défaut) :

- 3 agences et 7 résidences à Alger, Oran, Tipaza, Annaba et Constantine, chacune avec sa photo ;
- 20 résidents fictifs (`prenom.nom@demo.immo-agency.test`, mot de passe `Demo-Resident-2026`, par exemple `samir.hamdi@demo.immo-agency.test`) ;
- des signalements à toutes les étapes (nouveaux, en examen, interventions planifiées, en attente du résident, résolus, clôturés avec avis, refusés) ;
- des annonces par résidence, par agence et pour toutes les agences, et des demandes sur les biens.

Le chargement n'a lieu qu'une fois. Le logement `BAHIA12A` reste réservé au résident de test.

### Annonces

Une annonce est envoyée à **une résidence** ou à **toutes les résidences de l’agence** (l’administrateur peut aussi cibler toutes les agences). Le formulaire indique combien de résidents la recevront (et prévient si la résidence n'a encore aucun résident inscrit) ; la liste indique à combien de résidents chaque annonce a été envoyée.

### Photos

Les photos de résidences et de biens (`frontend/public/photos`) proviennent d'[Unsplash](https://unsplash.com) (licence Unsplash : usage commercial libre, sans attribution obligatoire). L'administrateur choisit la photo d'une résidence dans son formulaire ; sans choix, une photo du style de la résidence est utilisée.

Il peut aussi **importer sa propre photo ou un rendu 3D du projet** (JPEG, PNG ou WebP, réduit à 1600 px avant l'envoi, 2 Mo maximum, type vérifié par l'API), depuis le formulaire ou avec le bouton « Changer la photo » de la fiche résidence. L'image est stockée en base (`residence_photos`, migration `V5`) et servie par `GET /api/residence-photos/{id}` à une adresse versionnée, donc visible dans les tableaux de bord et dans l'application des résidents. Choisir ensuite une photo proposée supprime l'image importée.

## Démarrer avec Docker

```bash
cp .env.example .env
# Renseignez JWT_SECRET, par exemple : openssl rand -base64 32
docker compose up -d --build
```

Ouvrez http://localhost:8081.

1. Créez un compte agence (« Espace agence » → « Créer un compte »).
2. Le tout premier compte peut devenir administrateur (« Première installation ? »).
3. Dans **Administration**, « Charger les données de démonstration » crée les résidences, des résidents fictifs, des signalements, des techniciens et des biens. Code logement libre pour vos essais : `BAHIA12A`.
4. Inscrivez un résident avec l’un de ces codes.

## Développement

Prérequis : Java 21, Maven 3.9, Node 22, Docker (pour PostgreSQL et les tests).

```bash
# Base de données
docker run -d --name immo-pg -e POSTGRES_DB=immo -e POSTGRES_USER=immo -e POSTGRES_PASSWORD=immo -p 5432:5432 postgres:17-alpine

# API (http://localhost:8080) ; les liens de réinitialisation sont affichés dans la console
cd backend && mvn spring-boot:run -Dspring-boot.run.arguments=--app.mail.log-links=true

# Application (http://localhost:4200, /api est relayé vers 8080)
cd frontend && npm ci && npx ng serve
```

### Variables d’environnement de l’API

| Variable | Défaut | Rôle |
|---|---|---|
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | `jdbc:postgresql://localhost:5432/immo`, `immo`, `immo` | Connexion PostgreSQL (ou `DB_HOST`, `DB_PORT`, `DB_NAME` à la place de `DB_URL`) |
| `JWT_SECRET` | clé de développement | Clé de signature des jetons (256 bits, Base64). **Obligatoire en production.** |
| `CORS_ORIGINS` | `http://localhost:4200,https://localhost,capacitor://localhost` | Origines autorisées (`https://localhost` = APK) |
| `FRONTEND_URL` | `http://localhost:4200` | Adresse utilisée dans les e-mails de réinitialisation |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM` | — | Serveur SMTP (facultatif) |

## Tests

```bash
# Backend : 48 tests d’intégration sur un vrai PostgreSQL (Testcontainers)
cd backend && mvn verify

# Parcours de bout en bout (17 scénarios Playwright) sur l’application lancée
cd frontend && npx playwright test
# contre la pile Docker :
E2E_BASE_URL=http://localhost:8081 npx playwright test
```

Les tests backend couvrent la sécurité (jetons, rôles, force brute), l’isolation entre résidents et entre agences, les parcours métier, les injections SQL / contenus malveillants et les transactions. Les tests de bout en bout couvrent l’inscription, le signalement avec photo, l’alerte en temps réel côté agence, la planification, la messagerie, l’avis du résident, la gestion des logements, les demandes sur les biens, l’arabe et le contrôle d’accès.

Les e2e attendent une base vide (le premier compte devient administrateur).

## Mise en ligne (tableau de bord agence + application web)

L'application web — espace résident et **tableau de bord agence** (`/agence`) — est publiée sur GitHub Pages :

- Résidents : https://oussdsgn.github.io/immo-agency-spring/
- Tableau de bord agence : https://oussdsgn.github.io/immo-agency-spring/agence

Contrairement à la version Firebase, elle a besoin de l'API Spring Boot en ligne. Trois étapes, une seule fois :

1. **Base de données sur Neon** : créez un projet gratuit sur https://neon.com (l'offre gratuite n'expire pas, contrairement à la base gratuite de Render qui est supprimée après 30 jours + 14 jours de grâce). Choisissez la même région que l'API (Oregon → `aws-us-west-2`). Les tables sont créées par Flyway au premier démarrage.
   **API sur Render** : sur https://render.com, « New » → « Blueprint », choisissez ce dépôt. Le fichier `render.yaml` crée l'API (clé `JWT_SECRET` générée automatiquement, CORS déjà réglé pour GitHub Pages et l'APK). Dans les variables du service, renseignez `DB_URL` (`jdbc:postgresql://<hôte-neon>/<base>?sslmode=require`), `DB_USER` et `DB_PASSWORD`. Notez l'adresse obtenue, par exemple `https://immo-agency-api.onrender.com`.
2. **Adresse de l'API** : par défaut `https://immo-agency-api.onrender.com/api`. Pour une autre adresse : Settings → Secrets and variables → Actions → Variables → `API_URL`.
3. **GitHub Pages** : Settings → Pages → Source : « GitHub Actions », puis Actions → « Web (GitHub Pages) » → « Run workflow » (et « Android APK » pour reconstruire l'APK avec la même adresse).

Avec l'offre gratuite de Render, l'API se met en veille après 15 minutes sans visite : la première requête peut prendre environ une minute.

## APK Android

Le workflow `.github/workflows/android.yml` construit l’APK à chaque push sur `main` et le publie :

```
https://github.com/oussdsgn/immo-agency-spring/releases/latest/download/IMMO-Agency.apk
```

Avant cela, définissez la variable de dépôt **`API_URL`** (Settings → Secrets and variables → Actions → Variables) avec l’adresse HTTPS publique de l’API, par exemple `https://api.mon-agence.dz/api`. L’API doit autoriser l’origine `https://localhost` dans `CORS_ORIGINS` (c’est le cas par défaut).

En local (avec le SDK Android) :

```bash
cd frontend
npm run build:mobile
npx cap sync android
cd android && ./gradlew assembleDebug
```

## Intégration continue

`.github/workflows/ci.yml` : tests backend, build Angular, puis démarrage de la pile Docker et parcours Playwright.
`.github/workflows/pages.yml` : publication de l'application web sur GitHub Pages.

## Système de design (frontend)

Les jetons (couleurs, rayons, ombres, tailles dont `text-2xs`) sont dans `frontend/src/styles.css` (`@theme`).

Jetons à connaître :

| Jeton | Usage |
|---|---|
| `brand-strong` | Fond du bouton principal et des compteurs : le blanc y atteint 4,7:1 (l’orange `brand` seul, 3,5:1, est réservé aux icônes et accents) |
| `muted` | Texte secondaire, ≥ 4,5:1 sur `canvas`, `surface` et `sunken` |
| `line-input` | Contour des champs (≥ 3:1 sur blanc) ; `line` / `line-strong` pour les séparateurs |
| `text-input` | Taille du texte saisi (15 px) |
| `rounded-control` / `-card` / `-sheet` / `-tile` / `-panel` | Champs et boutons · cartes · feuilles et barres · tuiles d’icône · panneaux de verre flottants |
| `shadow-card` / `-raised` / `-brand` / `-glass` / `-pill`, `drop-shadow-mark` | Élévations ; `pill` = onglet actif de la barre du bas résident, `mark` = symbole du logo |
 Composants à réutiliser plutôt que des classes ad hoc :

| Classe | Usage |
|---|---|
| `btn-primary` / `btn-secondary` / `btn-ghost` / `btn-danger` / `btn-ghost-danger` | Boutons (cible tactile 44 px, état désactivé neutre, `aria-busy`) ; `btn-sm` pour les actions de ligne |
| `btn-icon` / `btn-icon-danger` (+ `btn-icon-sm` 32 px, `btn-icon-xs` 24 px) | Boutons avec icône seule (40 px) ; `aria-label` obligatoire |
| `display-title`, `page-title`, `section-title` | Titres : grand titre d’accueil ou de diapositive · titre de page · titre de section |
| `badge` (+ `badge-md`, `badge-success`, `-danger`, `-progress`, `-info`, `-attention`, `-brand`, `-solid`) | Pastilles de statut |
| `link`, `back-link` | Liens texte et retour |
| `tile`, `tile-label`, `tile-value` | Indicateurs chiffrés |
| `chip`, `chip-row` | Filtres (défilement horizontal sur mobile) |
| `action-bar`, `action-bar-inner`, `action-bar-spacer` | Barre d’actions collée en bas sur mobile (assistants, formulaires longs) |
| `hero`, `btn-light`, `btn-glass` | Bandeau d’accueil (salutation selon l’heure, résumé du jour, actions rapides) |
| `card-hover` | Carte cliquable qui se soulève au survol |
| `stagger` | Les enfants apparaissent l’un après l’autre |
| `nav-item` (+ `active`), `nav-signout` | Entrée de menu latéral ; l’entrée active est une pastille de verre blanche · bouton Déconnexion en bas du menu |
| `glass`, `glass-bar`, `glass-sidebar` | Verre dépoli (« liquid glass ») : cartes, barres flottantes, menu latéral flottant. Les tableaux restent sur fond blanc plein ; repli en fond plein sans `backdrop-filter`, avec « transparence réduite » ou sur téléphone lent (`html.no-glass`) |

Composants Angular partagés (`frontend/src/app/shared`) :

| Composant | Usage |
|---|---|
| `app-logo` | Logo ; `[large]` plus grand, `[stacked]` vertical et centré (accueil, connexion). Toujours en latin, de gauche à droite |
| `app-loading`, `app-empty`, `app-error` (+ `(retry)`) | Chargement, état vide illustré, erreur avec « Réessayer » |
| `app-status`, `app-urgency` | Pastilles de statut et d’urgence d’un signalement |
| `app-avatar` | Initiales colorées de façon stable |
| `app-icon` | Icône Lucide déclarée dans `shared/icons.ts` |
| `app-building`, `app-skyline` | Illustrations décoratives (leurs palettes sont propres à l’illustration) |
| `app-password-reveal`, `app-lang-switch`, `app-fullscreen-toggle` | Afficher le mot de passe · français/arabe · plein écran (tableaux de bord, masqué si non pris en charge) |
| `app-toasts` + service `Toasts` | Messages brefs après une action |
| `app-confirm` + service `Confirm` | Dialogue de confirmation natif ; Échap et le bouton retour Android le ferment |

Les confirmations passent par le service `Confirm` (`shared/confirm.ts`, dialogue natif accessible) — jamais `window.confirm()`.
