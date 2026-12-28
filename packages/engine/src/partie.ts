/**
 * Les règles de Questom, sans réseau ni horloge : `jouer(partie, joueur, action)` rend une
 * nouvelle partie, ou lève une `ErreurQuestom` avec un message prêt à afficher.
 *
 * Le déroulé : `reponse` (chacun remplit son formulaire), `lecture` (toutes les réponses, puis
 * la question commune), `vote`, parfois `chance` (l'imposteur démasqué retrouve la question de
 * la table), `bilan`, et `fin`.
 *
 * L'imposteur ne sait pas qu'il l'est. Tout ce qui part vers un joueur passe par `vuePour` :
 * c'est le seul filtre des secrets, et il ne dit jamais à personne « c'est toi » avant le bilan.
 */
import { Hasard } from './rng.js';
import { NOM_MAX, REPONSE_MAX, TENTATIVE_MAX, cleNom, memeQuestion, nettoyer } from './texte.js';

// Partout où le moteur tourne (navigateur, Node, Cloudflare), sans demander les types du DOM.
declare function structuredClone<T>(valeur: T): T;

export const JOUEURS_MIN = 3;
export const JOUEURS_MAX = 12;
export const NOMBRE_MAX = 9_999_999;
export const NOTE_MAX = 10;

export type Forme = 'texte' | 'nombre' | 'personne' | 'note';
export type Phase = 'reponse' | 'lecture' | 'vote' | 'chance' | 'bilan' | 'fin';

/** Une paire tirée. `modele` porte les deux versions : « Un bruit qui [t'agace|t'endort] ». */
export interface Question {
  cle: string;
  modele: string;
  forme: Forme;
  unite: string;
  /** La version que reçoit la table ; l'imposteur reçoit l'autre. */
  cote: 0 | 1;
}

export interface Options {
  imposteurs: number | 'surprise';
  /** Avec « surprise » : il peut n'y avoir personne. */
  zero: boolean;
  /** Secondes pour répondre, et pour discuter ; 0 : sans limite. */
  tempsReponse: 0 | 30 | 60 | 90;
  tempsDebat: 0 | 60 | 120 | 180 | 300;
  source: 'melange' | 'ecrites' | 'reserve';
  /** Familles des questions écrites ; vide : toutes sauf les piquantes. */
  familles: string[];
  /** Thèmes de la réserve ; vide : ceux du quotidien. */
  themes: string[];
  /** `avant` : la question commune est montrée avant de discuter. `apres` : seulement après le vote. */
  commune: 'avant' | 'apres';
  /** En aveugle, l'imposteur démasqué tente de retrouver la question de la table. */
  derniereChance: boolean;
  vote: 'secret' | 'ouvert';
  egalite: 'revote' | 'personne';
  /** Nombre de manches ; 0 : tant qu'on veut. */
  manches: number;
}

export const OPTIONS_DEPART: Options = {
  imposteurs: 1,
  zero: false,
  tempsReponse: 0,
  tempsDebat: 0,
  source: 'melange',
  familles: [],
  themes: [],
  commune: 'avant',
  derniereChance: true,
  vote: 'secret',
  egalite: 'revote',
  manches: 3,
};
export const MANCHES_POSSIBLES = [1, 3, 5, 8, 0] as const;

