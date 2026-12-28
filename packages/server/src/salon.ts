/**
 * Un salon : une table, une partie, et l'autorité. Il fait tourner le moteur, n'envoie à
 * chacun que sa vue, et garde la place de qui perd le réseau.
 */
import {
  ErreurQuestom,
  JOUEURS_MAX,
  JOUEURS_MIN,
  NOM_MAX,
  OPTIONS_DEPART,
  REPONSE_MAX,
  TENTATIVE_MAX,
  attendus,
  changerQuestion,
  cleNom,
  forcer,
  jouer,
  mancheSuivante,
  nettoyer,
  nouvellePartie,
  quitter,
  relireOptions,
  terminer,
  vuePour,
  type Action,
  type Options,
  type Partie,
  type Question,
} from '@questom/engine';
import { BIBLIOTHEQUE } from '@questom/engine/bibliotheque';
import { estFamille, estTheme, tirerQuestion } from '@questom/engine/questions';

import { VERSION_PROTOCOLE, type CodeErreurSalon, type MessageServeur, type VueSalon } from './protocole.js';

/** Absent depuis si longtemps, on joue sans lui. */
export const ABSENCE_MS = 20_000;
/** Un geste attendu depuis si longtemps : l'hôte peut passer. */
export const PATIENCE_MS = 40_000;
export const CONNEXIONS_MAX = 40;
/** Le temps du voyage : l'appareil envoie de lui-même ce qui est commencé, juste avant la fin. */
export const MARGE_MS = 1500;

export interface Siege {
  id: number;
  nom: string;
  signe: number;
  jeton: string;
  cx: string | null;
  /** Depuis quand il est déconnecté. */
  depuis: number | null;
}

export interface EtatSalon {
  version: 1;
  code: string;
  sieges: Siege[];
  hote: number;
  suivant: number;
  options: Options;
  partie: Partie | null;
  /** Les questions de la soirée, d'une partie à l'autre. */
  sortis: string[];
  /** Depuis quand on attend le geste en cours. */
  attente: number;
  echeance: number | null;
  vuVivant: number;
}

export interface OptionsSalon {
  maintenant?: () => number;
  graine?: () => number;
  jeton?: () => string;
}

type Envoi = (m: MessageServeur) => void;

class Refus extends Error {
  constructor(
    readonly code: CodeErreurSalon,
    message: string,
  ) {
    super(message);
  }
}

const jetonAleatoire = (): string =>
  [...crypto.getRandomValues(new Uint8Array(18))].map((o) => o.toString(16).padStart(2, '0')).join('');
const graineAleatoire = (): number => crypto.getRandomValues(new Uint32Array(1))[0]!;

const estObjet = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const illisible = (): never => {
  throw new Refus('message', 'Message illisible.');
};

/** Relit une action venue du réseau champ par champ : rien d'autre ne passe. */
function lireAction(x: unknown): Action {
  if (!estObjet(x)) return illisible();
  switch (x.t) {
    case 'repondre': {
      const v = x.valeur;
      const bon = typeof v === 'string' ? v.length <= REPONSE_MAX * 4 : typeof v === 'number' && Number.isInteger(v);
      return bon ? { t: 'repondre', valeur: v as string | number } : illisible();
    }
    case 'montrer':
    case 'scruter':
    case 'renoncer':
      return { t: x.t };
    case 'voter':
      return Array.isArray(x.pour) && x.pour.length <= JOUEURS_MAX && x.pour.every((n) => Number.isInteger(n)) ? { t: 'voter', pour: x.pour as number[] } : illisible();
    case 'deviner':
      return typeof x.texte === 'string' && x.texte.length <= TENTATIVE_MAX * 4 ? { t: 'deviner', texte: x.texte } : illisible();
    case 'accorder':
      return Number.isInteger(x.joueur) ? { t: 'accorder', joueur: x.joueur as number } : illisible();
    default:
      return illisible();
  }
}

export class Salon {
  private etat: EtatSalon;
  private readonly maintenant: () => number;
  private readonly connexions = new Map<string, Envoi>();
  /** Appelé après chaque changement (le Worker y écrit son stockage). */
  surChangement: (() => void) | null = null;

