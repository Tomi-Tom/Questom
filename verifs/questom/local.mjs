// Une partie entière sur un seul appareil : local.mjs <taille> <joueurs> [option=valeur …]
// En plus des réglages : votes=juste,faux,egal (par manche), clavier=true, laisse=reponse|debat (on laisse filer le temps).
import { NOMS, album, appareil, bilan, exige, ko, lireBilan, lireRegles, nu, ouvrir, planchePour, repondre, voter } from './outils.mjs';

const [T, N, ...regles] = process.argv.slice(2);
const n = Number(N);
const { votes = 'juste,faux,egal', clavier = false, laisse = '', calme = false, ...o } = lireRegles(regles);
const modes = votes.split(',');
const b = await ouvrir();
const p = await appareil(b, T, { options: { manches: 3, ...o }, calme });
const vue = album(p, `local-${T}-${n}`);
const etat = () => p.evaluate(() => JSON.parse(localStorage.getItem('questom.partie')));
const marque = () => p.evaluate(() => { const t = document.querySelector('.table'); return `${t?.dataset.phase} ${t?.dataset.garde} ${localStorage.getItem('questom.partie')?.length} ${document.querySelector('.consigne h1')?.innerText}`; });
const suite = async () => {
  await p.waitForSelector('.mains .bouton.ticket:not(:disabled)', { timeout: 15000 });
  const avant = await marque();
  // À l'ordinateur, une touche ne répond pas juste après un changement d'écran : c'est voulu.
  if (clavier) { await p.waitForTimeout(500); await p.keyboard.press('Enter'); }
  else await p.tape('.mains .bouton.ticket:not(:disabled)');
  for (let i = 0; i < 80 && (await marque()) === avant; i++) await p.waitForTimeout(50);
  exige((await marque()) !== avant, `le ticket n’a rien fait (${avant})`);
};
const texte = () => p.evaluate(() => document.body.textContent).then(nu);
const versions = (q) => [0, 1].map((c) => q.modele.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, x, y) => (c ? y : x)));

await vue('accueil', { attente: 2600, contraste: true });
await p.tape(p.but(/Ouvrir les dossiers|Sur un seul/));
await p.waitForSelector('.registre');
for (let i = 0; i < n; i++) {
  if ((await p.locator('.registre input').count()) <= i) await p.tape(p.but('Ajouter quelqu’un'));
  await p.locator('.registre input').nth(i).fill(NOMS[i]);
}
await vue('preparer');
await p.tape(p.but('Distribuer les formulaires'));
await p.waitForSelector('.table', { timeout: 20000 });

