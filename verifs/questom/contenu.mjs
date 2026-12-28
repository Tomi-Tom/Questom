// Tout ce qui se lit hors de la partie, et chaque réglage touché une fois : contenu.mjs <taille>
import { NOMS, album, appareil, bilan, ko, nu, ouvrir, planchePour } from './outils.mjs';

const T = process.argv[2];
const b = await ouvrir();
const p = await appareil(b, T, { calme: true });
const vue = album(p, `contenu-${T}`);
const bas = (sel) => p.locator(sel).first().evaluate((e) => { e.scrollTop = e.scrollHeight; });
await p.waitForTimeout(500);
await vue('accueil', { contraste: true });
await p.tape(p.but('Comment on joue'));
await vue('regles', { contraste: true });
await bas('.feuillet-corps');
await vue('regles-bas', { contraste: true });
await p.keyboard.press('Escape');
ko(!(await p.locator('[role=dialog]').count()), 'Échap ferme les règles');
await p.tape(p.but('Les questions'));
await p.waitForSelector('.classeur', { timeout: 20000 });
await vue('questions', { contraste: true });
await p.tape(p.but('Voir un exemple'));
await vue('questions-exemple', { contraste: true });
const familles = () => p.evaluate(() => JSON.parse(localStorage.getItem('questom.options') ?? '{}').familles ?? []);
const cases = p.locator('.familles .case');
ko(!(await cases.last().locator('input').isChecked()) && (await cases.first().locator('input').isChecked()), 'les piquantes ne sont pas cochées au départ, les autres oui');
await p.tape(cases.last());
ko((await familles()).length === (await cases.count()), 'les piquantes se cochent');
await p.tape(cases.last());
await p.tape(p.locator('.rayon summary').first());
await vue('questions-rayon', { contraste: true });
const avant = await p.locator('.total').innerText();
await p.locator('.recherche input').fill('dino');
await vue('questions-recherche', { contraste: true });
await p.tape(p.locator('.rayon .case').first());
ko((await p.locator('.total').innerText()) !== avant, `cocher un thème change le compte (${(await p.locator('.total').innerText()).slice(0, 60)})`);
await p.tape(p.but('Garder ces questions'));
ko((await p.evaluate(() => JSON.parse(localStorage.getItem('questom.options')).themes.length)) > 0, 'les thèmes choisis sont gardés');
if (await p.locator('.accueil .porte').count()) { await p.tape(p.but('Rejoindre')); await vue('porte-erreur', { contraste: true }); }
else { await p.tape(p.but('Chacun son appareil')); await p.waitForSelector('.porte'); await vue('porte', { contraste: true }); await p.tape(p.but('Rejoindre')); await vue('porte-erreur', { contraste: true }); await p.tape('.retour'); }

// ─── Les réglages, l'un après l'autre ───
await p.tape(p.but(/Ouvrir les dossiers|Sur un seul/));
await p.waitForSelector('.reglages');
await vue('preparer-vide', { contraste: true });
await p.tape(p.but('Distribuer les formulaires'));
await vue('preparer-erreur', { contraste: true });
for (let i = 0; i < 7; i++) {
  if ((await p.locator('.registre input').count()) <= i) await p.tape(p.but('Ajouter quelqu’un'));
  await p.locator('.registre input').nth(i).fill(NOMS[i]);
}
const lues = () => p.evaluate(() => JSON.parse(localStorage.getItem('questom.options')));
const bouge = new Set();
let av = await lues();
const toucher = async (zone) => {
  const l = zone.locator('.choix label, .case');
  for (let i = 0; i < (await l.count()); i++) {
    if (await l.nth(i).evaluate((e) => e.querySelector('input').type === 'radio' && e.querySelector('input').checked)) continue;
    await p.tape(l.nth(i));
    const ap = await lues();
    for (const k of Object.keys(ap)) if (JSON.stringify(ap[k]) !== JSON.stringify(av[k])) bouge.add(k);
    av = ap;
  }
};
const uns = (zone) => zone.locator('.choix').evaluateAll((l) => l.every((f) => f.querySelectorAll('label.pris').length === 1));
await toucher(p.locator('.reglages > .choix').first());
await p.tape(p.locator('.reglages > .choix').first().locator('label').last());
await p.tape(p.locator('.reglages > .case').first());
for (const k of Object.keys(await lues())) if (JSON.stringify((await lues())[k]) !== JSON.stringify(av[k])) bouge.add(k);
av = await lues();
await toucher(p.locator('.reglages > .choix').nth(1));
await vue('reglages-haut', { contraste: true });
for (const g of ['Les questions', 'Le temps', 'La discussion', 'Le vote']) {
  const zone = p.locator('.groupe', { has: p.locator('summary strong', { hasText: new RegExp(`^${g}$`) }) });
  await p.tape(zone.locator('summary'));
  await toucher(zone);
  // Une case n'apparaît qu'avec le bon choix : on repasse une fois.
  await toucher(zone);
  ko(await uns(zone), `${g} : un choix, et un seul, est marqué`);
  await vue(`reglages-${g.split(' ')[1]}`, { contraste: true, attente: 200 });
  await p.tape(zone.locator('summary'));
}
const attendus = ['imposteurs', 'zero', 'manches', 'source', 'tempsReponse', 'tempsDebat', 'commune', 'derniereChance', 'vote', 'egalite'];
ko(attendus.every((k) => bouge.has(k)), `chaque réglage se change et se garde${attendus.filter((k) => !bouge.has(k)).map((k) => ` (pas ${k})`).join('')}`);