export interface Joueur {
  id: number;
  nom: string;
  /** De 0 à 11 : sa couleur et son signe. */
  signe: number;
  points: number;
  /** A quitté la table. */
  parti: boolean;
}
/** Un texte, un nombre, un numéro de joueur… ou rien, si le temps a manqué. */
export type Valeur = string | number | null;
export interface Reponse {
  joueur: number;
  valeur: Valeur;
}
export interface Scrutin {
  /** Qui a tamponné qui. */
  votes: { de: number; pour: number[] }[];
  /** Les accusés de ce scrutin, dans l'ordre des voix. */
  accuses: number[];
  /** Parmi eux, ceux qui avaient l'autre question. */
  coupables: number[];
  /** Ceux que l'égalité a sauvés, ou renvoyés à un second vote. */
  egalite: number[];
  suite: 'revote' | 'chance' | 'bilan';
}
export interface Chance {
  joueur: number;
  texte: string | null;
  juste: boolean;
}
export interface Bilan {
  modele: string;
  cote: 0 | 1;
  imposteurs: number[];
  /** `table` : tous démasqués (ou personne d'accusé quand il n'y en avait pas). */
  gagnant: 'table' | 'imposteurs' | 'personne';
  points: { joueur: number; gain: number }[];
}
export interface Manche {
  numero: number;
  question: Question;
  imposteurs: number[];
  participants: number[];
  reponses: Reponse[];
  /** La question commune est sur la table. */
  montree: boolean;
  scrutins: Scrutin[];
  bulletins: { de: number; pour: number[] }[];
  candidats: number[];
  /** Combien chacun doit en tamponner ; 0 : autant qu'il veut (nombre surprise). */
  aDesigner: number;
  /** Accusés avant un revote, déjà acquis. */
  acquis: number[];
  revote: boolean;
  demasques: number[];
  chances: Chance[];
  bilan: Bilan | null;
}
export interface Partie {
  version: 1;
  joueurs: Joueur[];
  options: Options;
  phase: Phase;
  manche: Manche;
  /** Les questions déjà sorties ce soir. */
  sortis: string[];
  rng: number;
}

export type Action =
  | { t: 'repondre'; valeur: string | number }
  /** Pose la question commune sur la table. */
  | { t: 'montrer' }
  /** Fin de la discussion : on vote. */
  | { t: 'scruter' }
  | { t: 'voter'; pour: number[] }
  | { t: 'deviner'; texte: string }
  | { t: 'renoncer' }
  /** La table accepte la tentative d'un imposteur que le jeu a refusée. */
  | { t: 'accorder'; joueur: number };

/** Une faute que le joueur peut lire. */
export class ErreurQuestom extends Error {}
const refuser = (message: string): never => {
  throw new ErreurQuestom(message);
};

/** Le plus d'imposteurs qu'une table supporte : toujours strictement moins que les autres. */
export const imposteursMax = (joueurs: number): number => Math.max(1, Math.ceil(joueurs / 2) - 1);

// ─── Le modèle d'une question ───

export interface Morceau {
  texte: string;
  /** L'autre version, quand ce bout de phrase change. */
  autre: string | null;
}
/** Découpe un modèle, lu du côté `cote` : les bouts qui changent portent aussi l'autre version. */
export function morceaux(modele: string, cote: 0 | 1 = 0): Morceau[] {
  return modele
    .split(/(\[[^\]]*\])/)
    .filter(Boolean)
    .map((m) => {
      if (m[0] !== '[') return { texte: m, autre: null };
      const v = m.slice(1, -1).split('|');
      return { texte: v[cote]!, autre: v[1 - cote]! };
    });
}
export const lireModele = (modele: string, cote: 0 | 1): string =>
  morceaux(modele, cote)
    .map((m) => m.texte)
    .join('');

const dans = <T>(liste: readonly T[], v: unknown, defaut: T): T => (liste.includes(v as T) ? (v as T) : defaut);
const oui = (v: unknown, defaut: boolean): boolean => (typeof v === 'boolean' ? v : defaut);
const ids = (v: unknown, permis: (id: string) => boolean, max: number): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((t): t is string => typeof t === 'string' && t.length < 60 && permis(t)))].slice(0, max) : [];

