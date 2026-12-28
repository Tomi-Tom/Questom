// Une partie en ligne, plusieurs appareils mélangés : enligne.mjs <tailles, séparées par des virgules> <joueurs> [option=valeur …]
// Chacun joue sur sa page. Une personne recharge, une autre disparaît puis revient, une dernière reste muette.
// Tout ce que reçoit chaque page est relu à la fin.
import { ADRESSE, NOMS, album, appareil, bilan, exige, ko, lireBilan, lireRegles, nu, ouvrir, planchePour, repondre, voter } from './outils.mjs';

const [T, N, ...regles] = process.argv.slice(2);
const n = Number(N);
const tailles = T.split(',');
const { muet = false, part = false, ...o } = lireRegles(regles);
const b = await ouvrir();
const T0 = Date.now();
const dit = (x) => console.log(`   ${((Date.now() - T0) / 1000).toFixed(0)} s, ${x}`);

const pages = [];
const etat = (p) => { for (let i = p.trames.length - 1; i >= 0; i--) if (p.trames[i].startsWith('{"t":"etat"')) return JSON.parse(p.trames[i]).vue; return null; };
const jusqua = async (f, quoi, ms = 15000) => { for (let i = 0; i < ms / 50; i++) { if (f()) return; await pages[0].waitForTimeout(50); } exige(false, `trop long : ${quoi}`); };
const suite = (p) => p.tape('.mains .bouton.ticket:not(:disabled)');
const entrer = async (i, code) => {
  const t = tailles[i % tailles.length];
  // Une personne sur deux passe par le lien d'invitation, les autres tapent le code.
  const p = await appareil(b, t, { options: i === 0 ? { manches: 3, ...o } : null, depart: code && i % 2 ? `?salon=${code}` : '' });
  p.nom = NOMS[i];
  p.vue = album(p, `enligne-${t}-${n}-${p.nom}`);
  if (!(await p.locator('.porte').count())) await p.tape(p.but('Chacun son appareil'));
  await p.locator('[name=prenom]').fill(p.nom);
  if (i < 2) await p.vue('ouvrir', { contraste: true });
  if (code === null) await p.tape(p.but('Ouvrir une table'));
  else {
    if (!(i % 2)) await p.locator('[name=code]').fill(code.toLowerCase());
    await p.tape(p.but('Rejoindre'));
  }
  await p.waitForSelector('.salle.en-ligne', { timeout: 15000 });
  pages.push(p);
  return p;
};

const hote = await entrer(0, null);
const code = etat(hote).code;
await hote.vue('salle-seul', { contraste: true });
for (let i = 1; i < n; i++) await entrer(i, code);
await hote.waitForFunction((k) => document.querySelectorAll('.assis li:not(.vide)').length === k, n);
await jusqua(() => Object.entries(o).every(([k, v]) => JSON.stringify(etat(pages[1]).options[k]) === JSON.stringify(v)), 'les réglages de l’hôte arrivent chez les autres');
ko(true, 'les réglages de l’hôte sont ceux de la table');
// On photographie un appareil de chaque taille.
const photos = tailles.map((t) => pages.find((p) => p.taille === t)).filter((p, i, l) => p && l.indexOf(p) === i);
const partout = async (nom, opt) => { for (const p of photos) if (!p.partie) await p.vue(nom, opt); };
await partout('salle');
await hote.tape(hote.but('Distribuer les formulaires'));
await jusqua(() => pages.every((p) => etat(p).partie), 'la partie commence');

