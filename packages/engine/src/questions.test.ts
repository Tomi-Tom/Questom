import { describe, expect, it } from 'vitest';

import { BIBLIOTHEQUE } from './bibliotheque.js';
import { gabaritsCommuns, gabaritsPropres, remplir, type Nature } from './gabarits.js';
import { OPTIONS_DEPART, lireModele, type Options } from './partie.js';
import { ECRITES, FAMILLES, PIQUANT, RAYONS, THEMES_DEPART, estTheme, pairesDe, tirerQuestion, veutBibliotheque } from './questions.js';
import { RESERVE } from './reserve-donnees.js';

const o = (x: Partial<Options>): Options => ({ ...OPTIONS_DEPART, ...x });

/** Ce qu'un correcteur relèverait : élisions oubliées, « à le », « de les », trous restés vides. */
const FAUTES = /[{}[\]|]|undefined| {2}|(^|[ ’])(le|la|de|que|ne|se|te|je) (?=[aeiouéèêàâôîœ](?!uistiti|kulélé|nze|ui))|\bà les?\b|\bde les?\b/i;

describe('les questions écrites', () => {
  it('sont plus de 300, sans doublon, dans six familles', () => {
    expect(ECRITES.length).toBeGreaterThan(300);
    expect(new Set(ECRITES.map((e) => e.cle)).size).toBe(ECRITES.length);
    expect(new Set(ECRITES.map((e) => lireModele(e.modele, 0))).size).toBe(ECRITES.length);
    expect(FAMILLES.map((f) => f.id)).toEqual(['quotidien', 'table', 'nombres', 'absurde', 'souvenirs', PIQUANT]);
    for (const f of FAMILLES) expect(f.nombre).toBeGreaterThan(25);
  });
  it('changent vraiment d’un côté à l’autre, et tiennent sur un formulaire', () => {
    for (const e of ECRITES) {
      const [a, b] = [lireModele(e.modele, 0), lireModele(e.modele, 1)];
      expect(a).not.toBe(b);
      for (const t of [a, b]) {
        expect(t.length, t).toBeLessThan(110);
        expect(t).not.toMatch(FAUTES);
        // La forme se devine à la phrase : une question porte son point d'interrogation.
        expect(/^(Que|Qui|Quels?|Quelles?|Combien|Où|Quand|Comment|À quel(le)?|À qui|Avec qui) /.test(t) && !/[?.](\s?»)?$/.test(t), t).toBe(false);
      }
    }
  });
});

describe('la réserve d’Undertom', () => {
  it('est lue en entier : le quotidien et la bibliothèque', () => {
    expect(THEMES_DEPART).toHaveLength(45);
    const quotidien = Object.values(RESERVE).flatMap((n) => Object.values(n)).join('|').split('|').length;
    const biblio = Object.values(BIBLIOTHEQUE).join('|').split('|').length;
    expect(quotidien).toBeGreaterThan(1900);
    expect(biblio).toBeGreaterThan(12000);
    for (const r of RAYONS) for (const t of r.themes) expect(t.id in RESERVE || t.id in BIBLIOTHEQUE, t.id).toBe(true);
    expect(RAYONS.flatMap((r) => r.themes).reduce((n, t) => n + t.nombre, 0)).toBe(quotidien + biblio);
  });
  it('donne du français juste dans toutes les phrases, avec tous les mots', () => {
    for (const [theme, natures] of Object.entries(RESERVE)) {
      for (const nature of Object.keys(natures) as Nature[]) {
        const phrases = [...gabaritsPropres(nature), ...gabaritsCommuns(nature)];
        for (const [a, b] of pairesDe(theme, nature)) {
          for (const g of phrases) {
            const m = remplir(g, a, b);
            for (const c of [0, 1] as const) {
              const t = lireModele(m, c);
              if (FAUTES.test(t)) throw new Error(t);
            }
          }
        }
      }
    }
  });
  it('accorde les articles', () => {
    const g = (texte: string) => ({ id: 'x', texte, forme: 'texte' as const, unite: '', singulier: false });
    expect(remplir(g('{à}'), 'mchat', 'fardoise')).toBe('[au chat|à l’ardoise]');
    expect(remplir(g('{de}'), 'Mhérisson', 'mhomme')).toBe('[du hérisson|de l’homme]');
    expect(remplir(g('{dun}'), 'pabricots', 'nAnnecy')).toBe('[d’abricots|d’Annecy]');
    expect(remplir(g('{un} {le}'), '!fSuisse', 'pfrites')).toBe('[la Suisse|des frites] [la Suisse|les frites]');
  });
});

describe('le tirage', () => {
  it('ne répète rien de la soirée', () => {
    for (const source of ['melange', 'ecrites', 'reserve'] as const) {
      const sortis: string[] = [];
      for (let i = 0; i < 150; i++) {
        const q = tirerQuestion(o({ source }), sortis, i * 7919);
        expect(sortis.map((s) => s.split(' ')[0])).not.toContain(q.cle.split(' ')[0]);
        sortis.push(q.cle);
      }
    }
  });
  it('ne sort rien de piquant sans qu’on l’ait coché', () => {
    const piquantes = new Set(ECRITES.filter((e) => e.famille === PIQUANT).map((e) => e.cle));
    const sortis = (familles: string[]) => Array.from({ length: 400 }, (_, i) => tirerQuestion(o({ source: 'ecrites', familles }), [], i * 104729).cle).filter((c) => piquantes.has(c)).length;
    expect(sortis([])).toBe(0);
    expect(sortis(['quotidien', 'table'])).toBe(0);
    expect(sortis([PIQUANT])).toBe(400);
  });
  it('mélange les formes de réponse et les deux sources', () => {
    const q = Array.from({ length: 600 }, (_, i) => tirerQuestion(o({}), [], i * 7919));
    const part = (f: (x: (typeof q)[number]) => boolean) => q.filter(f).length / q.length;
    expect(part((x) => x.cle.startsWith('e:'))).toBeGreaterThan(0.4);
    expect(part((x) => x.cle.startsWith('r:'))).toBeGreaterThan(0.4);
    for (const f of ['texte', 'nombre', 'personne', 'note'] as const) expect(part((x) => x.forme === f), f).toBeGreaterThan(0.08);
    expect(part((x) => x.cote === 0)).toBeGreaterThan(0.4);
  });
  it('un thème précis demande la bibliothèque, et s’en sert', () => {
    const theme = RAYONS.find((r) => !r.general)!.themes[0]!.id;
    expect(estTheme(theme)).toBe(true);
    expect(veutBibliotheque(o({ themes: [theme] }))).toBe(true);
    expect(veutBibliotheque(o({}))).toBe(false);
    const mots = BIBLIOTHEQUE[theme]!;
    const q = tirerQuestion(o({ source: 'reserve', themes: [theme] }), [], 5, BIBLIOTHEQUE);
    const [, a, b] = /\[(.+)\|(.+)\]/.exec(q.modele)!;
    expect(mots).toContain(`${a}/${b}`);
  });
  it('tourne encore quand tout est sorti', () => {
    const tout = ECRITES.map((e) => e.cle);
    expect(tirerQuestion(o({ source: 'ecrites' }), tout, 3).modele).toBeTruthy();
  });
});