/** Relit des réglages venus du stockage ou du réseau : tout ce qui est étrange reprend sa valeur de départ. */
export function relireOptions(brut: unknown, estTheme: (id: string) => boolean = () => true, estFamille: (id: string) => boolean = () => true): Options {
  const o = (typeof brut === 'object' && brut !== null ? brut : {}) as Record<string, unknown>;
  const d = OPTIONS_DEPART;
  return {
    imposteurs: dans<number | 'surprise'>([1, 2, 3, 4, 5, 'surprise'], o.imposteurs, d.imposteurs),
    zero: oui(o.zero, d.zero),
    tempsReponse: dans([0, 30, 60, 90] as const, o.tempsReponse, d.tempsReponse),
    tempsDebat: dans([0, 60, 120, 180, 300] as const, o.tempsDebat, d.tempsDebat),
    source: dans(['melange', 'ecrites', 'reserve'] as const, o.source, d.source),
    familles: ids(o.familles, estFamille, 20),
    themes: ids(o.themes, estTheme, 700),
    commune: dans(['avant', 'apres'] as const, o.commune, d.commune),
    derniereChance: oui(o.derniereChance, d.derniereChance),
    vote: dans(['secret', 'ouvert'] as const, o.vote, d.vote),
    egalite: dans(['revote', 'personne'] as const, o.egalite, d.egalite),
    manches: dans(MANCHES_POSSIBLES as readonly number[], o.manches, d.manches),
  };
}

type Arrivant = { id: number; nom: string; signe: number };

/** Ouvre une partie et distribue les premiers formulaires. */
export function nouvellePartie(joueurs: readonly Arrivant[], options: Options, question: Question, graine: number, sortis: readonly string[] = []): Partie {
  const noms = joueurs.map((j) => nettoyer(j.nom, NOM_MAX));
  if (joueurs.length < JOUEURS_MIN) refuser(`Il faut être au moins ${JOUEURS_MIN}.`);
  if (joueurs.length > JOUEURS_MAX) refuser(`Pas plus de ${JOUEURS_MAX} joueurs.`);
  if (noms.some((n) => n === '')) refuser('Il manque un prénom.');
  const cles = noms.map(cleNom);
  const double = cles.findIndex((c, i) => cles.indexOf(c) !== i);
  if (double >= 0) refuser(`Deux « ${noms[double]} » à la table : change un des deux prénoms.`);
  const p: Partie = {
    version: 1,
    joueurs: joueurs.map((j, i) => ({ id: j.id, nom: noms[i]!, signe: j.signe, points: 0, parti: false })),
    options,
    phase: 'reponse',
    manche: null as unknown as Manche,
    sortis: [...sortis],
    rng: graine >>> 0,
  };
  return distribuer(p, question, 1);
}

/** La manche suivante, avec une nouvelle question. `arrivants` : ceux qui se sont assis entre-temps. */
export function mancheSuivante(avant: Partie, question: Question, options: Options = avant.options, arrivants: readonly Arrivant[] = []): Partie {
  if (avant.phase !== 'bilan') refuser('La manche n’est pas finie.');
  const p = structuredClone(avant);
  p.joueurs = [...p.joueurs.filter((j) => !j.parti), ...arrivants.map((j) => ({ ...j, points: 0, parti: false }))].slice(0, JOUEURS_MAX);
  p.options = options;
  if (p.joueurs.length < JOUEURS_MIN) refuser(`Il faut être au moins ${JOUEURS_MIN}.`);
  return distribuer(p, question, p.manche.numero + 1);
}

/** Question ratée ou déjà connue : on en donne une autre, sans compter la manche. */
export function changerQuestion(avant: Partie, question: Question): Partie {
  if (avant.phase === 'bilan' || avant.phase === 'fin') refuser('La manche est déjà finie.');
  const p = structuredClone(avant);
  p.joueurs = p.joueurs.filter((j) => !j.parti);
  return distribuer(p, question, p.manche.numero);
}

function distribuer(p: Partie, question: Question, numero: number): Partie {
  const h = new Hasard(p.rng);
  const participants = p.joueurs.map((j) => j.id);
  const max = imposteursMax(participants.length);
  const { imposteurs: voulu, zero } = p.options;
  // « Personne » sort une fois sur cinq : assez pour douter, trop peu pour lasser.
  const n = voulu !== 'surprise' ? Math.min(voulu, max) : zero && h.entier(5) === 0 ? 0 : 1 + h.entier(max);
  p.phase = 'reponse';
  p.sortis.push(question.cle);
  p.manche = {
    numero,
    question,
    imposteurs: h.melanger(participants).slice(0, n),
    participants,
    reponses: [],
    montree: false,
    scrutins: [],
    bulletins: [],
    candidats: [],
    aDesigner: 0,
    acquis: [],
    revote: false,
    demasques: [],
    chances: [],
    bilan: null,
  };
  p.rng = h.etat();
  return p;
}

