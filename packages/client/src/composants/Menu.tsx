/** Pendant la partie : les règles, une autre question, partir. */
import { BoutonSon } from '@tombp/arcade';
import { useState, type ReactNode } from 'react';

import { Bouton } from './Bouton.js';
import { Feuillet } from './Feuillet.js';

export interface Sortie {
  nom: string;
  aide: string;
  /** Demandée une seconde fois avant de faire. */
  confirmer?: string;
  faire: () => void;
}

export function Menu({ surFermer, surRegles, surChanger, sorties, children }: { surFermer: () => void; surRegles: () => void; surChanger: (() => void) | null; sorties: Sortie[]; children?: ReactNode }) {
  const [sur, setSur] = useState<string | null>(null);
  const tout: Sortie[] = [
    ...(surChanger
      ? [
          {
            nom: 'Passer cette question',
            confirmer: 'Oui, une autre',
            aide: 'Tout le monde reçoit un nouveau formulaire. La manche ne compte pas.',
            faire: () => {
              surChanger();
              surFermer();
            },
          },
        ]
      : []),
    ...sorties,
  ];
  return (
    <Feuillet titre="Pause" surFermer={surFermer}>
      {children}
      <div className="reglage-son">
        <span>Le son</span>
        <BoutonSon />
      </div>
      <div className="sorties">
        <Bouton genre="etiquette" onClick={surRegles}>
          Comment on joue
        </Bouton>
        {tout.map((s) => (
          <div key={s.nom}>
            <Bouton genre="etiquette" onClick={() => (s.confirmer && sur !== s.nom ? setSur(s.nom) : s.faire())}>
              {s.confirmer && sur === s.nom ? s.confirmer : s.nom}
            </Bouton>
            <small>{s.aide}</small>
          </div>
        ))}
      </div>
    </Feuillet>
  );
}
