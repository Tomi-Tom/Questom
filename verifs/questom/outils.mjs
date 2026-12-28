// Ce que partagent les vérifications : ouvrir un appareil, remplir un formulaire, mesurer, assembler les captures.
import fs from 'fs';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { lisible } from '../lisible.mjs';

export const ADRESSE = 'http://localhost:5200/';
export const ouvrir = () => chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
export const taille = (t) => t.replace('t', '').split('x').map(Number);
export const auDoigt = (t) => t.endsWith('t');
const VUES = 'questom/vues/';
fs.mkdirSync(VUES, { recursive: true });

export const NOMS = ['Léa', 'Karim', 'Jeanne', 'Marius', 'Inès', 'Théo', 'Nadia', 'Paul', 'Bastien-Louis', 'Zoé', 'Salomé', 'Hugo'];
let mauvais = 0;
export const ko = (vrai, quoi) => {
  if (!vrai) mauvais++;
  console.log(`${vrai ? 'OK' : 'KO'} ${quoi}`);
};
/** Une chose qui doit être vraie, sinon la vérification s'arrête là. */
export const exige = (vrai, quoi) => {
  if (vrai) return;
  console.log(`KO EXC ${quoi}`);
  throw new Error(quoi);
};
/** Un seul point à revoir suffit à faire échouer la vérification. */
export const bilan = () => {
  console.log(`fini, ${mauvais} point(s) à revoir`);
  if (mauvais) process.exitCode = 1;
};
/** « imposteurs=2 commune=apres familles=nombres,amis » → des réglages. */
export const lireRegles = (l) =>
  Object.fromEntries(
    l.map((r) => {
      const [k, v] = r.split('=');
      return [k, k === 'familles' || k === 'themes' ? v.split(',') : /^-?\d+$/.test(v) ? Number(v) : v === 'true' ? true : v === 'false' ? false : v];
    }),
  );
export const nu = (t) => t.replace(/[\s\u00a0\u202f]+/g, '');

/** Ce qui reste visible au-dessus du clavier, barre du navigateur comprise. */
const CLAVIERS = { '390x844': 420, '390x664': 330, '360x640': 330, '320x568': 252, '844x390': 178, '820x1180': 760, '1180x820': 400 };

export async function appareil(b, t, { options = null, depart = '', calme = false } = {}) {
  const [width, height] = taille(t);
  const doigt = auDoigt(t);
  const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: doigt ? 2 : 1, hasTouch: doigt, isMobile: doigt, reducedMotion: calme ? 'reduce' : 'no-preference' });
  if (options) await c.addInitScript((o) => { if (location.protocol !== 'about:' && !sessionStorage.getItem('pose')) { localStorage.setItem('questom.options', JSON.stringify(o)); sessionStorage.setItem('pose', '1'); } }, options);
  // Un faux clavier : comme sur iPhone, la page garde sa taille et seule la partie visible rétrécit.
  if (doigt)
    await c.addInitScript(() => {
      let h = 0;
      const v = new EventTarget();
      const def = (k, get) => Object.defineProperty(v, k, { get });
      def('width', () => innerWidth); def('height', () => h || innerHeight); def('scale', () => 1);
      for (const k of ['offsetTop', 'offsetLeft', 'pageTop', 'pageLeft']) def(k, () => 0);
      Object.defineProperty(window, 'visualViewport', { get: () => v });
      window.addEventListener('resize', () => v.dispatchEvent(new Event('resize')));
      window.__clavier = (n) => { h = n; v.dispatchEvent(new Event('resize')); };
    });
  const p = await c.newPage();
  Object.assign(p, { taille: t, doigt, err: [], trames: [], envois: [] });
  p.on('pageerror', (e) => p.err.push('EXC ' + e.message));
  p.on('console', (m) => m.type() === 'error' && !/WebSocket|ERR_INTERNET|favicon/.test(m.text()) && p.err.push('console ' + m.text()));
  p.on('websocket', (w) => {
    w.on('framereceived', (f) => p.trames.push(String(f.payload)));
    w.on('framesent', (f) => p.envois.push(String(f.payload)));
  });
  p.cdp = await c.newCDPSession(p);
  p.bas = async (x, y) => (doigt ? p.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }) : (await p.mouse.move(x, y), await p.mouse.down()));
  p.haut = () => (doigt ? p.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) : p.mouse.up());
  p.tape = async (sel, ms = 30) => {
    const l = typeof sel === 'string' ? p.locator(sel).first() : sel.first();
    await l.waitFor({ state: 'visible', timeout: 12000 });
    await l.evaluate((e) => { if (e.closest('.ecran,.feuillet-corps')) e.scrollIntoView({ block: 'center' }); });
    // Un ticket qui sort de sa fente se prend quand il est sorti.
    await l.evaluate((e) => Promise.race([Promise.all(e.getAnimations().map((a) => a.finished.catch(() => 0))), new Promise((f) => setTimeout(f, 2500))]));
    let r = await l.boundingBox();
    // Ce qui bouge encore ne se vise pas.
    for (let i = 0; i < 20; i++) { await p.waitForTimeout(40); const q = await l.boundingBox(); if (q && Math.abs(q.y - r.y) < 0.5 && Math.abs(q.x - r.x) < 0.5) break; r = q ?? r; }
    await p.bas(r.x + r.width / 2, r.y + r.height / 2);
    await p.waitForTimeout(ms);
    await p.haut();
    await p.waitForTimeout(30);
  };
  p.but = (nom) => p.getByRole('button', { name: nom });
  p.phase = () => p.evaluate(() => { const t = document.querySelector('.table'); return t ? (t.dataset.garde ? 'garde' : t.dataset.phase) : document.querySelector('.fin') ? 'fin' : 'ailleurs'; });
  p.titre = () => p.evaluate(() => document.querySelector('.consigne h1')?.innerText ?? '');
  await p.goto(ADRESSE + depart);
  await p.waitForSelector('.ecran,.table');
  await p.evaluate(() => document.fonts.ready);
  return p;
}

