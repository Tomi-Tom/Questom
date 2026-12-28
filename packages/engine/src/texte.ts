/**
 * Les prénoms, les réponses tapées, et la comparaison tolérante d'une question devinée.
 *
 * On juge l'idée, pas l'orthographe : accents, majuscules, ponctuation, petits mots et pluriels
 * ne comptent pas, une faute de frappe se pardonne.
 */
export const NOM_MAX = 14;
export const REPONSE_MAX = 40;
export const TENTATIVE_MAX = 90;

/** Minuscules, sans accents ni ligatures, ponctuation remplacée par des espaces. */
export function aplatir(texte: string): string {
  return texte
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const singulier = (m: string): string => (m.length > 2 && /[sx]$/.test(m) ? m.slice(0, -1) : m);

/** Le nombre de fautes de frappe entre deux mots (deux lettres inversées comptent pour une). */
function ecart(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let avant: number[] = [];
  let ligne = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const suivante = [i];
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(ligne[j]! + 1, suivante[j - 1]! + 1, ligne[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, avant[j - 2]! + 1);
      suivante.push(v);
    }
    avant = ligne;
    ligne = suivante;
  }
  return ligne[b.length]!;
}

/** Comme ça se prononce, à peu près : « éléfant », « carote », « kiosk ». */
const alOreille = (m: string): string =>
  m
    .replace(/ph/g, 'f')
    .replace(/qu?|ck/g, 'k')
    .replace(/c(?=[aourlt])/g, 'k')
    .replace(/eau|au/g, 'o')
    .replace(/y/g, 'i')
    .replace(/(.)\1/g, '$1');

/** Les petits mots qui ne disent rien de la question. */
const VIDES = new Set(
  'le la les l un une des du de d au aux a et ou en y ce c cet cette ces qui que qu quoi quel quelle quels quelles dans sur pour par avec sans chez se s ne n pas plus tu te t toi ton ta tes on il elle est es as son sa ses je j me m mon ma mes si'.split(' '),
);
const pleins = (texte: string): string[] => {
  const mots = aplatir(texte).split(' ').filter(Boolean);
  const utiles = mots.filter((m) => !VIDES.has(m));
  return (utiles.length ? utiles : mots).map(singulier);
};
const memeMot = (a: string, b: string): boolean => {
  if (a === b || (b.length >= 5 && alOreille(a) === alOreille(b))) return true;
  const permis = b.length >= 8 ? 2 : b.length >= 5 ? 1 : 0;
  return permis > 0 && a[0] === b[0] && ecart(a, b) <= permis;
};

/**
 * L'imposteur a-t-il retrouvé la question de la table ? On cherche dans sa phrase la moitié au
 * moins des mots que la vraie question a et que la sienne n'a pas. En cas de doute, la table tranche.
 */
export function memeQuestion(proposition: string, commune: string, sienne: string): boolean {
  const deja = pleins(sienne);
  const propres = pleins(commune).filter((m) => !deja.includes(m));
  const dits = pleins(proposition);
  if (propres.length === 0) return aplatir(proposition) === aplatir(commune);
  const trouves = propres.filter((m) => dits.some((d) => memeMot(d, m))).length;
  return trouves * 2 >= propres.length;
}

/** « 1 minute », « 12 minutes », « 7/10 » : une réponse prête à lire. */
export function direNombre(n: number, unite: string): string {
  const t = String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f');
  return unite ? `${t}\u00a0${n < 2 ? unite.replace(/^(?!rendez)(.*)s$/, '$1') : unite}` : t;
}

/** Un texte tapé, nettoyé : ni caractères de contrôle, ni espaces en trop, longueur bornée. */
export function nettoyer(texte: string, max: number): string {
  const propre = texte
    .normalize('NFC')
    .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return [...propre].slice(0, max).join('').trim();
}

/** Deux prénoms de même clé se confondraient à table (« Léa » et « lea »). */
export const cleNom = (nom: string): string => aplatir(nom).replace(/ /g, '') || nom.toLowerCase();
