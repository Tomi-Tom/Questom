/**
 * D'où viennent les questions : les paires écrites à la main (`ecrites.ts`), et les phrases à
 * trou (`gabarits.ts`) où l'on glisse une paire de la grande réserve d'Undertom.
 *
 * La bibliothèque (les thèmes précis) pèse lourd : le site ne la charge que si on la coche.
 */
import { FAMILLES_BRUTES } from './ecrites.js';
import { FORMES, convient, gabaritsCommuns, gabaritsPropres, lireMot, remplir, type Gabarit, type Nature } from './gabarits.js';
import type { Forme, Options, Question } from './partie.js';
import { RAYONS_BRUTS, RESERVE } from './reserve-donnees.js';
import { Hasard } from './rng.js';

export interface Ecrite {
  cle: string;
  famille: string;
  /** « Que fais-tu en premier [en rentrant chez toi|en te levant] ? » */
  modele: string;
  forme: Forme;
  unite: string;
}
export interface Famille {
  id: string;
  nom: string;
  aide: string;
  nombre: number;
}
export interface Theme {
  id: string;
  nom: string;
  nombre: number;
}
export interface Rayon {
  id: string;
  nom: string;
  general: boolean;
  themes: Theme[];
}
/** Les paires des thèmes précis, chargées à part. */
export type Bibliotheque = Readonly<Record<string, string>>;

export const PIQUANT = 'piquant';