const MOTS = ['une vieille chaussette', 'dormir', 'le chat du voisin', 'des pâtes', 'mon téléphone, évidemment', 'rien du tout', 'un parapluie cassé et trois biscuits mous', 'ma sœur', 'le dimanche', 'beaucoup trop de café', 'un hamster', 'la télécommande'];
let depose = 0;
/** Remplit le formulaire ouvert, comme un vrai joueur. Rend la question lue et la réponse donnée. */
export async function repondre(p, { vue = null, nom = '', clavier = false, partage = true } = {}) {
  await p.waitForSelector('.a-remplir .question');
  const question = (await p.locator('.a-remplir .question').innerText()).trim();
  const forme = await p.evaluate(() => (document.querySelector('.a-remplir .notes') ? 'note' : document.querySelector('.a-remplir .gens') ? 'personne' : document.querySelector('.a-remplir .nombre') ? 'nombre' : 'texte'));
  let reponse;
  ko(await p.locator('.mains .bouton.ticket').isDisabled(), `${nom} : on ne dépose pas un formulaire vide`);
  if (forme === 'texte' || forme === 'nombre') {
    reponse = forme === 'texte' ? MOTS[depose % MOTS.length] : String([3, 12, 45, 200, 7, 1500][depose % 6]);
    const champ = p.locator('.ligne-reponse input');
    // En ligne sur téléphone, le clavier ne s'ouvre qu'au doigt : c'est le téléphone qui l'impose.
    if (partage || !p.doigt) ko(await champ.evaluate((e) => e === document.activeElement), `${nom} : le champ est prêt, sans le toucher`);
    else await p.tape(champ);
    if (vue) await vue(`remplir-${forme}`, { contraste: true });
    await champ.pressSequentially(reponse, { delay: 4 });
    if (p.doigt) await auDessusDuClavier(p, vue, forme);
  } else {
    if (vue) await vue(`remplir-${forme}`, { contraste: true });
    const l = p.locator(forme === 'note' ? '.notes button' : '.gens button');
    const i = (depose * 3 + 1) % (await l.count());
    reponse = nu(await l.nth(i).innerText());
    await p.tape(l.nth(i));
    ko((await l.nth(i).getAttribute('aria-checked')) === 'true', `${nom} : ${reponse} est coché`);
  }
  depose++;
  if (vue) await vue(`rempli-${forme}`);
  if (clavier) { await p.waitForTimeout(500); await p.keyboard.press('Enter'); }
  else await p.tape('.mains .bouton.ticket:not(:disabled)');
  return { question, forme, reponse };
}
const claviersVus = new Set();
/** Clavier sorti : la question, la ligne et le ticket se voient en entier, ensemble. */
async function auDessusDuClavier(p, vue, forme) {
  const h = CLAVIERS[p.taille.replace('t', '')];
  if (!h) return;
  await p.evaluate((n) => window.__clavier(n), h);
  await p.waitForTimeout(120);
  const r = await p.evaluate((h) => {
    const sort = [];
    const boites = ['.a-remplir .question', '.a-remplir .ligne-reponse input', '.mains .bouton.ticket'].map((s) => [s, document.querySelector(s).getBoundingClientRect()]);
    for (const [s, b] of boites) if (b.top < 0 || b.bottom > h + 0.5) sort.push(`${s} ${Math.round(b.top)} à ${Math.round(b.bottom)} pour ${h}`);
    for (let i = 0; i < 3; i++) for (let k = i + 1; k < 3; k++) { const [a, b] = [boites[i][1], boites[k][1]]; if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2) sort.push(`${boites[i][0]} sur ${boites[k][0]}`); }
    return sort;
  }, h);
  const q = await p.locator('.a-remplir .question').innerText();
  ko(r.length === 0, `clavier sorti (${h} px) : question de ${q.length} lettres, ligne et ticket visibles${r.map((x) => `\n    ${x}`).join('')}`);
  const cle = `${p.taille}${forme}`;
  if (vue && (!claviersVus.has(cle) || r.length)) {
    claviersVus.add(cle);
    const x = `${VUES}clavier-${p.taille}-${forme}${r.length ? '-rate' : ''}.png`;
    await p.screenshot({ path: x, clip: { x: 0, y: 0, width: p.viewportSize().width, height: h } });
  }
  await p.evaluate(() => window.__clavier(0));
  await p.waitForTimeout(80);
}