// ─── La pause, en pleine partie ───
await p.evaluate(() => localStorage.setItem('questom.options', JSON.stringify({ familles: ['quotidien'], source: 'ecrites' })));
await p.reload();
await p.waitForSelector('.registre');
for (let i = 0; i < 3; i++) await p.locator('.registre input').nth(i).fill(NOMS[i]);
await p.tape(p.but('Distribuer les formulaires'));
await p.waitForSelector('.table');
const enCours = () => p.evaluate(() => JSON.parse(localStorage.getItem('questom.partie')).manche);
await p.tape(p.but('Menu'));
await vue('pause', { contraste: true });
const cle = (await enCours()).question.cle;
const passer = async () => { await p.tape(p.but('Passer cette question')); await p.tape(p.but('Oui, une autre')); await p.waitForTimeout(400); };
await passer();
ko((await enCours()).question.cle !== cle && (await enCours()).numero === 1, 'passer une question en donne une autre, sans compter la manche');
// Pour la suite, il faut une question où l'on écrit.
for (let i = 0; i < 25 && (await enCours()).question.forme !== 'texte'; i++) { await p.tape(p.but('Menu')); await passer(); }
await p.tape(p.but('Menu'));
await p.tape(p.but('Arrêter la partie'));
await vue('pause-confirmer', { contraste: true });
await p.keyboard.press('Escape');
// Le retour du téléphone ouvre la pause, il ne quitte pas la partie.
await p.goBack().catch(() => null);
await p.waitForTimeout(200);
ko((await p.locator('.table').count()) === 1 && (await p.locator('[role=dialog]').count()) === 1, 'le bouton retour ouvre la pause et garde la partie');
await p.keyboard.press('Escape');

// ─── Le secret, quand l'appareil bouge ───
const ouvrirForm = async () => { if (await p.but(/C’est moi/).count()) await p.tape(p.but(/C’est moi/)); await p.waitForSelector('.a-remplir .question'); };
const cachee = async () => { const q = (await enCours()).question.modele.split(/[[\]|]/).map(nu).filter((x) => x.length > 7); const t = nu(await p.evaluate(() => document.body.textContent)); return (await p.phase()) === 'garde' && !q.some((x) => t.includes(x)); };
await ouvrirForm();
await p.locator('.ligne-reponse input').fill('un début');
await p.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
await p.waitForTimeout(100);
ko(await cachee(), 'application quittée : la question se cache');
await p.evaluate(() => { delete document.hidden; });
await ouvrirForm();
ko((await p.locator('.ligne-reponse input').inputValue()) === 'un début', 'et ce qui était écrit est encore là');
const { width: w, height: h } = p.viewportSize();
await p.evaluate(() => document.activeElement?.blur());
await p.setViewportSize({ width: h, height: w });
await p.waitForTimeout(250);
ko(await cachee(), 'appareil tourné : la question se cache');
await p.setViewportSize({ width: w, height: h });
await p.waitForTimeout(200);
await ouvrirForm();
await p.reload();
await p.waitForSelector('.table');
ko(await cachee(), 'page rechargée : la question se cache');
await p.tape(p.but('Menu'));
await p.tape(p.but('Revenir à l’accueil'));
await vue('accueil-reprise', { contraste: true });
await p.tape(p.locator('.reprise'));
await p.waitForSelector('.table');
ko(await cachee(), 'la partie se reprend depuis l’accueil, sans montrer la question');
vue.erreurs();
await planchePour(T, vue.fichiers, `planche-contenu-${T}`);
bilan();
await b.close();
