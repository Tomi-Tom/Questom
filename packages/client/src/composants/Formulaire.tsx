/**
 * Le formulaire : une feuille en continu, trouée sur les bords. Blanche tant qu'on ne sait rien,
 * la même pour tout le monde ; verte pour la table et rose pour l'imposteur au moment de comparer.
 */
import type { Morceau } from '@questom/engine';
import type { CSSProperties, ReactNode } from 'react';

import { typo } from '../lib/textes.js';

export function Formulaire({ papier = 'blanc', entete, children, className = '', style, ...reste }: { papier?: 'blanc' | 'rose' | 'vert'; entete?: ReactNode; children: ReactNode; className?: string; style?: CSSProperties; 'data-face'?: string }) {
  return (
    <section className={`formulaire ${papier} ${className}`} style={style} {...reste}>
      {entete && <header>{entete}</header>}
      {children}
    </section>
  );
}

/** Plus la question est longue, plus elle s'écrit petit : elle tient toujours sur la feuille. */
const taille = (t: string): string => (t.length > 78 ? 'xl' : t.length > 55 ? 'l' : t.length > 32 ? 'm' : 's');

export const Question = ({ texte }: { texte: string }) => (
  <p className="question" data-taille={taille(texte)}>
    {typo(texte)}
  </p>
);

/**
 * Une des deux versions, dans une mise en page qui convient aux deux : ce qui change est écrit
 * dans une case assez large pour l'une et l'autre. Posées l'une sur l'autre, elles coïncident.
 */
export function QuestionACase({ morceaux }: { morceaux: readonly Morceau[] }) {
  const long = morceaux.map((m) => (m.autre && m.autre.length > m.texte.length ? m.autre : m.texte)).join('');
  return (
    <p className="question" data-taille={taille(long)}>
      {morceaux.map((m, i) =>
        m.autre === null ? (
          <span key={i}>{typo(m.texte)}</span>
        ) : (
          <span key={i} className="case-mot">
            <strong>{typo(m.texte)}</strong>
            <span aria-hidden="true">{typo(m.autre)}</span>
          </span>
        ),
      )}
    </p>
  );
}