const joueur = (p: Partie, id: number): Joueur => p.joueurs.find((j) => j.id === id) ?? refuser('Tu n’es pas à cette table.');
const present = (p: Partie, id: number): boolean => p.joueurs.some((j) => j.id === id && !j.parti);

/** Ceux qui jouent cette manche et sont encore là. */
export const enJeu = (p: Partie): number[] => p.manche.participants.filter((id) => present(p, id));

/** Ceux dont on attend un geste. */
export function attendus(p: Partie): number[] {
  const m = p.manche;
  if (p.phase === 'reponse') return enJeu(p).filter((id) => !m.reponses.some((r) => r.joueur === id));
  if (p.phase === 'vote') return enJeu(p).filter((id) => !m.bulletins.some((b) => b.de === id));
  if (p.phase === 'chance') return m.chances.filter((c) => c.texte === null).slice(0, 1).map((c) => c.joueur);
  return [];
}

/** Combien ce joueur doit en tamponner : jamais lui-même, donc parfois un de moins. 0 : autant qu'il veut. */
export const combienDesigner = (aDesigner: number, candidats: readonly number[], de: number): number =>
  Math.min(aDesigner, candidats.filter((c) => c !== de).length);

/** La question posée à ce joueur. */
export const questionDe = (m: Manche, id: number): string => lireModele(m.question.modele, m.imposteurs.includes(id) ? ((1 - m.question.cote) as 0 | 1) : m.question.cote);
export const questionCommune = (m: Manche): string => lireModele(m.question.modele, m.question.cote);

function relireValeur(p: Partie, brut: string | number): string | number {
  switch (p.manche.question.forme) {
    case 'texte': {
      const t = typeof brut === 'string' ? nettoyer(brut, REPONSE_MAX) : '';
      return t || refuser('Écris une réponse.');
    }
    case 'nombre':
      return typeof brut === 'number' && Number.isInteger(brut) && brut >= 0 && brut <= NOMBRE_MAX ? brut : refuser('Écris un nombre.');
    case 'note':
      return typeof brut === 'number' && Number.isInteger(brut) && brut >= 0 && brut <= NOTE_MAX ? brut : refuser(`Une note de 0 à ${NOTE_MAX}.`);
    case 'personne':
      return typeof brut === 'number' && p.manche.participants.includes(brut) ? brut : refuser('Choisis quelqu’un de la table.');
  }
}