const max = Math.max(1, Math.ceil(n / 2) - 1);
const allures = new Map();
let manche = 0, deposes = 0, recharge = false, sansTemps = false;
const formes = {}, combien = [];
for (let tour = 0; tour < 900; tour++) {
  const phase = await p.phase();
  if (phase === 'fin') break;
  const s = await etat();
  exige(s, `plus de partie à ${phase}`);
  const m = s.manche, q = m.question, [v0, v1] = versions(q).map(nu);
  const nom = (id) => s.joueurs.find((j) => j.id === id).nom;
  const imposteurs = m.imposteurs.map(nom);
  const commune = [v0, v1][q.cote], autre = [v0, v1][1 - q.cote];
  if (m.numero !== manche) {
    manche = m.numero; deposes = 0; allures.clear();
    combien.push(imposteurs.length);
    exige(imposteurs.length <= max, `${imposteurs.length} imposteurs à ${n}`);
    if (typeof o.imposteurs === 'number') ko(imposteurs.length === Math.min(o.imposteurs, max), `manche ${manche} : ${imposteurs.length} imposteur(s)`);
    if (o.imposteurs === undefined) ko(imposteurs.length === 1, `manche ${manche} : un seul imposteur`);
    formes[q.forme] = (formes[q.forme] ?? 0) + 1;
  }
  // Tant qu'on n'a pas comparé, l'autre question ne se lit nulle part, sauf sur son formulaire.
  const page = await texte();
  if (phase !== 'reponse' && phase !== 'bilan') exige(!page.includes(autre), `l’autre question se lit pendant ${phase}`);
  if (phase === 'garde' || (phase === 'lecture' && !m.montree)) exige(!page.includes(commune), `la question se lit pendant ${phase}`);
  if (phase === 'garde') {
    await vue(s.phase === 'vote' ? 'passe-vote' : 'passe', { contraste: true });
    if (clavier) await suite();
    else await p.tape(p.but(/C’est moi/));
    await p.waitForFunction(() => !document.querySelector('.table[data-garde]'));
    continue;
  }
  if (phase === 'reponse') {
    const qui = s.joueurs.find((j) => j.id === m.participants.filter((id) => !m.reponses.some((r) => r.joueur === id))[0]).nom;
    const faux = imposteurs.includes(qui);
    // Le formulaire de l'imposteur a la même allure que les autres, au texte près.
    const allure = await p.evaluate(() => document.querySelector('.table').outerHTML.replace(/<p class="(question|identite)"[^>]*>.*?<\/p>/g, '').replace(/data-(tour|fait)="true"/g, '').replace(/<ul class="dossiers.*<\/ul>/s, '').replace(/<h1>.*<\/h1>/s, '').replace(/<div class="barre-fin".*?<\/header>/s, ''));
    allures.set(faux ? 'autre' : 'table', allure);
    if (!recharge && deposes === 1) {
      // L'appareil se recharge pendant qu'on écrit : la partie revient, la question non.
      recharge = true;
      await p.reload();
      await p.waitForSelector('.table');
      ko((await p.phase()) === 'garde' && !(await texte()).includes(faux ? autre : commune), 'après un rechargement, il faut redire que c’est bien soi');
      continue;
    }
    if (laisse === 'reponse' && !sansTemps && deposes === 2) {
      // Le temps file : rien d'écrit, on passe au suivant sans bloquer.
      sansTemps = true;
      await vue('minuteur');
      await p.waitForTimeout(o.tempsReponse * 1000 + 800);
      const r = (await etat()).manche.reponses.find((x) => x.joueur === m.participants[2]);
      ko(r && r.valeur === null, 'temps écoulé : on fait sans sa réponse');
      deposes++;
      continue;
    }
    const lu = await repondre(p, { vue, nom: qui, clavier });
    ko(nu(lu.question) === (faux ? autre : commune), `manche ${manche} : ${qui} a la question ${faux ? 'de l’imposteur' : 'de la table'}, « ${lu.question.replace(/\s+/g, ' ')} »`);
    deposes++;
    await p.waitForFunction(() => document.querySelector('.table')?.dataset.garde || document.querySelector('.table')?.dataset.phase !== 'reponse');
    continue;
  }
  if (phase === 'lecture') {
    if (deposes) { ko(new Set(allures.values()).size === 1, `manche ${manche} : rien ne distingue le formulaire de l’imposteur`); deposes = 0; }
    ko((await p.locator('.fiche .ecrit, .fiche em').count()) === n, `les ${n} réponses sont sur la table`);
    if (!m.montree && o.commune !== 'apres') { await vue('reponses', { contraste: true }); await suite(); ko(nu(await p.locator('.commune .question').innerText()) === commune, 'la question de la table s’affiche'); continue; }
    await vue('discussion', { contraste: true, attente: 700 });
    if (laisse === 'debat' && manche === 1) { await p.waitForTimeout(o.tempsDebat * 1000 + 500); ko((await etat()).phase === 'vote', 'temps écoulé : on vote'); continue; }
    await suite();
    continue;
  }
  if (phase === 'vote') {
    const mode = modes[(manche - 1) % modes.length];
    const moi = nom(m.participants.filter((id) => !m.bulletins.some((v) => v.de === id))[0]);
    const autres = m.participants.map(nom).filter((x) => x !== moi && m.candidats.map(nom).includes(x));
    const rang = m.bulletins.length;
    ko(!(await p.locator('button.dossier .nom').allInnerTexts()).includes(moi), `${moi} ne peut pas se tamponner`);
    if (rang === 1 && o.vote !== 'ouvert') ko(!(await p.locator('.tampons,.suspect').count()), 'le vote d’avant ne se voit plus');
    const vise = mode === 'juste' ? imposteurs : mode === 'faux' ? autres.filter((x) => !imposteurs.includes(x)).slice(0, Math.max(1, imposteurs.length)) : mode === 'personne' ? [] : [autres[rang % autres.length]];
    await voter(p, vise);
    if (mode !== 'personne') await vue(`vote${rang > 0 && o.vote === 'ouvert' ? '-ouvert' : ''}`, { contraste: true });
    await suite();
    continue;
  }
  if (phase === 'depouillement') {
    await vue(`compte-${manche}`, { attente: 700 });
    await p.waitForSelector('.mains .bouton.ticket:not(:disabled)', { timeout: 15000 });
    await vue(`accuse-${manche}`, { contraste: true, attente: 500 });
    await suite();
    continue;
  }
  if (phase === 'chance') {
    await p.waitForSelector('.tentative input');
    await vue('chance', { contraste: true });
    await p.locator('.tentative input').fill(manche === 1 ? versions(q)[q.cote] : 'Une question sur les chaussettes');
    await p.tape(p.but('C’est ça'));
    await p.waitForFunction((k) => { const x = JSON.parse(localStorage.getItem('questom.partie')); return x.phase === 'bilan' || x.manche.chances.filter((c) => c.texte !== null).length > k; }, m.chances.filter((c) => c.texte !== null).length);
    await p.waitForTimeout(150);
    continue;
  }
  if (phase === 'bilan') {
    const lu = await lireBilan(p, vue, manche);
    ko(nu(lu.verte) === commune && (imposteurs.length === 0 ? lu.rose === null : nu(lu.rose) === autre), `manche ${manche} : le bilan montre les deux questions`);
    ko(JSON.stringify([...lu.imposteurs].sort()) === JSON.stringify([...imposteurs].sort()), `manche ${manche} : imposteur(s) ${imposteurs.join(', ') || 'personne'}`);
    if (o.commune === 'apres' && manche === 2 && (await p.but('Revoir ce qu’il a deviné').count())) {
      const avant = s.joueurs.map((j) => j.points).join();
      await p.tape(p.but('Revoir ce qu’il a deviné'));
      await vue('recompter', { contraste: true });
      await p.tape(p.but('Oui, ça compte'));
      await p.waitForTimeout(150);
      ko((await etat()).joueurs.map((j) => j.points).join() !== avant, 'une réponse acceptée change les points');
    }
    if (o.manches === 0 && manche === 2) { await p.tape(p.but('Finir la partie')); await p.waitForSelector('.fin'); continue; }
    if (manche === 1 && !clavier) {
      // Appuyer deux fois ne saute pas une manche.
      await p.tape('.mains .bouton.ticket:not(:disabled)');
      await p.waitForFunction((k) => document.querySelector('.fin') || JSON.parse(localStorage.getItem('questom.partie'))?.manche.numero !== k, manche, { timeout: 20000 });
      continue;
    }
    if ((o.manches ?? 3) === manche) { await p.tape('.mains .bouton.ticket:not(:disabled)'); await p.waitForSelector('.fin'); } else await suite();
    continue;
  }
  exige(false, `écran inattendu : ${phase}`);
}
ko(manche === (o.manches || (o.manches === 0 ? 2 : 3)), `${manche} manches jouées`);
await vue('fin', { contraste: true });
ko((await p.locator('.deux-versions').count()) === manche, 'la fin rappelle toutes les questions');
if (o.imposteurs === 'surprise') console.log(`   imposteurs par manche : ${combien.join(', ')}`);
console.log(`   formes jouées : ${JSON.stringify(formes)}`);
vue.erreurs();
await planchePour(T, vue.fichiers, `planche-local-${T}-${n}`);
bilan();
await b.close();