/** Une empreinte courte, pour se souvenir de ce qui est sorti sans garder les phrases. */
function empreinte(texte: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) h = Math.imul(h ^ texte.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

export const ECRITES: readonly Ecrite[] = FAMILLES_BRUTES.flatMap((f) =>
  f.lignes
    .trim()
    .split('\n')
    .map((l) => {
      const m = /^([tnpo])(?::(\S+))? (.+)$/.exec(l.trim());
      if (!m) throw new Error(`Question illisible : ${l}`);
      const modele = m[3]!.replace(/'/g, '’');
      return { cle: `e:${empreinte(modele)}`, famille: f.id, modele, forme: FORMES[m[1]!]!, unite: m[2] ?? '' };
    }),
);

export const FAMILLES: readonly Famille[] = FAMILLES_BRUTES.map(({ id, nom, aide }) => ({
  id,
  nom,
  aide,
  nombre: ECRITES.filter((e) => e.famille === id).length,
}));

export const RAYONS: readonly Rayon[] = RAYONS_BRUTS.map((r) => ({ ...r, themes: r.themes.map(([id, nom, nombre]) => ({ id, nom, nombre })) }));
/** Les thèmes cochés d'office : ceux du quotidien. */
export const THEMES_DEPART: readonly string[] = RAYONS.filter((r) => r.general).flatMap((r) => r.themes.map((t) => t.id));
const THEMES = new Map(RAYONS.flatMap((r) => r.themes.map((t) => [t.id, t] as const)));
export const nomTheme = (id: string): string => THEMES.get(id)?.nom ?? '';
export const estTheme = (id: string): boolean => THEMES.has(id);
export const estFamille = (id: string): boolean => FAMILLES.some((f) => f.id === id);
/** Ces réglages demandent-ils la bibliothèque ? */
export const veutBibliotheque = (o: Options): boolean => o.source !== 'ecrites' && o.themes.some((t) => !(t in RESERVE));

export const famillesDe = (o: Options): string[] => (o.familles.length ? o.familles : FAMILLES.filter((f) => f.id !== PIQUANT).map((f) => f.id));
export const themesDe = (o: Options): readonly string[] => (o.themes.length ? o.themes : THEMES_DEPART);

const decouper = new Map<string, [string, string][]>();
/** Les paires d'un thème, pour une nature. */
export function pairesDe(theme: string, nature: Nature, biblio?: Bibliotheque): [string, string][] {
  const texte = nature === '*' ? biblio?.[theme] : RESERVE[theme]?.[nature];
  if (!texte) return [];
  const cle = `${theme} ${nature}`;
  let liste = decouper.get(cle);
  if (!liste) {
    liste = texte.split('|').map((x) => x.split('/') as [string, string]);
    decouper.set(cle, liste);
  }
  return liste;
}
const naturesDe = (theme: string): Nature[] => (theme in RESERVE ? (Object.keys(RESERVE[theme]!) as Nature[]) : ['*']);

/** Une seule phrase à trou, remplie. */
export function composer(g: Gabarit, a: string, b: string, nature: Nature): string {
  return nature === '*' ? g.texte.replace('{nu}', `[${a}|${b}]`) : remplir(g, a, b);
}

/** Deux mots sans leur code, pour les listes à parcourir. */
export const motNu = (brut: string, nature: Nature): string => (nature === '*' ? brut : lireMot(brut).nu);

/** Les réponses écrites restent le plaisir du jeu ; les autres formes viennent l'aérer. */
const POIDS: Record<Forme, number> = { texte: 45, nombre: 20, personne: 20, note: 15 };
function parForme<T extends { forme: Forme }>(h: Hasard, liste: readonly T[]): T {
  const formes = (Object.keys(POIDS) as Forme[]).filter((f) => liste.some((x) => x.forme === f));
  let n = h.entier(formes.reduce((s, f) => s + POIDS[f], 0));
  const forme = formes.find((f) => (n -= POIDS[f]) < 0)!;
  return h.choisir(liste.filter((x) => x.forme === forme));
}

function tirerEcrite(o: Options, sortis: ReadonlySet<string>, h: Hasard): Question {
  const permises = ECRITES.filter((e) => famillesDe(o).includes(e.famille));
  const neuves = permises.filter((e) => !sortis.has(e.cle));
  const e = parForme(h, neuves.length ? neuves : permises);
  return { cle: e.cle, modele: e.modele, forme: e.forme, unite: e.unite, cote: h.entier(2) as 0 | 1 };
}

function tirerReserve(o: Options, sortis: ReadonlySet<string>, h: Hasard, biblio?: Bibliotheque): Question {
  const themes = themesDe(o).filter((t) => t in RESERVE || biblio?.[t]);
  const possibles = themes.length ? themes : THEMES_DEPART;
  for (let essai = 0; ; essai++) {
    const theme = h.choisir(possibles);
    // Un tirage uniforme parmi les paires du thème, quelle que soit leur nature.
    const natures = naturesDe(theme);
    let n = h.entier(natures.reduce((s, x) => s + pairesDe(theme, x, biblio).length, 0));
    const nature = natures.find((x) => (n -= pairesDe(theme, x, biblio).length) < 0)!;
    const [a, b] = h.choisir(pairesDe(theme, nature, biblio));
    const propres = gabaritsPropres(nature);
    const communs = gabaritsCommuns(nature);
    const phrases = (propres.length && (!communs.length || h.entier(3) > 0) ? propres : communs).filter((g) => convient(g, a, b));
    if (!phrases.length) continue;
    const g = parForme(h, phrases);
    const paire = `r:${empreinte(`${a}/${b}`)}`;
    // Ni la même paire de la soirée, ni la même phrase deux fois de suite ou presque.
    if (essai < 60 && (sortis.has(paire) || sortis.has(`g:${g.id}`))) continue;
    return { cle: `${paire} g:${g.id}`, modele: composer(g, a, b, nature), forme: g.forme, unite: g.unite, cote: h.entier(2) as 0 | 1 };
  }
}

/** Tire une question jamais sortie ce soir (tant qu'il en reste). */
export function tirerQuestion(o: Options, sortis: readonly string[], graine: number, biblio?: Bibliotheque): Question {
  const h = new Hasard(graine);
  // Une phrase à trou peut revenir après une douzaine de questions, jamais une paire.
  const vus = new Set(sortis.flatMap((s, i) => (i >= sortis.length - 12 ? s.split(' ') : [s.split(' ')[0]!])));
  const reserve = o.source === 'reserve' || (o.source === 'melange' && h.pile());
  return reserve ? tirerReserve(o, vus, h, biblio) : tirerEcrite(o, vus, h);
}