export function jouer(avant: Partie, id: number, action: Action): Partie {
  const p = structuredClone(avant);
  const m = p.manche;
  joueur(p, id);
  const joue = enJeu(p).includes(id);
  switch (action.t) {
    case 'repondre': {
      if (p.phase !== 'reponse' || !joue) refuser('Les réponses sont closes.');
      const valeur = relireValeur(p, action.valeur);
      // Tant que tout le monde n'a pas répondu, on peut se corriger.
      m.reponses = [...m.reponses.filter((r) => r.joueur !== id), { joueur: id, valeur }];
      if (attendus(p).length === 0) ouvrirLecture(p);
      return p;
    }
    case 'montrer':
      if (p.phase === 'lecture' && p.options.commune === 'avant') m.montree = true;
      return p;
    case 'scruter':
      if (p.phase !== 'lecture') return p;
      if (p.options.commune === 'avant' && !m.montree) refuser('Montre d’abord la question.');
      ouvrirVote(p);
      return p;
    case 'voter': {
      if (p.phase !== 'vote' || !joue) refuser('Ce n’est pas le moment de voter.');
      if (m.bulletins.some((b) => b.de === id)) refuser('Tu as déjà voté.');
      const pour = [...new Set(action.pour)];
      if (pour.includes(id)) refuser('Pas toi-même !');
      if (pour.some((c) => !m.candidats.includes(c))) refuser('Cette personne n’est pas en cause.');
      if (m.aDesigner === 0) {
        if (pour.length === 0 && !p.options.zero) refuser('Tamponne au moins un dossier.');
      } else {
        const n = combienDesigner(m.aDesigner, m.candidats, id);
        if (pour.length !== n) refuser(n === 1 ? 'Tamponne un dossier.' : `Tamponne ${n} dossiers.`);
      }
      m.bulletins.push({ de: id, pour });
      if (attendus(p).length === 0) depouiller(p);
      return p;
    }
    case 'deviner':
    case 'renoncer': {
      if (p.phase !== 'chance' || attendus(p)[0] !== id) refuser('Ce n’est pas à toi de deviner.');
      const c = m.chances.find((x) => x.joueur === id)!;
      c.texte = action.t === 'deviner' ? nettoyer(action.texte, TENTATIVE_MAX) : '';
      if (action.t === 'deviner' && c.texte === '') refuser('Écris la question.');
      c.juste = c.texte !== '' && memeQuestion(c.texte, questionCommune(m), questionDe(m, id));
      if (attendus(p).length === 0) conclure(p);
      return p;
    }
    case 'accorder': {
      const c = m.chances.find((x) => x.joueur === action.joueur);
      if (p.phase !== 'bilan' || !c || !c.texte || c.juste) return refuser('Il n’y a rien à accorder.');
      c.juste = true;
      for (const g of m.bilan!.points) joueur(p, g.joueur).points -= g.gain;
      conclure(p);
      return p;
    }
  }
}

function ouvrirLecture(p: Partie): void {
  p.phase = 'lecture';
  // Dans l'ordre de la table, pas dans celui des dépôts : traîner à répondre ne doit rien dire.
  p.manche.reponses.sort((a, b) => p.manche.participants.indexOf(a.joueur) - p.manche.participants.indexOf(b.joueur));
}

function ouvrirVote(p: Partie): void {
  const m = p.manche;
  p.phase = 'vote';
  m.candidats = enJeu(p);
  m.aDesigner = p.options.imposteurs === 'surprise' ? 0 : m.imposteurs.length;
}

/** Les voix de chacun, du plus tamponné au moins tamponné. */
export function compter(votes: readonly { pour: readonly number[] }[], candidats: readonly number[]): { joueur: number; voix: number }[] {
  return candidats
    .map((j) => ({ joueur: j, voix: votes.filter((v) => v.pour.includes(j)).length }))
    .sort((a, b) => b.voix - a.voix);
}

function depouiller(p: Partie): void {
  const m = p.manche;
  const comptes = compter(m.bulletins, m.candidats).filter((c) => c.voix > 0);
  let accuses = [...m.acquis];
  let egalite: number[] = [];
  let places = m.aDesigner;
  if (places === 0) {
    // Nombre surprise : est accusé celui que la moitié de la table a tamponné.
    const votants = m.bulletins.length;
    accuses = comptes.filter((c) => c.voix * 2 >= votants).map((c) => c.joueur);
  }
  while (places > 0 && comptes.length > 0) {
    const groupe = comptes.filter((c) => c.voix === comptes[0]!.voix).map((c) => c.joueur);
    if (groupe.length > places) {
      egalite = groupe;
      break;
    }
    accuses.push(...groupe);
    comptes.splice(0, groupe.length);
    places -= groupe.length;
  }
  const scrutin: Scrutin = { votes: m.bulletins, accuses, coupables: [], egalite, suite: 'bilan' };
  m.scrutins.push(scrutin);
  m.bulletins = [];
  if (egalite.length > 0 && !m.revote && p.options.egalite === 'revote') {
    // On ne dit pas encore si les premiers accusés le sont à raison : le second vote en dépendrait.
    scrutin.suite = 'revote';
    scrutin.accuses = [];
    m.acquis = accuses;
    m.candidats = egalite;
    m.aDesigner = places;
    m.revote = true;
    return;
  }
  scrutin.coupables = accuses.filter((id) => m.imposteurs.includes(id));
  m.demasques = scrutin.coupables;
  const tentent = p.options.commune === 'apres' && p.options.derniereChance ? m.demasques.filter((id) => present(p, id)) : [];
  if (tentent.length > 0) {
    scrutin.suite = 'chance';
    m.chances = tentent.map((j) => ({ joueur: j, texte: null, juste: false }));
    p.phase = 'chance';
    return;
  }
  conclure(p);
}

