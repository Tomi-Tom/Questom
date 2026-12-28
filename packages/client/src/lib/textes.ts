/** Les phrases du jeu qui dépendent de la partie. */
import { direNombre, type Valeur, type VuePartie } from '@questom/engine';

/** Les espaces insécables du français : jamais un « ? » seul en début de ligne. */
export const typo = (t: string): string => t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');

/** « de Tom », « d’Alice ». */
export const de = (nom: string): string => (/^[aeiouhy]/i.test(nom.normalize('NFD')) ? `d’${nom}` : `de ${nom}`);

export const liste = (noms: readonly string[], mot = 'et'): string =>
  noms.length <= 1 ? (noms[0] ?? '') : `${noms.slice(0, -1).join(', ')} ${mot} ${noms.at(-1)!}`;

export const pluriel = (n: number, mot: string): string => `${n} ${mot}${n > 1 ? 's' : ''}`;

export const nomDe = (v: VuePartie, id: number): string => v.joueurs.find((j) => j.id === id)?.nom ?? '…';
export const nomsDe = (v: VuePartie, ids: readonly number[]): string => liste(ids.map((i) => nomDe(v, i)));

/** Une réponse, prête à lire sur le dossier. */
export function direReponse(v: Pick<VuePartie, 'forme' | 'unite' | 'joueurs'>, valeur: Valeur): string | null {
  if (valeur === null || typeof valeur === 'string') return valeur;
  if (v.forme === 'personne') return v.joueurs.find((j) => j.id === valeur)?.nom ?? '…';
  return v.forme === 'note' ? `${valeur}\u00a0/\u00a010` : direNombre(valeur, v.unite);
}

export async function copier(texte: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texte);
    return true;
  } catch {
    return false;
  }
}

/** Partage du téléphone, sinon copie, sinon on montre le texte. */
export async function partager(texte: string, url: string): Promise<'partage' | 'copie' | 'rien'> {
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Questom', text: texte, url });
      return 'partage';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'partage';
    }
  }
  return (await copier(url)) ? 'copie' : 'rien';
}
