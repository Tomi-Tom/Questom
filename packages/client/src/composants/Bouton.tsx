/** Le bouton principal est un ticket de file d'attente : c'est ton tour. Le discret, une étiquette. */
import type { ButtonHTMLAttributes, Ref } from 'react';

import { useClavier } from '../lib/ecran.js';

export interface BoutonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  genre?: 'ticket' | 'etiquette';
  /** La touche qui fait la même chose, écrite dessus quand il y a un clavier. */
  touche?: string;
  ref?: Ref<HTMLButtonElement>;
}

export function Bouton({ genre = 'ticket', touche, className = '', children, ...reste }: BoutonProps) {
  const clavier = useClavier();
  return (
    <button type="button" className={`bouton ${genre} ${className}`} {...reste}>
      <span className="bouton-texte">{children}</span>
      {touche && clavier && <kbd>{touche}</kbd>}
    </button>
  );
}