const de = (id) => pages.find((p) => p.moi === id);
for (const p of pages) p.moi = etat(p).moi;
const lues = {};
let recharge = false, disparu = false, passe = false;
for (let tour = 0; tour < 300; tour++) {
  await hote.waitForTimeout(80);
  const { partie } = etat(hote);
  if (partie.phase === 'fin') break;
  const ici = pages.filter((p) => !p.partie);
  const attendus = () => etat(hote).partie.attendus;
  if (partie.phase === 'reponse') {
    const m = (lues[partie.tirage] = {});
    const [r, a] = [ici.at(-1), ici.at(-2)];
    if (!recharge) {
      // Quelqu'un recharge pendant qu'il écrit : il retrouve sa place et sa question.
      recharge = true;
      await r.reload();
      await r.waitForSelector('.a-remplir', { timeout: 15000 });
      ko(etat(r).moi === r.moi, `${r.nom} recharge et retrouve sa place`);
    }
    if (partie.manche === 1) {
      // Quelqu'un perd le réseau, les autres le voient, il revient.
      disparu = true;
      await a.goto('about:blank');
      await jusqua(() => etat(hote).membres.find((x) => x.id === a.moi).connecte === false, `les autres voient que ${a.nom} a disparu`);
      ko(true, `les autres voient que ${a.nom} a disparu`);
      await hote.vue('absent');
      await a.goto(ADRESSE);
      await a.waitForSelector('.a-remplir', { timeout: 15000 });
      ko(etat(a).moi === a.moi, `${a.nom} revient à sa place`);
    }
    const silencieux = muet && !passe ? r : null;
    for (const p of ici) {
      if (p === silencieux) continue;
      const q = await repondre(p, { vue: photos.includes(p) ? p.vue : null, nom: p.nom, partage: false });
      m[p.moi] = nu(q.question);
      if (p === ici[0] && ici.length > 1) {
        await p.waitForSelector('.deposee');
        await p.vue('depose', { contraste: true });
        // Relire sa question, tant que le doigt reste.
        const prise = await p.locator('.relire-prise').boundingBox();
        await p.bas(prise.x + 40, prise.y + 20);
        await p.waitForSelector('.relu .question');
        ko(nu(await p.locator('.relu .question').innerText()) === m[p.moi], `${p.nom} relit sa question en maintenant`);
        await p.vue('relire', { attente: 100 });
        await p.haut();
        await p.waitForFunction(() => !document.querySelector('.relu'));
      }
    }
    if (silencieux) {
      passe = true;
      dit('une personne ne répond pas : au bout d’un moment, l’hôte peut passer');
      await hote.but(/Ne plus attendre/).waitFor({ timeout: 90000 });
      await hote.vue('passer', { contraste: true });
      await hote.tape(hote.but(/Ne plus attendre/));
    }
    await jusqua(() => etat(hote).partie.phase !== 'reponse', 'toutes les réponses sont là');
    const comptes = Object.values(Object.values(m).reduce((c, q) => ({ ...c, [q]: (c[q] ?? 0) + 1 }), {}));
    ko(comptes.length <= 2, `manche ${partie.manche} : ${comptes.join(' et ')} personnes par question`);
    continue;
  }
  if (partie.phase === 'lecture') {
    const discute = partie.commune !== null || partie.options.commune === 'apres';
    await partout(discute ? 'discussion' : 'reponses', { contraste: true, attente: 650 });
    await suite(hote);
    await jusqua(() => etat(hote).partie.phase !== 'lecture' || (etat(hote).partie.commune !== null) !== (partie.commune !== null), 'la suite de la lecture');
    continue;
  }
  if (partie.phase === 'vote') {
    dit(`manche ${partie.manche}, on vote`);
    // On devine les imposteurs à leur question : ce que seule la vérification peut faire.
    const m = lues[partie.tirage] ?? {};
    const compte = Object.values(m).reduce((c, q) => ({ ...c, [q]: (c[q] ?? 0) + 1 }), {});
    const rare = Object.keys(compte).length > 1 ? Object.keys(compte).sort((x, y) => compte[x] - compte[y])[0] : null;
    const imposteurs = pages.filter((p) => rare && m[p.moi] === rare).map((p) => p.nom);
    if (part && partie.manche === 2) {
      // Quelqu'un quitte la table en plein vote : on continue sans lui.
      const q = ici.find((p) => p !== hote && !imposteurs.includes(p.nom));
      await q.tape(q.but('Menu'));
      await q.vue('menu', { contraste: true });
      await q.tape(q.but('Quitter la table'));
      await q.tape(q.but('Oui, je m’en vais'));
      await q.waitForSelector('.accueil');
      q.partie = true;
      ko(true, `${q.nom} quitte la table, et retrouve l’accueil`);
      await jusqua(() => !attendus().includes(q.moi), 'on ne l’attend plus');
      ici.splice(ici.indexOf(q), 1);
    }
    for (const p of ici) {
      if (!attendus().includes(p.moi)) continue;
      await p.waitForSelector('button.dossier', { timeout: 15000 });
      const autres = pages.filter((x) => x !== p && !x.partie).map((x) => x.nom);
      await voter(p, partie.manche % 2 ? imposteurs : autres.filter((x) => !imposteurs.includes(x)).slice(0, Math.max(1, imposteurs.length)));
      if (photos.includes(p)) await p.vue('vote', { contraste: true });
      await suite(p);
      await jusqua(() => !attendus().includes(p.moi) || etat(hote).partie.phase !== 'vote' || etat(hote).partie.revote !== partie.revote, `le vote de ${p.nom}`);
      if (photos.includes(p) && etat(hote).partie.phase === 'vote') await p.vue('a-vote', { contraste: true });
    }
    await hote.waitForTimeout(300);
    continue;
  }
  // Le dépouillement se regarde sur chaque écran, même si la partie a déjà avancé.
  const enScene = [];
  for (const p of ici) if ((await p.phase()) === 'depouillement') enScene.push(p);
  if (enScene.length) {
    for (const p of enScene) await p.waitForSelector('.mains .bouton.ticket:not(:disabled)', { timeout: 20000 });
    await partout(`accuse-${partie.manche}`, { contraste: true });
    for (const p of enScene) await suite(p);
    if (partie.phase !== 'bilan') continue;
  }
  if (partie.phase === 'chance') {
    const a = de(partie.attendus[0]);
    await a.waitForSelector('.tentative input');
    await partout('chance', { contraste: true });
    await a.vue('chance', { contraste: true });
    await a.locator('.tentative input').fill('Une question sur les chaussettes');
    await a.tape(a.but('C’est ça'));
    await jusqua(() => etat(hote).partie.phase !== 'chance' || etat(hote).partie.attendus[0] !== a.moi, 'la tentative');
    continue;
  }
  if (partie.phase === 'bilan') {
    for (const p of ici) await p.waitForSelector('.comparaison[data-temps="3"]', { timeout: 15000 });
    await partout(`bilan-${partie.manche}`, { contraste: true, attente: 900 });
    const lus = [];
    for (const p of ici) lus.push(JSON.stringify(await lireBilan(p, null)));
    ko(new Set(lus).size === 1, `manche ${partie.manche} : le même bilan sur les ${ici.length} écrans`);
    if (partie.options.manches === 0 && partie.manche === 2) await hote.tape(hote.but('Finir la partie'));
    else await suite(hote);
    await jusqua(() => etat(hote).partie.phase === 'fin' || etat(hote).partie.manche !== partie.manche, 'la manche suivante');
    if (etat(hote).partie.phase === 'reponse') for (const p of ici) await p.waitForSelector('.a-remplir', { timeout: 15000 });
    continue;
  }
}
exige(etat(hote).partie.phase === 'fin', 'la partie n’est pas allée au bout');
await hote.waitForSelector('.fin');
await partout('fin', { contraste: true });
// Rejouer ensemble, sans rien retaper.
await hote.tape(hote.but('Rejouer ensemble'));
await jusqua(() => etat(hote).partie.phase === 'reponse', 'on rejoue');
await pages.find((p) => p !== hote && !p.partie).waitForSelector('.a-remplir', { timeout: 15000 });
ko(etat(hote).partie.manche === 1 && etat(hote).partie.joueurs.every((j) => j.points === 0), 'on rejoue ensemble, les points à zéro');