  constructor(
    code: string,
    private readonly options: OptionsSalon = {},
    reprise?: EtatSalon,
  ) {
    this.maintenant = options.maintenant ?? Date.now;
    const t = this.maintenant();
    if (reprise) {
      this.etat = structuredClone(reprise);
      // Au réveil, plus aucune connexion ne tient.
      for (const s of this.etat.sieges) Object.assign(s, { cx: null, depuis: t });
    } else {
      this.etat = {
        version: 1,
        code,
        sieges: [],
        hote: 0,
        suivant: 1,
        options: relireOptions(OPTIONS_DEPART),
        partie: null,
        sortis: [],
        attente: t,
        echeance: null,
        vuVivant: t,
      };
    }
  }

  get code(): string {
    return this.etat.code;
  }
  get sieges(): readonly Siege[] {
    return this.etat.sieges;
  }
  get partie(): Partie | null {
    return this.etat.partie;
  }
  get nombreConnexions(): number {
    return this.connexions.size;
  }
  serialiser(): EtatSalon {
    return structuredClone(this.etat);
  }
  inactifDepuis(): number {
    return this.sieges.some((s) => s.cx !== null) ? 0 : this.maintenant() - this.etat.vuVivant;
  }

  connecter(cx: string, envoyer: Envoi): boolean {
    if (this.connexions.size >= CONNEXIONS_MAX) {
      envoyer({ t: 'erreur', code: 'salon-plein', message: 'Trop de monde à cette porte. Réessaie dans un moment.' });
      return false;
    }
    this.connexions.set(cx, envoyer);
    return true;
  }

  deconnecter(cx: string): void {
    this.connexions.delete(cx);
    const s = this.siegeDe(cx);
    if (!s) return;
    s.cx = null;
    s.depuis = this.maintenant();
    this.etat.vuVivant = this.maintenant();
    this.diffuser();
  }

  private siegeDe(cx: string): Siege | undefined {
    return this.etat.sieges.find((s) => s.cx === cx);
  }

  recevoir(cx: string, m: unknown): void {
    const envoyer = this.connexions.get(cx);
    if (!envoyer) return;
    try {
      if (!estObjet(m)) return illisible();
      if (m.t === 'ping') {
        envoyer({ t: 'pong' });
        return;
      }
      if (m.t === 'entrer') {
        this.entrer(cx, envoyer, m);
        this.diffuser();
        return;
      }
      const s = this.siegeDe(cx);
      if (!s) throw new Refus('pas-assis', 'Entre d’abord dans la partie.');
      this.agir(s, m);
      this.diffuser();
    } catch (e) {
      if (e instanceof Refus) envoyer({ t: 'erreur', code: e.code, message: e.message });
      else if (e instanceof ErreurQuestom) envoyer({ t: 'erreur', code: 'moteur', message: e.message });
      else {
        console.error('Salon', this.etat.code, e);
        envoyer({ t: 'erreur', code: 'message', message: 'Quelque chose a coincé. Réessaie.' });
      }
    }
  }

  private entrer(cx: string, envoyer: Envoi, m: Record<string, unknown>): void {
    if (typeof m.v === 'number' && m.v !== VERSION_PROTOCOLE) throw new Refus('version', 'Le jeu a été mis à jour : recharge la page.');
    if (this.siegeDe(cx)) return;
    if (typeof m.jeton === 'string' && m.jeton !== '') {
      const s = this.etat.sieges.find((x) => x.jeton === m.jeton);
      if (s) {
        if (s.cx) this.connexions.get(s.cx)?.({ t: 'adieu', raison: 'remplace' });
        s.cx = cx;
        s.depuis = null;
        this.accueillir(envoyer, s);
        return;
      }
      if (typeof m.nom !== 'string') throw new Refus('jeton-inconnu', 'Ta place n’est plus gardée. Entre à nouveau.');
    }
    const nom = typeof m.nom === 'string' ? nettoyer(m.nom.slice(0, 200), NOM_MAX) : '';
    if (nom === '') throw new Refus('nom', 'Il faut un prénom.');
    if (this.etat.sieges.length >= JOUEURS_MAX) throw new Refus('salon-plein', `La table est pleine : ${JOUEURS_MAX} personnes.`);
    if (this.etat.sieges.some((s) => cleNom(s.nom) === cleNom(nom))) throw new Refus('nom', `Il y a déjà « ${nom} » à cette table. Un autre prénom ?`);
    const id = this.etat.suivant++;
    const pris = new Set([...this.etat.sieges.map((s) => s.signe), ...(this.etat.partie?.joueurs ?? []).filter((j) => !j.parti).map((j) => j.signe)]);
    let signe = 0;
    while (pris.has(signe)) signe += 1;
    const siege: Siege = { id, nom, signe: signe % JOUEURS_MAX, jeton: (this.options.jeton ?? jetonAleatoire)(), cx, depuis: null };
    this.etat.sieges.push(siege);
    if (this.etat.sieges.length === 1) this.etat.hote = id;
    this.accueillir(envoyer, siege);
  }