/** Pose les tampons sur les prénoms voulus d'abord, autant qu'il en faut. */
export async function voter(p, dAbord, { max = 9 } = {}) {
  const noms = await p.locator('button.dossier .nom').allInnerTexts();
  const ordre = [...noms].sort((a, z) => dAbord.includes(z) - dAbord.includes(a));
  const libre = /Autant de tampons/.test(await p.locator('.consigne').innerText());
  // Le seul imposteur, c'est celui qui vote : il accuse quelqu'un d'autre, sauf si l'on peut n'accuser personne.
  const vises = ordre.filter((x) => dAbord.includes(x)).slice(0, max);
  if (libre && vises.length === 0 && (await p.locator('.mains .bouton.ticket').isDisabled())) vises.push(ordre[0]);
  if (libre) for (const q of vises) await p.tape(p.locator('button.dossier', { has: p.locator('.nom', { hasText: new RegExp(`^${q}$`) }) }));
  else
    for (const q of ordre) {
      if (await p.locator('.mains .bouton.ticket').isEnabled()) break;
      await p.tape(p.locator('button.dossier', { has: p.locator('.nom', { hasText: new RegExp(`^${q}$`) }) }));
    }
  return noms;
}

/** Le bilan : les deux feuilles coïncident, puis se séparent. Rend ce qu'on y lit. */
export async function lireBilan(p, vue, numero) {
  if (vue) {
    await p.waitForSelector('.comparaison[data-temps="1"],.comparaison[data-seul]', { timeout: 6000 }).catch(() => null);
    await p.waitForTimeout(820);
    const ecart = await p.evaluate(() => {
      if (document.querySelector('.comparaison')?.dataset.temps !== '1') return null;
      const [v, r] = ['.vert', '.rose'].map((s) => document.querySelector(`.comparaison ${s}`).getBoundingClientRect());
      return Math.max(Math.abs(v.top - r.top), Math.abs(v.left - r.left), Math.abs(v.height - r.height));
    });
    if (ecart !== null) {
      ko(ecart < 1.2, `les deux formulaires se superposent (écart ${ecart.toFixed(1)} px)`);
      await vue(`superpose-${numero}`, { attente: 0 });
    }
  }
  await p.waitForSelector('.comparaison[data-temps="3"]', { timeout: 9000 });
  if (vue) await vue(`bilan-${numero}`, { attente: 1000, contraste: true });
  return p.evaluate(() => {
    const lis = (s) => document.querySelector(s)?.innerText ?? null;
    return { verte: lis('.comparaison .vert .question'), rose: lis('.comparaison .rose .question'), imposteurs: [...document.querySelectorAll('.dossier[data-imposteur] .nom')].map((e) => e.innerText) };
  });
}

