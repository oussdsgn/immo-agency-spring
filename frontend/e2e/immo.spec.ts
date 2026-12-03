import { Browser, Page, expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Parcours complet résident ⇄ agence, dans l’ordre (une seule base de données) :
 * le premier compte agence devient administrateur et charge les données de démonstration.
 */
test.describe.configure({ mode: 'serial' });

const PHOTO = path.join(__dirname, 'fixtures', 'leak.png');
const run = Date.now().toString(36);
const ADMIN = { name: 'Samira Admin', email: `admin-${run}@agence.dz`, password: 'Admin-pass-2026' };
const RESIDENT = { name: 'Amine Benali', email: `amine-${run}@example.dz`, password: 'Resident-2026' };

let agency: Page;
let resident: Page;
/** Référence du signalement créé par le résident (la démo en contient déjà d’autres). */
let reference = '';

async function open(browser: Browser, mobile: boolean): Promise<Page> {
  const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1360, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { throw e; });
  return page;
}

test.beforeAll(async ({ browser }) => {
  agency = await open(browser, false);
  resident = await open(browser, true);
});

test('un visiteur arrive sur la présentation, puis la connexion', async () => {
  await resident.goto('/');
  await expect(resident).toHaveURL(/\/bienvenue$/);
  await resident.getByRole('button', { name: 'Passer', exact: true }).click();
  await expect(resident).toHaveURL(/\/connexion$/);
});

test('le premier compte agence devient administrateur et charge la démo depuis l’administration', async () => {
  await agency.goto('/agence/inscription');
  await agency.getByLabel('Nom complet').fill(ADMIN.name);
  await agency.getByLabel('E-mail professionnel').fill(ADMIN.email);
  await agency.getByLabel('Mot de passe', { exact: true }).fill(ADMIN.password);
  await agency.getByRole('button', { name: 'Envoyer la demande' }).click();
  await expect(agency).toHaveURL(/\/agence\/en-attente$/);
  await agency.getByText('Première installation ?').click();
  await agency.getByRole('button', { name: 'Devenir administrateur' }).click();
  // L’administrateur arrive dans son propre tableau de bord, séparé de l’espace agence.
  await expect(agency).toHaveURL(/\/admin$/);
  await expect(agency.getByRole('heading', { name: /^(Bonjour|Bon après-midi|Bonsoir)/, level: 1 })).toBeVisible();
  await agency.getByRole('button', { name: 'Charger les données de démonstration' }).click();
  await expect(agency.getByText('Données de démonstration chargées')).toBeVisible();
  await expect(agency.getByRole('link', { name: /Résidences/ })).toContainText('7');
  // Il peut ouvrir l’espace agence pour le travail quotidien.
  await agency.getByRole('link', { name: 'Espace agence' }).click();
  await expect(agency).toHaveURL(/\/agence$/);
  await expect(agency.getByRole('link', { name: 'Équipe' })).toHaveCount(0);
});

test('un code logement inconnu est refusé à l’inscription', async () => {
  await resident.goto('/inscription');
  await resident.getByLabel('Nom complet').fill('Test Code');
  await resident.getByLabel('E-mail').fill(`code-${run}@example.dz`);
  await resident.getByLabel('Mot de passe', { exact: true }).fill('Resident-2026');
  await resident.getByLabel(/Code logement/).fill('ZZZZ9999');
  await resident.getByRole('button', { name: 'Créer un compte' }).click();
  await expect(resident.getByText('Code logement inconnu')).toBeVisible();
  await expect(resident).toHaveURL(/\/inscription$/);
});

