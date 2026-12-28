/**
 * Le moment du jeu : le formulaire rose glisse sur le vert. Tout coïncide, sauf une case. Puis
 * les deux feuilles se séparent, et on lit les deux questions l'une sous l'autre.
 */
import { morceaux, type Bilan } from '@questom/engine';
import { useEffect, useState } from 'react';

import { mouvementReduit, vibrer } from '../lib/ecran.js';
import { sons } from '../lib/sons.js';
import { typo } from '../lib/textes.js';
import { Formulaire, QuestionACase } from './Formulaire.js';

/** 0 : le rose arrive. 1 : posé sur le vert. 2 : séparés. 3 : le tampon est tombé. */
export type Temps = 0 | 1 | 2 | 3;

export function useComparaison(actif: boolean, cle: string, sansImposteur: boolean): Temps {
  const [etat, setEtat] = useState<{ cle: string; t: Temps }>({ cle: '', t: 0 });
  useEffect(() => {
    if (!actif) return;
    if (mouvementReduit()) {
      setEtat({ cle, t: 3 });
      return;
    }
    setEtat({ cle, t: 0 });
    const m: number[] = [];
    const a = (ms: number, t: Temps, son: () => void) => m.push(window.setTimeout(() => (setEtat({ cle, t }), son()), ms));
    if (sansImposteur) a(900, 3, sons.innocent);
    else {
      a(450, 1, sons.papier);
      a(2000, 2, sons.decoller);
      a(3100, 3, () => {
        sons.tampon();
        vibrer([60, 40, 120]);
      });
    }
    return () => m.forEach((x) => window.clearTimeout(x));
  }, [actif, cle, sansImposteur]);
  return etat.cle === cle ? etat.t : 0;
}

export function Comparaison({ bilan, noms, temps, verdict }: { bilan: Bilan; noms: string; temps: Temps; verdict: string | null }) {
  const seul = bilan.imposteurs.length === 0;
  return (
    <div className="comparaison" data-temps={temps} data-seul={seul || undefined}>
      <Formulaire papier="vert" entete={<span>{seul ? 'Pour tout le monde' : 'Pour la table'}</span>}>
        <QuestionACase morceaux={morceaux(bilan.modele, bilan.cote)} />
      </Formulaire>
      {!seul && (
        <Formulaire papier="rose" entete={<span>{typo(`Pour ${noms}`)}</span>}>
          <QuestionACase morceaux={morceaux(bilan.modele, (1 - bilan.cote) as 0 | 1)} />
          {verdict && (
            <span className="verdict" data-bas={bilan.imposteurs.length > 1 || undefined} aria-hidden="true">
              {verdict}
            </span>
          )}
        </Formulaire>
      )}
    </div>
  );
}