// ─── Mesurer ce qu'on voit ───────────────────────────────────────────────────
export const mesure = (p) => p.evaluate(() => {
  const W = innerWidth, H = innerHeight, doigt = matchMedia('(pointer: coarse)').matches, mini = W >= 1000 && !doigt ? 16 : 14;
  const vis = (e) => { if (!e.checkVisibility()) return false; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.05 || s.clipPath === 'inset(50%)') return false; } return true; };
  const nom = (e) => (e.getAttribute('aria-label') || e.innerText || e.getAttribute('class') || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 34);
  const modale = [...document.querySelectorAll('[role=dialog]')].filter(vis).pop();
  const r = { debord: [], petit: [], cible: [], dehors: [], couvert: [], coupe: [] };
  if (document.documentElement.scrollWidth > W) r.debord.push(`largeur +${document.documentElement.scrollWidth - W}`);
  const fixe = document.querySelector(`.table${matchMedia('(min-width: 1000px)').matches ? ',.accueil' : ''}`);
  if (fixe && document.documentElement.scrollHeight > H + 1) r.debord.push(`hauteur +${document.documentElement.scrollHeight - H}`);
  if (modale) { const b = modale.getBoundingClientRect(); if (b.top < 0 || b.bottom > H + 1) r.dehors.push(`la feuille ouverte (${Math.round(b.top)} à ${Math.round(b.bottom)} sur ${H})`); }
  const w = document.createTreeWalker(document.body, 4);
  while (w.nextNode()) { const e = w.currentNode.parentElement; if (!w.currentNode.data.trim() || e.closest('script,style') || !vis(e)) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < mini - 0.05) r.petit.push(`${w.currentNode.data.trim().slice(0, 24)} ${f.toFixed(1)}`); }
  // Les consignes se lisent à bout de bras.
  for (const e of document.querySelectorAll('.consigne h1,.question,.bouton.ticket')) if (vis(e) && parseFloat(getComputedStyle(e).fontSize) < 16.5) r.petit.push(`consigne ${nom(e)} ${getComputedStyle(e).fontSize}`);
  for (const e of document.querySelectorAll('button,a,input,summary')) {
    if (/radio|checkbox/.test(e.type) ? !vis(e.closest('label')) : !vis(e)) continue;
    if (modale && !modale.contains(e)) continue;
    const z = /radio|checkbox/.test(e.type) ? e.closest('label') : e, b = z.getBoundingClientRect();
    if (b.width < 2) continue;
    if (doigt && (b.width < 43.5 || b.height < 43.5)) r.cible.push(`${nom(e)} ${Math.round(b.width)}x${Math.round(b.height)}`);
    if (b.left < -1 || b.right > W + 1) r.dehors.push(nom(e));
    if (fixe?.contains(e) && (b.top < -1 || b.bottom > H + 1)) r.dehors.push(`${nom(e)} (${Math.round(b.bottom)} sur ${H})`);
    // Sorti de la zone qui défile : on ne le voit pas, on ne le juge pas.
    const z0 = e.closest('.reglages')?.getBoundingClientRect();
    if (z0 && matchMedia('(min-width: 1000px)').matches && (b.top < z0.top || b.bottom > z0.bottom)) continue;
    const x = b.left + b.width / 2, y = b.top + b.height / 2;
    if (x > 0 && x < W && y > 0 && y < H) { const q = document.elementFromPoint(x, y); if (q && !z.contains(q) && !q.contains(z) && !q.closest('.depart') && !e.closest('.feuillet-corps')) r.couvert.push(`${nom(e)} < ${nom(q)}`); }
  }
  for (const e of document.querySelectorAll('.consigne h1,.consigne p,.bouton,.nom,.question,.question > *,.code,.verdict,.chemise p,.fiche .ecrit,.jeton,.titre p')) {
    if (!vis(e) || (modale && !modale.contains(e))) continue; const b = e.getBoundingClientRect();
    const temps = e.closest('.comparaison')?.dataset.temps;
    if (temps && temps !== '3') continue;
    if (e.clientWidth && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') r.coupe.push(`${nom(e)} +${e.scrollWidth - e.clientWidth} en largeur`);
    if (e.matches('.fiche .ecrit') && e.scrollHeight > e.clientHeight + 4 + parseFloat(getComputedStyle(e).fontSize) * 0.12) r.coupe.push(`${nom(e)} +${e.scrollHeight - e.clientHeight} en hauteur`);
    if (b.left < -1 || b.right > W + 1) r.coupe.push(`${nom(e)} sort de l’écran`);
  }
  const affiche = document.querySelector('.titre'), h1 = affiche?.querySelector('h1');
  if (h1 && vis(h1) && h1.getBoundingClientRect().right > affiche.getBoundingClientRect().right - 4) r.coupe.push('le titre sort de son papier');
  // Rien ne se pose sur autre chose.
  const table = document.querySelector('.table');
  if (table && !modale && !['0', '1', '2'].includes(document.querySelector('.comparaison')?.dataset.temps)) {
    const pieces = [...table.querySelectorAll('.barre .rond,.barre-fin > *,.consigne h1,.consigne p,.centre .formulaire,.centre .chemise,.dossier .onglet,.dossier .fiche,.mains > *')].filter((e) => vis(e) && e.getBoundingClientRect().width > 1);
    const boite = (e) => e.getBoundingClientRect();
    const croise = (a, b, m = 5) => a.left < b.right - m && b.left < a.right - m && a.top < b.bottom - m && b.top < a.bottom - m;
    for (const e of pieces) { const b = boite(e); if (b.top < -1 || b.bottom > H + 1 || b.left < -2 || b.right > W + 2) r.dehors.push(`${nom(e)} (${Math.round(b.top)} à ${Math.round(b.bottom)} sur ${H})`); }
    for (let i = 0; i < pieces.length; i++) for (let k = i + 1; k < pieces.length; k++) {
      const [a, b] = [pieces[i], pieces[k]];
      if (a.contains(b) || b.contains(a) || (a.closest('.dossier') && a.closest('.dossier') === b.closest('.dossier'))) continue;
      if (croise(boite(a), boite(b))) r.couvert.push(`${nom(a)} et ${nom(b)}`);
    }
    // Une feuille trop petite pour ce qu'elle porte : rien ne dépasse en bas, ni sous la plaque.
    const f = table.querySelector('.centre > .formulaire'), c = f?.getBoundingClientRect();
    if (f) for (const e of f.querySelectorAll('.question,.ligne-reponse,.notes button,.gens button,.pied,.service,.ecrit,.verso-tampon')) { if (!vis(e)) continue; const b = e.getBoundingClientRect(); if (b.bottom > c.bottom - 2 || b.top < c.top || b.right > c.right || b.left < c.left) r.dehors.push(`${nom(e)} sort de la feuille (${Math.round(b.bottom - c.bottom)} px)`); }
    const suite = [...(f?.querySelectorAll('header,.identite,.question,.ligne-reponse,.notes,.gens,.pied') ?? [])].filter(vis).map((e) => [nom(e), e.getBoundingClientRect()]);
    for (let i = 1; i < suite.length; i++) if (suite[i][1].top < suite[i - 1][1].bottom - 6) r.couvert.push(`${suite[i - 1][0]} et ${suite[i][0]}`);
  }
  return r;
});

