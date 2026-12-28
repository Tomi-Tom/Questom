/** Le dépouillement : les tampons tombent un à un, puis l'accusation. */
import type { Scrutin } from '@questom/engine';
import { useEffect, useState } from 'react';

import { mouvementReduit, vibrer } from './ecran.js';
import { sons } from './sons.js';

export interface Scene {
  /** Combien de tampons sont tombés. */
  voix: number;
  accuse: boolean;
  /** On peut continuer. */
  fini: boolean;
}
const DEBUT: Scene = { voix: 0, accuse: false, fini: false };

export function useDepouillement(scrutin: Scrutin | null, cle: string): Scene {
  const [scene, setScene] = useState<{ de: string; s: Scene }>({ de: '', s: DEBUT });
  useEffect(() => {
    if (!scrutin) return;
    const total = scrutin.votes.reduce((n, v) => n + v.pour.length, 0);
    const pas = mouvementReduit() ? 0 : Math.min(420, 3000 / Math.max(1, total));
    const minuteurs: number[] = [];
    const a = (ms: number, f: () => void) => minuteurs.push(window.setTimeout(f, ms));
    setScene({ de: cle, s: DEBUT });
    for (let i = 1; i <= total; i++)
      a(350 + pas * i, () => {
        sons.tampon();
        setScene({ de: cle, s: { voix: i, accuse: false, fini: false } });
      });
    const compte = 350 + pas * total + 550;
    a(compte, () => {
      if (scrutin.accuses.length) {
        sons.accuse();
        vibrer(60);
      } else sons.innocent();
      setScene({ de: cle, s: { voix: total, accuse: true, fini: false } });
    });
    a(compte + 500, () => setScene({ de: cle, s: { voix: total, accuse: true, fini: true } }));
    return () => minuteurs.forEach((m) => window.clearTimeout(m));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle, scrutin !== null]);
  // Tant que l'effet n'a pas tourné, `scene` parle encore du vote d'avant.
  return scrutin && scene.de === cle ? scene.s : DEBUT;
}