/**
 * Les points. Pour la table : 1 par imposteur tamponné, et 1 de plus si le vote est sans faute.
 * Avec un nombre surprise, un tampon de travers coûte 1 (jamais sous zéro), et ne tamponner
 * personne quand il n'y avait personne en rapporte 2.
 * Pour l'imposteur : 3 s'il passe inaperçu, 2 s'il est démasqué mais retrouve la question.
 */
function conclure(p: Partie): void {
  const m = p.manche;
  const surprise = p.options.imposteurs === 'surprise';
  const accuses = m.scrutins.at(-1)?.accuses ?? [];
  const parfait = m.demasques.length === m.imposteurs.length && accuses.length === m.demasques.length;
  const trouve = m.chances.some((c) => c.juste);
  const votes = m.scrutins.flatMap((s) => s.votes);
  const points = enJeu(p).map((id) => {
    if (m.imposteurs.includes(id)) {
      const gain = !m.demasques.includes(id) ? 3 : m.chances.some((c) => c.joueur === id && c.juste) ? 2 : 0;
      return { joueur: id, gain };
    }
    const siens = votes.filter((v) => v.de === id);
    const d = [...new Set(siens.flatMap((v) => v.pour))];
    if (m.imposteurs.length === 0) return { joueur: id, gain: siens.length > 0 && d.length === 0 ? 2 : 0 };
    const justes = d.filter((x) => m.imposteurs.includes(x)).length;
    const faux = surprise ? d.length - justes : 0;
    return { joueur: id, gain: Math.max(0, justes - faux + (parfait && !trouve ? 1 : 0)) };
  });
  for (const g of points) joueur(p, g.joueur).points += g.gain;
  const { modele, cote } = m.question;
  m.bilan = { modele, cote, imposteurs: m.imposteurs, gagnant: parfait && !trouve ? 'table' : m.imposteurs.length ? 'imposteurs' : 'personne', points };
  m.montree = true;
  p.phase = 'bilan';
}

/** Est-ce la dernière manche prévue ? */
export const derniere = (p: { options: Options; manche: { numero: number } }): boolean => p.options.manches > 0 && p.manche.numero >= p.options.manches;

/** Après le dernier bilan, ou quand on décide de s'arrêter. */
export function terminer(avant: Partie): Partie {
  if (avant.phase !== 'bilan') refuser('La manche n’est pas finie.');
  return { ...structuredClone(avant), phase: 'fin' };
}

/** Le geste attendu ne viendra pas (temps écoulé, personne absente) : on fait sans. */
export function forcer(avant: Partie, id: number): Partie {
  if (!attendus(avant).includes(id)) return avant;
  if (avant.phase === 'chance') return jouer(avant, id, { t: 'renoncer' });
  const p = structuredClone(avant);
  if (p.phase === 'reponse') p.manche.reponses.push({ joueur: id, valeur: null });
  else p.manche.bulletins.push({ de: id, pour: [] });
  if (attendus(p).length === 0) (p.phase === 'reponse' ? ouvrirLecture : depouiller)(p);
  return p;
}