test('un résident s’inscrit avec son code et signale une fuite avec photo', async () => {
  await resident.goto('/inscription');
  await resident.getByLabel('Nom complet').fill(RESIDENT.name);
  await resident.getByLabel('E-mail').fill(RESIDENT.email);
  await resident.getByLabel(/Téléphone/).fill('0555 12 34 56');
  await resident.getByLabel('Mot de passe', { exact: true }).fill(RESIDENT.password);
  await resident.getByLabel(/Code logement/).fill('bahia12a');
  await resident.getByRole('button', { name: 'Locataire' }).click();
  await resident.getByRole('button', { name: 'Créer un compte' }).click();
  await expect(resident.getByRole('heading', { name: /(Bonjour|Bon après-midi|Bonsoir) Amine/, level: 1 })).toBeVisible();
  await expect(resident.getByText('Résidence El Bahia').first()).toBeVisible();

  await resident.getByRole('link', { name: /Signaler un problème/ }).first().click();
  await resident.getByRole('button', { name: 'Suivant' }).click(); // logement unique déjà choisi
  await resident.getByRole('radio', { name: /Fuite d’eau/ }).click();
  await resident.getByRole('button', { name: 'Suivant' }).click();
  await resident.getByRole('button', { name: 'Suivant' }).click();
  await expect(resident.getByText('Indiquez un titre.')).toBeVisible(); // validation côté client
  await resident.getByLabel('Titre').fill('Fuite sous l’évier');
  await resident.getByLabel('Description').fill('L’eau coule sous l’évier depuis ce matin, le placard est mouillé.');
  await resident.getByLabel(/Où se situe/).selectOption('KITCHEN');
  await resident.getByRole('button', { name: /^Urgent/ }).click();
  await resident.locator('input[type=file]').setInputFiles(PHOTO);
  await expect(resident.locator('img[alt="leak.jpg"]')).toBeVisible();
  await resident.getByRole('button', { name: 'Suivant' }).click();
  await resident.getByRole('button', { name: 'Envoyer le signalement' }).click();
  await expect(resident.getByText('Signalement enregistré')).toBeVisible();
  const ref = resident.getByText(/SR-\d{4}-\d{4}/).first();
  await expect(ref).toBeVisible();
  reference = (await ref.textContent())!.match(/SR-\d{4}-\d{4}/)![0];
});

test('l’agence reçoit l’alerte en direct et planifie l’intervention', async () => {
  await agency.getByRole('link', { name: 'Vue d’ensemble' }).click();
  await expect(agency.locator('span:visible', { hasText: 'En direct' }).first()).toBeVisible();
  // Le signalement a été créé avant : il figure dans la file prioritaire.
  await agency.getByText('Fuite sous l’évier').first().click();
  await expect(agency.getByRole('heading', { name: 'Fuite sous l’évier' })).toBeVisible();
  await expect(agency.locator('img[alt="leak.jpg"]')).toBeVisible();
  const tech = agency.getByLabel('Technicien');
  const karim = await tech.locator('option', { hasText: 'Karim' }).getAttribute('value');
  await tech.selectOption(karim!);
  await agency.getByLabel('Date et heure').fill('2026-12-24T09:30');
  await agency.getByRole('button', { name: 'Planifier' }).click();
  await expect(agency.getByText('Intervention planifiée', { exact: true })).toBeVisible();
  await expect(agency.getByText('En cours de traitement').first()).toBeVisible();
});

test('le résident voit l’intervention et pose une question ; l’agence est alertée en direct', async () => {
  await resident.getByRole('link', { name: 'Voir mon signalement' }).click();
  await expect(resident.getByText(/Technicien\s:\sKarim/).first()).toBeVisible();
  await resident.getByLabel('Votre message').fill('Le technicien peut-il passer avant 10 h ?');
  await resident.getByRole('button', { name: 'Envoyer' }).click();
  await expect(resident.getByText('Message enregistré')).toBeVisible();
  // Alerte temps réel (SSE) côté agence, sans recharger la page.
  await expect(agency.getByText('Réponse d’un résident').first()).toBeVisible();
  await expect(agency.getByText('Le technicien peut-il passer avant 10 h ?')).toBeVisible();
});

test('l’agence résout, le résident note l’intervention', async () => {
  await agency.getByRole('button', { name: 'Résolu' }).click();
  await agency.getByRole('button', { name: 'Appliquer' }).click();
  await expect(agency.getByText('Statut mis à jour')).toBeVisible();

  await resident.goto('/notifications');
  const resolved = resident.getByText(new RegExp(`${reference}\\s:\\sRésolu`));
  await expect(resolved).toBeVisible();
  await resolved.click();
  await resident.getByRole('button', { name: 'Oui, c’est réglé' }).click();
  await resident.getByRole('radio', { name: /Satisfait — 4 sur 5/ }).click();
  await resident.getByRole('button', { name: 'Envoyer mon avis' }).click();
  await expect(resident.getByText('Merci, votre avis est enregistré')).toBeVisible();
  await expect(agency.getByText(/Avis du résident\s:\s4\s\/\s5/)).toBeVisible();
});

