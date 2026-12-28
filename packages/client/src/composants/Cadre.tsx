/** Le haut des écrans hors partie : le retour à gauche, le son à droite. */
import { BoutonSon } from '@tombp/arcade';
import type { ReactNode } from 'react';

import { Decor } from './Decor.js';

export function Cadre({ className = '', surRetour, retour = 'Retour', gauche, children }: { className?: string; surRetour?: () => void; retour?: string; gauche?: ReactNode; children: ReactNode }) {
  return (
    <div className={`ecran ${className}`}>
      <Decor />
      <header className="barre-simple">
        {gauche ?? (
          <button type="button" className="retour" onClick={surRetour}>
            {retour}
          </button>
        )}
        <BoutonSon />
      </header>
      {children}
    </div>
  );
}