// ─── Tout ce qui est passé sur le fil ───
const bilans = {};
for (const p of pages) for (const m of p.trames) if (m.startsWith('{"t":"etat"')) { const q = JSON.parse(m).vue.partie; if (q?.bilan) bilans[q.tirage] = q.bilan; }
let relus = 0;
const fuites = [];
for (const p of pages)
  for (const m of p.trames) {
    if (!m.startsWith('{"t":"etat"')) { if (/imposteur|modele|cote/.test(m)) fuites.push(`${p.nom} : ${m.slice(0, 80)}`); continue; }
    const { partie: q } = JSON.parse(m).vue;
    if (!q || q.phase === 'bilan' || q.phase === 'fin' || !bilans[q.tirage]) continue;
    relus++;
    const { modele, cote, imposteurs } = bilans[q.tirage];
    const lis = (c) => modele.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, x, y) => (c ? y : x));
    const [commune, autre] = [lis(cote), lis(1 - cote)];
    const faux = imposteurs.includes(q.moi?.id);
    const brut = JSON.stringify(q);
    if (q.moi && q.moi.question !== (faux ? autre : commune)) fuites.push(`${p.nom} n’a pas la bonne question`);
    if (!faux && brut.includes(autre)) fuites.push(`${p.nom} reçoit la question de l’imposteur`);
    if (faux && q.commune === null && brut.includes(commune)) fuites.push(`${p.nom}, imposteur, reçoit la question de la table trop tôt`);
    if (/"(imposteurs|modele|cote)":[["\d]/.test(brut.replace(/"options":\{[^}]*\}/, ''))) fuites.push(`${p.nom} reçoit de quoi deviner l’imposteur`);
    if (q.phase === 'reponse' && q.reponses.length) fuites.push(`${p.nom} voit des réponses trop tôt`);
    if (q.options.vote === 'secret' && (q.bulletins.length || q.scrutins.some((s) => s.votes.some((x) => x.de >= 0)))) fuites.push(`${p.nom} voit qui vote quoi`);
    if (q.scrutins.some((s) => s.suite === 'revote' && (s.coupables.length || s.accuses.length))) fuites.push(`${p.nom} apprend qui est coupable avant le second vote`);
  }
exige(fuites.length === 0, `${fuites.length} fuite(s) : ${[...new Set(fuites)].slice(0, 5).join(' ; ')}`);
ko(relus > 0, `${relus} messages relus chez ${n} personnes : aucun secret, aucun vote avant l’heure`);
ko(recharge && disparu, 'une page rechargée et une coupure, sans rien perdre');
for (const p of pages) p.vue.erreurs();
for (const p of photos) await planchePour(p.taille, p.vue.fichiers, `planche-enligne-${p.taille}-${n}-${p.nom}`);
bilan();
await b.close();