test('gestion des immeubles dans l’administration ; l’espace agence est en lecture seule', async () => {
  await agency.getByRole('link', { name: 'Immeubles' }).click();
  await expect(agency).toHaveURL(/\/agence\/immeubles$/);
  await expect(agency.getByText('Résidence El Bahia')).toBeVisible();
  await expect(agency.getByRole('button', { name: 'Nouvelle résidence' })).toHaveCount(0);

  await agency.getByRole('link', { name: 'Administration' }).click();
  await agency.getByRole('navigation', { name: 'Navigation administration' }).getByRole('link', { name: 'Immeubles' }).click();
  await agency.getByRole('button', { name: 'Nouvelle résidence' }).click();
  // Chaque immeuble est confié à une agence.
  await agency.getByLabel('Agence gestionnaire').selectOption({ label: 'Agence Horizon — Alger' });
  await agency.getByLabel('Nom', { exact: true }).fill(`Les Pins ${run}`);
  await agency.getByRole('button', { name: 'Créer' }).click();
  await expect(agency.getByRole('heading', { name: `Les Pins ${run}` })).toBeVisible();
  await expect(agency.getByText('Gérée par Agence Horizon')).toBeVisible();
  // Photo ou rendu 3D du projet, importé depuis la fiche.
  await agency.getByLabel('Changer la photo de la résidence').setInputFiles(PHOTO);
  await expect(agency.getByText('Photo mise à jour')).toBeVisible();
  const cover = agency.locator('app-building img').first();
  await expect(cover).toHaveAttribute('src', /\/api\/residence-photos\/.+\?v=\d+$/);
  await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await agency.getByLabel('Nom du bâtiment').fill('C');
  await agency.getByRole('button', { name: 'Bâtiment' }).click();
  await agency.getByLabel('N°').fill('7');
  await agency.getByRole('button', { name: 'Logement' }).click();
  const code = (await agency.locator('code').first().textContent())!.trim();
  expect(code).toMatch(/^[A-Z2-9]{8}$/);

  await resident.goto('/biens');
  await resident.getByLabel('Code logement').fill(code.toLowerCase());
  await resident.getByRole('button', { name: 'Rattacher' }).click();
  await expect(resident.getByText('Logement ajouté')).toBeVisible();
  await expect(resident.getByText(`Les Pins ${run}`)).toBeVisible();
  await agency.reload();
  await expect(agency.getByText(`${RESIDENT.name} (propriétaire)`)).toBeVisible();
  await agency.getByRole('link', { name: 'Espace agence' }).click();
});

test('l’administrateur gère la fiche client d’une agence : identité, légal, contrat, documents', async () => {
  await agency.goto('/admin/agences');
  for (const name of ['Agence Horizon', 'Immobilière de l’Ouest', 'Est Gestion']) {
    await expect(agency.getByRole('link', { name, exact: true })).toBeVisible();
  }
  await agency.getByRole('link', { name: 'Nouvelle agence' }).click();
  await agency.getByLabel('Nom commercial').fill(`Agence Test ${run}`);
  await agency.getByLabel('Ville').fill('Blida');
  await agency.getByLabel('Importer le logo').setInputFiles(PHOTO);
  await agency.getByLabel('Raison sociale').fill('SARL Agence Test');
  await agency.getByLabel('NIF').fill('000909012345678');
  await agency.getByLabel('N° de contrat').fill('IMMO-TEST-1');
  await agency.getByLabel('Début du contrat').fill('2026-01-01');
  await agency.getByLabel('Fin du contrat').fill('2028-12-31');
  await agency.getByLabel('Mensualité (DA)').fill('30000');
  await agency.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(agency.getByText('Agence créée')).toBeVisible();
  await expect(agency).toHaveURL(/\/admin\/agences\/[0-9a-f-]{36}$/);
  await expect(agency.getByRole('heading', { name: `Agence Test ${run}` })).toBeVisible();
  await expect(agency.getByText('000909012345678')).toBeVisible();
  await expect(agency.getByText('IMMO-TEST-1')).toBeVisible();
  await expect(agency.getByRole('img', { name: `Logo Agence Test ${run}` })).toBeVisible();

  await agency.getByLabel('Ajouter un document').setInputFiles({ name: 'contrat-signe.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n% test\n') });
  await expect(agency.getByText('Document ajouté')).toBeVisible();
  await expect(agency.getByRole('list', { name: 'Documents' }).getByText('contrat-signe.pdf')).toBeVisible();

  await agency.getByRole('button', { name: 'Supprimer l’agence' }).click();
  await agency.getByRole('dialog').getByRole('button', { name: 'Supprimer l’agence' }).click();
  await expect(agency.getByText('Agence supprimée')).toBeVisible();
  await expect(agency).toHaveURL(/\/admin\/agences$/);
  await agency.goto('/agence');
});

