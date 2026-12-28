/**
 * Ce qui passe sur le fil entre un appareil et le salon. L'appareil envoie des intentions,
 * le salon répond par une vue déjà filtrée, jamais par le secret d'un autre.
 */
import type { Action, Options, VuePartie } from '@questom/engine';

export const VERSION_PROTOCOLE = 1;
export const CHEMIN_CANAL = '/ws';
/** La liste complète des thèmes cochés est le plus gros message honnête. */
export const TAILLE_MESSAGE_MAX = 14_000;

/** 24 lettres : ni I ni O, qu'on confond avec 1 et 0 à voix haute. */
const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const LONGUEUR_CODE = 4;

export function genererCode(aleatoire: () => number = Math.random): string {
  let c = '';
  for (let i = 0; i < LONGUEUR_CODE; i++) c += LETTRES[Math.floor(aleatoire() * LETTRES.length)];
  return c;
}

/** Tolère les minuscules, espaces et tirets ; `null` si ce n'est pas un code. */
export function normaliserCode(brut: string): string | null {
  const c = brut.toUpperCase().replace(/[\s-]+/g, '');
  return c.length === LONGUEUR_CODE && [...c].every((l) => LETTRES.includes(l)) ? c : null;
}

export type MessageClient =
  | { t: 'entrer'; nom?: string; jeton?: string; v?: number }
  /** Celui qui tient la table : réglages, départ de la manche, fin de partie. */
  | { t: 'options'; options: Options }
  | { t: 'commencer' }
  | { t: 'terminer' }
  /** Ne plus attendre ceux qu'on attend. */
  | { t: 'passer' }
  /** Une autre question pour la même manche. */
  | { t: 'changer' }
  | { t: 'expulser'; id: number }
  | { t: 'signe'; signe: number }
  | { t: 'jouer'; action: Action }
  | { t: 'partir' }
  | { t: 'ping' };

export interface MembreVue {
  id: number;
  nom: string;
  signe: number;
  connecte: boolean;
}

export interface VueSalon {
  code: string;
  moi: number;
  hote: number;
  membres: MembreVue[];
  options: Options;
  partie: VuePartie | null;
  /** Millisecondes qui restent pour répondre ou pour discuter. */
  reste: number | null;
  /** Ça fait longtemps qu'on attend quelqu'un : on peut passer. */
  peutPasser: boolean;
}

export type CodeErreurSalon = 'salon-inconnu' | 'salon-plein' | 'jeton-inconnu' | 'nom' | 'pas-assis' | 'message' | 'debit' | 'version' | 'moteur';

export type MessageServeur =
  | { t: 'bienvenue'; code: string; jeton: string }
  | { t: 'etat'; vue: VueSalon }
  | { t: 'erreur'; message: string; code?: CodeErreurSalon }
  | { t: 'adieu'; raison: 'expulse' | 'parti' | 'remplace' | 'ferme' }
  | { t: 'pong' };
