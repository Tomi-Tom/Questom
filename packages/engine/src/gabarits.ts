/**
 * Les phrases à trou où l'on glisse un mot de la réserve d'Undertom. La table reçoit un mot de
 * la paire, l'imposteur l'autre : « Un reproche qu'on pourrait faire à la raclette », « … à la fondue ».
 *
 * Les trous : {le} la raclette, {un} un hérisson, {à} au hérisson, {de} du hérisson,
 * {dun} d'un hérisson, {nu} le mot tel quel. {Un} prend la majuscule.
 * `1` à la fin : seulement avec un mot au singulier (le verbe s'accorde).
 */
import type { Forme } from './partie.js';

/** Ce que désigne une paire : une phrase ne va qu'avec les choses qui la supportent. */
export type Nature = 'A' | 'B' | 'O' | 'L' | 'M' | 'P' | 'V' | 'E' | 'S' | 'T' | 'F' | 'C' | 'R' | 'G' | '*';

export interface Gabarit {
  id: string;
  texte: string;
  forme: Forme;
  unite: string;
  singulier: boolean;
}

const lire = (nature: string, brut: string): Gabarit[] =>
  brut
    .trim()
    .split('\n')
    .map((l, i) => {
      const m = /^([tnpo])(?::([^\s\d]+))?(1)? (.+)$/.exec(l.trim())!;
      return { id: `${nature}${i}`, texte: m[4]!.replace(/'/g, '’'), forme: FORMES[m[1]!]!, unite: m[2] ?? '', singulier: m[3] === '1' };
    });
export const FORMES: Record<string, Forme> = { t: 'texte', n: 'nombre', p: 'personne', o: 'note' };

const PARTOUT = `
t Un reproche qu'on pourrait faire {à}
t Le premier mot qui te vient en pensant {à}
t Comment expliquer {le} à un enfant de cinq ans ?
t Un slogan pour vendre {le}
t Qu'est-ce qui changerait dans un monde sans {le} ?
t Dans quelle situation penses-tu {à} ?
o Quelle note sur 10 donnes-tu {à} ?
p Qui, à cette table, te fait penser {à} ?
p Qui, à cette table, parlerait {de} pendant des heures ?
n Combien de fois par an penses-tu {à} ?
n:minutes Combien de minutes peux-tu parler {de} sans t'arrêter ?
t1 Si {le} avait un prénom, ce serait lequel ?
t1 Si {le} était un plat, ce serait lequel ?
t Le titre d'un film d'horreur sur {le}
t Un cadeau pour quelqu'un qui est fou {de}
t Quelle couleur associes-tu {à} ?
t Un mensonge énorme à raconter sur {le}
t Quelle question poserais-tu à un spécialiste {de} ?
t Une règle à inventer d'urgence sur {le}
p Qui, à cette table, écrirait une chanson d'amour sur {le} ?
p À qui, à cette table, demanderais-tu un cours sur {le} ?
o1 Sur 10, à quel point {le} te manquerait ?
o Sur 10, à quel point es-tu spécialiste {de} ?
n:euros Combien d'euros mettrais-tu dans un livre sur {le} ?
n:jours Combien de jours peux-tu tenir sans penser {à} ?
`;

/** Les phrases propres à chaque nature, ajoutées à celles qui vont partout. */
const PROPRES: Record<Exclude<Nature, '*'>, string> = {
  // À manger, à boire.
  A: `
t Avec quoi ne faut-il surtout pas mélanger {le} ?
t Un argument pour faire goûter {le} à quelqu'un qui n'en veut pas
n:jours Combien de jours de suite tiendrais-tu avec {le} à tous les repas ?
n:ans Quel âge a le plus grand fan {de}, à ton avis ?
p Qui, à cette table, serait capable de se battre pour {le} ?
t Où as-tu vu {le} pour la dernière fois ?
`,
  // Les bêtes.
  B: `
t Où n'aimerais-tu pas du tout croiser {un} ?
t Tu adoptes {un}. Quel prénom lui donnes-tu ?
t Quel métier irait bien {à} ?
t Un cadeau d'anniversaire pour {un}
t1 {Un} sonne à ta porte. Ta première phrase ?
p Qui, à cette table, ressemble le plus {à} ?
n:minutes Combien de minutes tiendrais-tu dans un ascenseur avec {un} ?
o Sur 10, à quel point as-tu peur {de} ?
o Sur 10, à quel point voudrais-tu {un} dans ton jardin ?
`,
  // Les objets.
  O: `
t À quoi peut servir {un}, à part son usage normal ?
t Une bonne raison de partir en voyage avec {un}
t Où serait-il gênant d'arriver avec {un} ?
t Que ferait un extraterrestre avec {un} ?
p À qui, à cette table, ne prêterais-tu jamais {un} ?
n:euros Combien d'euros mettrais-tu au maximum dans {un} ?
n:ans Au bout de combien d'années faut-il remplacer {un} ?
`,
  // Les lieux où l'on entre.
  L: `
t Que ne faut-il surtout pas faire dans {un} ?
t Une phrase qu'on entend souvent dans {un}
t Qu'est-ce qui sent le plus fort dans {un} ?
t Que faudrait-il ajouter dans {un} pour que ce soit parfait ?
p Qui, à cette table, survivrait le mieux à une nuit dans {un} ?
n:minutes Combien de minutes peux-tu rester dans {un} sans t'ennuyer ?
`,
  // Les métiers.
  M: `
t Une phrase qu'on ne veut pas entendre dans la bouche {dun}
t Le pire objet à mettre dans les mains {dun}
t Quelle erreur est impardonnable chez {un} ?
t Que trouve-t-on dans les poches {dun} ?
p1 Qui, à cette table, ferait {un} catastrophique ?
p1 Qui, à cette table, ferait {un} formidable ?
n:euros1 Combien d'euros par mois devrait gagner {un} ?
n:jours Combien de jours tiendrais-tu à la place {dun} ?
`,
  // Les personnages.
  P: `
t Quel cadeau offrir {à} ?
t Que trouve-t-on dans le frigo {de} ?
t1 Que commande {le} au restaurant ?
t Une phrase qu'on ne veut pas entendre dans la bouche {de}
p Qui, à cette table, supporterait le mieux une colocation avec {le} ?
o Sur 10, à quel point aimerais-tu dîner avec {le} ?
n:minutes Combien de minutes tiendrais-tu dans un ascenseur avec {le} ?
`,
  // Les pays, les villes, les fleuves.
  V: `
t Que mets-tu en premier dans ta valise pour visiter {le} ?
t Une carte postale {de} : que voit-on dessus ?
n:jours Combien de jours faut-il pour bien visiter {le} ?
p Qui, à cette table, se perdrait en visitant {le} ?
o Sur 10, à quel point as-tu envie de visiter {le} ?
`,
  // Ce qu'on ressent.
  E: `
t Quelle couleur donnerais-tu {à} ?
t Une chanson qui va bien avec {le}
t Qu'est-ce qui provoque {le} chez toi ?
o Sur l'échelle {de}, de 0 à 10, où en es-tu aujourd'hui ?
p Qui, à cette table, mérite la médaille {de} ?
`,
  // Ce qu'on fait : sports, instruments, passe-temps.
  S: `
t La meilleure excuse pour arrêter {le}
t Un accident bête en rapport avec {le}
t Comment convaincre quelqu'un d'essayer {le} ?
p Qui, à cette table, faut-il absolument éloigner {de} ?
n:ans Jusqu'à quel âge est-on trop jeune pour {le} ?
n:minutes Combien de minutes d'affilée pourrais-tu faire {de} ?
`,
  // Ce qui se conduit.
  T: `
t Le pire endroit pour tomber en panne avec {un}
t Tu gagnes {un}. Quel nom lui donnes-tu ?
p Qui, à cette table, ne devrait jamais conduire {un} ?
n:euros Combien d'euros mettrais-tu au maximum dans {un} ?
`,
  // Les fêtes et les grands jours.
  F: `
t La pire chose à dire pendant {le}
t Que faut-il absolument prévoir pour {le} ?
t Une phrase qu'on entend toujours pendant {le}
p Qui, à cette table, est insupportable pendant {le} ?
o Sur 10, à quel point aimes-tu {le} ?
`,
  // Le temps qu'il fait, le temps qui passe.
  C: `
t1 Que fais-tu en premier quand arrive {le} ?
t Le vêtement parfait pour {le}
t Quelle musique va bien avec {le} ?
p Qui, à cette table, se plaint le plus {de} ?
o Sur 10, à quel point aimes-tu {le} ?
`,
  // Les petits maux.
  R: `
t Un remède de grand-mère contre {le}
t Le pire moment pour avoir {le}
n:jours Combien de jours peut-on rester au lit pour {le} ?
o1 Sur 10, à quel point {le} te gâche la journée ?
`,
  G: '',
};

const COMMUNS = lire('g', PARTOUT);
const GABARITS = new Map<Nature, Gabarit[]>(
  (Object.keys(PROPRES) as Exclude<Nature, '*'>[]).map((n) => {
    const propres = PROPRES[n].trim() ? lire(n, PROPRES[n]) : [];
    return [n, propres];
  }),
);
/** Les thèmes précis (mangas, chansons, films…) : le mot est cité, la phrase est donc toujours juste. */
GABARITS.set(
  '*',
  lire(
    'x',
    `
t Le premier mot qui te vient pour « {nu} »
t « {nu} » en trois mots
t Un cadeau pour quelqu'un qui adore « {nu} »
t Dans quelle conversation pourrait-on entendre « {nu} » ?
t Si « {nu} » était un plat, ce serait lequel ?
t Si « {nu} » avait une couleur, ce serait laquelle ?
t Comment expliquer « {nu} » à ta grand-mère ?
t Un mensonge énorme à raconter sur « {nu} »
t Une question à poser à un grand fan de « {nu} »
o Sur 10, à quel point « {nu} » te manquerait ?
p Qui, à cette table, te fait penser à « {nu} » ?
p Qui, à cette table, pourrait parler de « {nu} » pendant une heure ?
p À qui, à cette table, demanderais-tu d'expliquer « {nu} » ?
o Une note sur 10 pour « {nu} »
o Sur 10, à quel point connais-tu « {nu} » ?
n:minutes Combien de minutes peux-tu parler de « {nu} » sans t'arrêter ?
n:ans À quel âge as-tu entendu parler de « {nu} » pour la première fois ?
`,
  ),
);

/** Les phrases possibles pour une nature : une fois sur trois, une phrase qui va partout. */
export const gabaritsPropres = (n: Nature): readonly Gabarit[] => GABARITS.get(n) ?? [];
export const gabaritsCommuns = (n: Nature): readonly Gabarit[] => (n === '*' ? [] : COMMUNS);

/**
 * Un mot de la réserve porte son genre devant lui : `m` le, `f` la, `p` les, `n` rien.
 * En majuscule, son h (ou son y) est aspiré : le hérisson, la hache.
 */
export interface Mot {
  nu: string;
  genre: 'm' | 'f' | 'p' | 'n';
  aspire: boolean;
  /** Un nom propre avec article : « un » n'aurait pas de sens. */
  unique: boolean;
}
export function lireMot(brut: string): Mot {
  const [, unique, code, nu] = /^(!?)([mfpnMFPN])(.+)$/.exec(brut)!;
  return { nu: nu!, genre: code!.toLowerCase() as Mot['genre'], aspire: code !== code!.toLowerCase(), unique: unique === '!' };
}

const voyelle = (m: Mot): boolean => !m.aspire && /^[aeiouhœæ]/i.test(m.nu.normalize('NFD'));

function accorder(trou: string, m: Mot): string {
  const e = voyelle(m);
  const le = { m: e ? 'l’' : 'le ', f: e ? 'l’' : 'la ', p: 'les ', n: '' }[m.genre];
  switch (trou) {
    case 'le':
      return le + m.nu;
    case 'à':
      return ({ m: e ? 'à l’' : 'au ', f: e ? 'à l’' : 'à la ', p: 'aux ', n: 'à ' }[m.genre]) + m.nu;
    case 'de':
      return ({ m: e ? 'de l’' : 'du ', f: e ? 'de l’' : 'de la ', p: 'des ', n: e ? 'd’' : 'de ' }[m.genre]) + m.nu;
    case 'un':
      return m.unique || m.genre === 'n' ? le + m.nu : { m: 'un ', f: 'une ', p: 'des ' }[m.genre] + m.nu;
    case 'dun':
      return m.unique || m.genre === 'n' ? accorder('de', m) : { m: 'd’un ', f: 'd’une ', p: e ? 'd’' : 'de ' }[m.genre] + m.nu;
    case 'Un': {
      const t = accorder('un', m);
      return t[0]!.toUpperCase() + t.slice(1);
    }
    default:
      return m.nu;
  }
}

/** Glisse les deux mots dans la phrase : « … faire [à la raclette|à la fondue] ». */
export function remplir(g: Gabarit, a: string, b: string): string {
  const [x, y] = [lireMot(a), lireMot(b)];
  return g.texte.replace(/\{([^}]+)\}/g, (_, trou: string) => `[${accorder(trou, x)}|${accorder(trou, y)}]`);
}
export const convient = (g: Gabarit, a: string, b: string): boolean => !g.singulier || ![a, b].some((m) => lireMot(m).genre === 'p');