test('un agent demande un accès, l’administrateur le valide ; l’agent n’a pas accès à l’administration', async ({ browser }) => {
  const agent = await open(browser, false);
  const email = `agent-${run}@agence.dz`;
  await agent.goto('/agence/inscription');
  await agent.getByLabel('Nom complet').fill('Karim Agent');
  await agent.getByLabel('E-mail professionnel').fill(email);
  await agent.getByLabel('Votre agence').selectOption({ label: 'Immobilière de l’Ouest — Oran' });
  await agent.getByLabel('Mot de passe', { exact: true }).fill('Agent-pass-2026');
  await agent.getByRole('button', { name: 'Envoyer la demande' }).click();
  await expect(agent).toHaveURL(/\/agence\/en-attente$/);

  await agency.goto('/admin');
  await agency.getByRole('link', { name: /demande\(s\) d’accès à valider/ }).click();
  await expect(agency).toHaveURL(/\/admin\/comptes\?filtre=attente$/);
  await agency.getByRole('button', { name: 'Valider comme agent' }).click();
  await expect(agency.getByText('Karim Agent : Agent')).toBeVisible();

  await agent.getByRole('button', { name: 'Vérifier' }).click();
  await expect(agent).toHaveURL(/\/agence$/);
  await expect(agent.getByRole('link', { name: 'Administration' })).toHaveCount(0);
  // L’agent de l’Ouest ne voit que les immeubles de son agence.
  await agent.goto('/agence/immeubles');
  await expect(agent.getByText('Les Jardins d’Oran')).toBeVisible();
  await expect(agent.getByText('Résidence El Bahia')).toHaveCount(0);
  await agent.goto('/admin/comptes');
  await expect(agent).toHaveURL(/\/agence$/);

  // Suspension de l’agence avec un motif : l’agent est bloqué, puis réactivation.
  await agency.goto('/admin/agences');
  await agency.getByRole('link', { name: 'Immobilière de l’Ouest', exact: true }).click();
  await agency.getByRole('button', { name: 'Suspendre' }).click();
  await agency.getByLabel(/Motif de la suspension/).fill('Contrat en cours de renouvellement');
  await agency.getByRole('button', { name: 'Confirmer la suspension' }).click();
  await expect(agency.getByText(/Contrat en cours de renouvellement/)).toBeVisible();
  await agent.goto('/agence/immeubles');
  await expect(agent).toHaveURL(/\/agence\/suspendue$/);
  await agency.getByRole('button', { name: 'Réactiver' }).click();
  await expect(agency.getByText('Immobilière de l’Ouest réactivée')).toBeVisible();
  await agent.getByRole('button', { name: 'Vérifier à nouveau' }).click();
  await expect(agent).toHaveURL(/\/agence$/);
  await agent.context().close();
  await agency.goto('/agence');
});