export function album(p, prefixe) {
  const f = [];
  const vues = new Map();
  const vue = async (n, { attente = 350, contraste = false } = {}) => {
    if (vues.has(n)) return;
    vues.set(n, 1);
    await p.waitForTimeout(attente);
    const x = `${VUES}${prefixe}-${String(f.length + 1).padStart(2, '0')}-${n}.png`;
    await p.screenshot({ path: x });
    f.push(x);
    const l = Object.entries(await mesure(p)).filter(([, v]) => v.length).map(([k, v]) => `${k} : ${[...new Set(v)].join(' | ')}`);
    // Ce qu'un tampon recouvre exprès ne se juge pas.
    const dessus = await p.evaluate(() => [...document.querySelectorAll('.tampons .rond,.suspect,.gain,.verdict')].map((e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }));
    const couvert = ([x, y, w, h]) => dessus.some(([a, b, c, d]) => x < c && a < x + w && y < d && b < y + h);
    if (contraste) for (const o of await lisible(p)) if (o.k < 4.45 && !o.inactif && o.t !== 'Questom' && !couvert(o.b)) l.push(`pâle : ${o.t} ${o.k}`);
    ko(l.length === 0, `${prefixe} ${n}${l.map((y) => '\n    ' + y).join('')}`);
  };
  vue.fichiers = f;
  vue.erreurs = () => { for (const e of p.err.splice(0)) ko(false, e.startsWith('EXC') ? e : `EXC ${e}`); };
  return vue;
}
export async function planche(fichiers, sortie, h = 844, parLigne = 6) {
  const comp = [];
  let y = 0, W = 0;
  for (let i = 0; i < fichiers.length; i += parLigne) {
    let x = 0;
    for (const f of fichiers.slice(i, i + parLigne)) {
      const im = await sharp(f).resize({ height: h }).toBuffer({ resolveWithObject: true });
      comp.push({ input: im.data, left: x, top: y });
      x += im.info.width + 12;
    }
    W = Math.max(W, x);
    y += h + 12;
  }
  if (comp.length) await sharp({ create: { width: W, height: y, channels: 3, background: '#444' } }).composite(comp).jpeg({ quality: 84 }).toFile(`${VUES}${sortie}.jpg`);
}
/** Debout : grandes vignettes, neuf par ligne. Couché ou à l'ordinateur : quatre. */
export const planchePour = (t, fichiers, sortie) => (auDoigt(t) && taille(t)[1] > taille(t)[0] ? planche(fichiers, sortie, 844, 8) : planche(fichiers, sortie, 560, 4));