  private accueillir(envoyer: Envoi, s: Siege): void {
    envoyer({ t: 'bienvenue', code: this.etat.code, jeton: s.jeton });
  }

  // ─── La partie ────────────────────────────────────────────────────────────

  private agir(s: Siege, m: Record<string, unknown>): void {
    const partie = this.etat.partie;
    const enCours = partie !== null && partie.phase !== 'fin';
    const hote = (): void => {
      if (s.id !== this.etat.hote) throw new Refus('message', 'C’est à la personne qui a ouvert la table de le faire.');
    };
    switch (m.t) {
      case 'options':
        hote();
        if (enCours && partie.phase !== 'bilan') throw new Refus('message', 'On règle la partie entre deux manches.');
        this.etat.options = relireOptions(m.options, estTheme, estFamille);
        return;
      case 'signe': {
        if (enCours) throw new Refus('message', 'On change de signe avant la partie.');
        const signe = m.signe;
        if (!Number.isInteger(signe) || (signe as number) < 0 || (signe as number) >= JOUEURS_MAX) return illisible();
        if (this.etat.sieges.some((x) => x.signe === signe && x !== s)) throw new Refus('message', 'Ce signe est déjà pris.');
        s.signe = signe as number;
        return;
      }
      case 'commencer':
        hote();
        this.commencer();
        return;
      case 'terminer':
        hote();
        if (partie) this.poserPartie(terminer(partie));
        return;
      case 'passer':
        hote();
        if (!enCours || !this.peutPasser()) throw new Refus('message', 'Laisse encore un instant.');
        for (const id of attendus(partie)) this.sansLui(id);
        return;
      case 'changer':
        hote();
        if (!enCours) throw new Refus('message', 'La partie n’a pas commencé.');
        this.poserPartie(changerQuestion(partie, this.tirer()));
        this.etat.sortis = this.etat.partie!.sortis;
        return;
      case 'jouer': {
        const action = lireAction(m.action);
        if (!partie) throw new Refus('message', 'La partie n’a pas commencé.');
        if (action.t === 'accorder' || action.t === 'montrer' || action.t === 'scruter') hote();
        this.poserPartie(jouer(partie, s.id, action));
        return;
      }
      case 'expulser': {
        hote();
        const cible = this.etat.sieges.find((x) => x.id === m.id && x.id !== s.id);
        if (cible) this.retirer(cible, 'expulse');
        return;
      }
      case 'partir':
        this.retirer(s, 'parti');
        return;
      default:
        return illisible();
    }
  }

  private graine(): number {
    return (this.options.graine ?? graineAleatoire)();
  }
  private tirer(): Question {
    return tirerQuestion(this.etat.options, this.etat.sortis, this.graine(), BIBLIOTHEQUE);
  }

  private commencer(): void {
    const { partie, options } = this.etat;
    const joueur = ({ id, nom, signe }: Siege) => ({ id, nom, signe });
    if (partie && partie.phase !== 'fin' && partie.phase !== 'bilan') throw new Refus('message', 'La manche est en cours.');
    if (partie?.phase === 'bilan') {
      const assis = new Set(partie.joueurs.filter((j) => !j.parti).map((j) => j.id));
      this.poserPartie(mancheSuivante(partie, this.tirer(), options, this.etat.sieges.filter((x) => !assis.has(x.id) && x.cx).map(joueur)));
    } else {
      const presents = this.etat.sieges.filter((x) => x.cx);
      if (presents.length < JOUEURS_MIN) throw new Refus('message', `Il faut être au moins ${JOUEURS_MIN} pour commencer.`);
      this.poserPartie(nouvellePartie(presents.map(joueur), options, this.tirer(), this.graine(), this.etat.sortis));
    }
    this.etat.sortis = this.etat.partie!.sortis;
  }