/** Quelqu'un quitte la table pour de bon. Sans l'imposteur, ou à moins de trois, la manche s'arrête. */
export function quitter(avant: Partie, id: number): Partie {
  const j = avant.joueurs.find((x) => x.id === id);
  if (!j || j.parti) return avant;
  const p = structuredClone(avant);
  const m = p.manche;
  joueur(p, id).parti = true;
  if (p.phase === 'bilan' || p.phase === 'fin' || !m.participants.includes(id)) return p;
  if ((m.imposteurs.includes(id) && !m.demasques.includes(id)) || enJeu(p).length < JOUEURS_MIN) {
    const { modele, cote } = m.question;
    m.bilan = { modele, cote, imposteurs: m.imposteurs, gagnant: 'personne', points: [] };
    m.chances = m.chances.filter((c) => c.texte !== null);
    m.montree = true;
    p.phase = 'bilan';
    return p;
  }
  if (p.phase === 'reponse') {
    m.reponses = m.reponses.filter((r) => r.joueur !== id);
    if (attendus(p).length === 0) ouvrirLecture(p);
  } else if (p.phase === 'vote') {
    m.candidats = m.candidats.filter((x) => x !== id);
    m.bulletins = m.bulletins.map((b) => ({ ...b, pour: b.pour.filter((x) => x !== id) }));
    if (attendus(p).length === 0) depouiller(p);
  } else if (p.phase === 'chance') {
    m.chances = m.chances.filter((c) => c.joueur !== id);
    if (attendus(p).length === 0) conclure(p);
  }
  return p;
}

// ─── Ce que chacun a le droit de voir ────────────────────────────────────────

export interface VuePartie {
  phase: Phase;
  joueurs: Joueur[];
  options: Options;
  manche: number;
  /** Change à chaque question distribuée. */
  tirage: number;
  derniere: boolean;
  participants: number[];
  forme: Forme;
  unite: string;
  /** La question commune, une fois sur la table. */
  commune: string | null;
  /** Vides tant que tout le monde n'a pas répondu. */
  reponses: Reponse[];
  attendus: number[];
  /** `null` tant que le nombre est une surprise. */
  nbImposteurs: number | null;
  scrutins: Scrutin[];
  candidats: number[];
  aDesigner: number;
  revote: boolean;
  /** Les votes déjà posés, seulement à main levée. */
  bulletins: { de: number; pour: number[] }[];
  chances: Chance[];
  bilan: Bilan | null;
  /** Mon formulaire. Rien n'y dit si c'est celui de l'imposteur. `null` : je regarde sans jouer. */
  moi: { id: number; question: string; reponse: Valeur | undefined } | null;
}

export function vuePour(p: Partie, id: number | null): VuePartie {
  const m = p.manche;
  const fini = p.phase === 'bilan' || p.phase === 'fin';
  const joue = id !== null && m.participants.includes(id);
  const mienne = m.reponses.find((r) => r.joueur === id);
  return structuredClone({
    phase: p.phase,
    joueurs: p.joueurs,
    options: p.options,
    manche: m.numero,
    tirage: p.sortis.length,
    derniere: derniere(p),
    participants: m.participants,
    forme: m.question.forme,
    unite: m.question.unite,
    commune: m.montree || fini ? questionCommune(m) : null,
    reponses: p.phase === 'reponse' ? [] : m.reponses,
    attendus: attendus(p),
    nbImposteurs: p.options.imposteurs !== 'surprise' || fini ? m.imposteurs.length : null,
    // Le détail d'un vote secret ne sort qu'à la fin de la manche ; un revote ne dit rien des accusés.
    scrutins: fini || p.options.vote === 'ouvert' ? m.scrutins : m.scrutins.map((s) => ({ ...s, votes: anonymes(s) })),
    candidats: m.candidats,
    aDesigner: m.aDesigner,
    revote: m.revote,
    bulletins: p.options.vote === 'ouvert' ? m.bulletins : [],
    // Une tentative ne se montre qu'à la fin : elle aiderait l'imposteur suivant.
    chances: fini ? m.chances : m.chances.map((c) => ({ ...c, texte: c.texte === null ? null : '', juste: false })),
    bilan: m.bilan,
    moi: joue ? { id, question: questionDe(m, id), reponse: mienne?.valeur } : null,
  });
}

/** Les voix d'un vote secret, sans dire de qui : une entrée par voix, `de` à -1. */
const anonymes = (s: Scrutin): Scrutin['votes'] =>
  s.votes
    .flatMap((v) => v.pour)
    .sort((a, b) => a - b)
    .map((c) => ({ de: -1, pour: [c] }));