test('export Excel puis réimport : aperçu sans doublon, puis confirmation', async () => {
  await agency.goto('/admin');
  await agency.getByRole('link', { name: 'Import / export' }).click();
  const [download] = await Promise.all([
    agency.waitForEvent('download'),
    agency.getByRole('button', { name: 'Télécharger le classeur' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.xlsx$/);
  const file = await download.path();
  await agency.getByLabel('Fichier Excel').setInputFiles({ name: 'export.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: readFileSync(file) });
  await agency.getByRole('button', { name: 'Prévisualiser' }).click();
  const result = agency.getByRole('region', { name: 'Résultat de l’import' });
  await expect(result.getByText('Aperçu — rien n’a encore été enregistré')).toBeVisible();
  await expect(result.getByText(/^0 créé/).first()).toBeVisible();
  await result.getByRole('button', { name: 'Confirmer l’import' }).click();
  await expect(result.getByText('Import enregistré')).toBeVisible();
  await agency.goto('/agence');
});

test('demande d’information sur un bien, reçue par l’agence', async () => {
  await resident.goto('/acquerir');
  await resident.locator('a[href^="/acquerir/"]').first().click();
  await resident.getByLabel('Message').fill('Une visite samedi est-elle possible ?');
  await resident.getByRole('button', { name: 'Envoyer la demande' }).click();
  await expect(resident.getByText('Demande enregistrée')).toBeVisible();

  await agency.getByRole('link', { name: /^Demandes/ }).click();
  await expect(agency.getByText('Une visite samedi est-elle possible ?')).toBeVisible();
  await agency.getByRole('button', { name: 'Marquer comme traitée' }).first().click();
  await expect(agency.getByText('Une visite samedi est-elle possible ?')).toBeHidden();
});

test('une annonce envoyée à toutes les résidences arrive chez le résident', async () => {
  await agency.goto('/agence/annonces');
  const target = agency.getByLabel('Résidence');
  await target.selectOption('all');
  await expect(agency.getByText(/Sera envoyée à \d+ résident\(s\)/)).toBeVisible();
  await agency.getByLabel('Titre (français)').fill(`Coupure générale ${run}`);
  await agency.getByLabel('العنوان (arabe)').fill('انقطاع عام');
  await agency.getByLabel('Message (français)').fill('Coupure d’électricité samedi de 8 h à 10 h.');
  await agency.getByLabel('الرسالة (arabe)').fill('انقطاع الكهرباء يوم السبت.');
  await agency.getByRole('button', { name: 'Publier' }).click();
  await expect(agency.getByText(/Annonce publiée — envoyée à \d+ résident\(s\)/)).toBeVisible();

  await resident.goto('/');
  await expect(resident.getByText(`Coupure générale ${run}`)).toBeVisible();
  await expect(resident.getByText('Toutes les résidences').first()).toBeVisible();
});

test('arabe : l’interface passe de droite à gauche', async () => {
  await resident.goto('/');
  await resident.getByRole('button', { name: /Passer en/ }).click();
  await expect(resident.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(resident.getByRole('heading', { name: /(صباح|مساء) الخير/, level: 1 })).toBeVisible();
  await resident.getByRole('button', { name: /Passer en|التبديل/ }).click();
  await expect(resident.locator('html')).toHaveAttribute('dir', 'ltr');
});

test('contrôle d’accès : un résident est renvoyé hors de l’espace agence', async () => {
  await resident.goto('/agence/signalements');
  await expect(resident).toHaveURL(/\/$|\/(?!agence)/);
  await expect(resident.getByRole('heading', { name: /(Bonjour|Bon après-midi|Bonsoir) Amine/, level: 1 })).toBeVisible();
});

test('l’œil affiche puis masque le mot de passe saisi', async () => {
  for (const [page, url] of [[resident, '/connexion'], [agency, '/admin/connexion']] as const) {
    const ctx = await page.context().browser()!.newContext();
    const p = await ctx.newPage();
    await p.goto(url);
    const field = p.getByLabel('Mot de passe', { exact: true });
    await field.fill('Secret-2026');
    await expect(field).toHaveAttribute('type', 'password');
    await p.getByRole('button', { name: 'Afficher le mot de passe' }).click();
    await expect(field).toHaveAttribute('type', 'text');
    await expect(field).toHaveValue('Secret-2026');
    await p.getByRole('button', { name: 'Masquer le mot de passe' }).click();
    await expect(field).toHaveAttribute('type', 'password');
    await ctx.close();
  }
});

test('déconnexion puis reconnexion du résident', async () => {
  await resident.goto('/profil');
  await resident.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(resident).toHaveURL(/\/connexion$/);
  await resident.getByLabel('E-mail').fill(RESIDENT.email);
  await resident.getByLabel('Mot de passe', { exact: true }).fill('mauvais-mot-de-passe');
  await resident.getByRole('button', { name: 'Se connecter' }).click();
  await expect(resident.getByText('E-mail ou mot de passe incorrect.')).toBeVisible();
  await resident.getByLabel('Mot de passe', { exact: true }).fill(RESIDENT.password);
  await resident.getByRole('button', { name: 'Se connecter' }).click();
  await expect(resident.getByRole('heading', { name: /(Bonjour|Bon après-midi|Bonsoir) Amine/, level: 1 })).toBeVisible();
});
