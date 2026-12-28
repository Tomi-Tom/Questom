/**
 * Ce que l'appareil garde : l'écran où l'on était, la partie sur un seul appareil, les
 * prénoms, les réglages. La partie contient les deux questions, mais rien ne les affiche au
 * retour : il faut toujours dire que c'est bien soi avant de voir son formulaire.
 */
import { NOM_MAX, nettoyer, relireOptions, type Bilan, type Options, type Partie } from '@questom/engine';

export type Ecran = 'accueil' | 'local' | 'en-ligne';

function lire<T>(cle: string, ou: 'localStorage' | 'sessionStorage' = 'localStorage'): T | null {
  try {
    const b = window[ou].getItem(`questom.${cle}`);
    return b === null ? null : (JSON.parse(b) as T);
  } catch {
    return null;
  }
}
function ecrire(cle: string, v: unknown, ou: 'localStorage' | 'sessionStorage' = 'localStorage'): void {
  try {
    if (v === null) window[ou].removeItem(`questom.${cle}`);
    else window[ou].setItem(`questom.${cle}`, JSON.stringify(v));
  } catch {
    // On joue sans mémoire.
  }
}

export const lireEcran = (): Ecran => {
  const e = lire<Ecran>('ecran', 'sessionStorage');
  return e === 'local' || e === 'en-ligne' ? e : 'accueil';
};
export const ecrireEcran = (e: Ecran): void => ecrire('ecran', e, 'sessionStorage');

export function lirePartie(): Partie | null {
  const p = lire<Partie>('partie');
  const saine = p?.version === 1 && Array.isArray(p.joueurs) && typeof p.manche === 'object' && Array.isArray(p.manche?.reponses);
  return saine && p.phase !== 'fin' ? p : null;
}
export const ecrirePartie = (p: Partie | null): void => ecrire('partie', p);

export interface Convive {
  nom: string;
  signe: number;
}
export function lireConvives(): Convive[] {
  const l = lire<Convive[]>('convives');
  if (!Array.isArray(l)) return [];
  return l
    .filter((c) => typeof c?.nom === 'string' && Number.isInteger(c.signe) && c.signe >= 0 && c.signe < 12)
    .map((c) => ({ nom: nettoyer(c.nom, NOM_MAX), signe: c.signe }))
    .slice(0, 12);
}
export const ecrireConvives = (l: Convive[]): void => ecrire('convives', l);

export const lireOptions = (): Options => relireOptions(lire('options'));
export const ecrireOptions = (o: Options): void => ecrire('options', o);

/** Les questions de la soirée : oubliés le lendemain. */
export function lireSortis(): string[] {
  const s = lire<{ le: number; cles: string[] }>('sortis');
  return s && Array.isArray(s.cles) && Date.now() - s.le < 12 * 3600_000 ? s.cles : [];
}
export const ecrireSortis = (cles: string[]): void => ecrire('sortis', { le: Date.now(), cles: cles.slice(-3000) });


/** Les questions de la partie, à relire à la fin. */
export interface Archive {
  manche: number;
  bilan: Bilan;
  /** Qui avait l'autre, déjà écrit : un parti n'est plus dans la liste des joueurs. */
  noms: string;
}
export const lireArchives = (): Archive[] => {
  const l = lire<Archive[]>('archives', 'sessionStorage');
  return Array.isArray(l) ? l.filter((a) => typeof a?.bilan?.modele === 'string') : [];
};
export function archiver(a: Archive): void {
  const l = a.manche === 1 ? [] : lireArchives().filter((x) => x.manche !== a.manche);
  ecrire('archives', [...l, a].slice(-40), 'sessionStorage');
}