  /** Range la nouvelle partie, et relance l'horloge si on a changé d'étape. */
  private poserPartie(p: Partie): void {
    const etape = (x: Partie | null) =>
      x ? `${x.manche.numero} ${x.sortis.length} ${x.phase} ${x.manche.montree} ${x.manche.scrutins.length} ${x.manche.chances.filter((c) => c.texte !== null).length}` : '';
    const avant = etape(this.etat.partie);
    this.etat.partie = p;
    if (avant === etape(p)) return;
    this.etat.attente = this.maintenant();
    this.passable = false;
    const { tempsReponse, tempsDebat, commune } = p.options;
    // La discussion ne commence qu'une fois la question sur la table (ou tout de suite, en aveugle).
    const secondes = p.phase === 'reponse' ? tempsReponse : p.phase === 'lecture' && (p.manche.montree || commune === 'apres') ? tempsDebat : 0;
    this.etat.echeance = secondes > 0 ? this.maintenant() + secondes * 1000 + MARGE_MS : null;
  }

  private sansLui(id: number): void {
    const p = this.etat.partie;
    if (p) this.poserPartie(forcer(p, id));
  }

  private retirer(s: Siege, raison: 'expulse' | 'parti'): void {
    if (s.cx) this.connexions.get(s.cx)?.({ t: 'adieu', raison });
    this.etat.sieges = this.etat.sieges.filter((x) => x !== s);
    if (this.etat.partie) this.poserPartie(quitter(this.etat.partie, s.id));
    if (this.etat.hote === s.id) this.passerLaTable();
    this.etat.vuVivant = this.maintenant();
  }

  private passerLaTable(): boolean {
    const suivant = this.etat.sieges.find((s) => s.cx && s.id !== this.etat.hote) ?? (this.etat.sieges.some((s) => s.id === this.etat.hote) ? undefined : this.etat.sieges[0]);
    if (!suivant) return false;
    this.etat.hote = suivant.id;
    return true;
  }

  private peutPasser(): boolean {
    const p = this.etat.partie;
    return p !== null && attendus(p).length > 0 && this.maintenant() - this.etat.attente >= PATIENCE_MS;
  }

  // ─── Les vues ─────────────────────────────────────────────────────────────

  private vue(s: Siege): VueSalon {
    const { partie, echeance } = this.etat;
    return {
      code: this.etat.code,
      moi: s.id,
      hote: this.etat.hote,
      membres: this.etat.sieges.map(({ id, nom, signe, cx }) => ({ id, nom, signe, connecte: cx !== null })),
      options: this.etat.options,
      partie: partie && vuePour(partie, s.id),
      reste: echeance === null ? null : Math.max(0, echeance - MARGE_MS - this.maintenant()),
      peutPasser: s.id === this.etat.hote && this.peutPasser(),
    };
  }

  private envoyerVues(): void {
    for (const s of this.etat.sieges) if (s.cx) this.connexions.get(s.cx)?.({ t: 'etat', vue: this.vue(s) });
  }

  private diffuser(): void {
    this.envoyerVues();
    this.surChangement?.();
  }

  private passable = false;
  /** Chaque seconde : le temps qui file, les absents, et la table qui change de main. */
  tic(): void {
    if (!this.etat.sieges.some((s) => s.cx)) return;
    const t = this.maintenant();
    let change = false;
    const absent = (id: number) => {
      const s = this.etat.sieges.find((x) => x.id === id);
      return !s || (s.cx === null && t - (s.depuis ?? t) >= ABSENCE_MS);
    };
    if (absent(this.etat.hote)) change = this.passerLaTable() || change;
    const p = this.etat.partie;
    if (p) {
      const tard = this.etat.echeance !== null && t >= this.etat.echeance;
      for (const id of attendus(p))
        if (tard || absent(id)) {
          this.sansLui(id);
          change = true;
        }
      if (tard && p.phase === 'lecture') {
        this.poserPartie(jouer(p, p.joueurs[0]!.id, { t: 'scruter' }));
        change = true;
      }
    }
    if (change) this.diffuser();
    else if (this.peutPasser() !== this.passable) {
      this.passable = this.peutPasser();
      this.envoyerVues();
    }
  }

  fermer(): void {
    for (const envoyer of this.connexions.values()) envoyer({ t: 'adieu', raison: 'ferme' });
    this.connexions.clear();
  }
}
