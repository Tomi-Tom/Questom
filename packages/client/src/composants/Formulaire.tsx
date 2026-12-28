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

const SERVICES = [
  'Bureau central des réponses',
  'Office des avis non demandés',
  'Service des petites précisions',
  'Direction des sous-questions',
  'Agence du peut-être',
  'Caisse des opinions diverses',
  'Commission des évidences',
  'Secrétariat des détails inutiles',
  'Guichet des réponses en retard',
  'Régie des confidences utiles',
];
const MENTIONS = ['J’ai tout lu, sauf ceci.', 'Je réponds de ma réponse.', 'À remplir en un seul exemplaire, trois fois.', 'Je certifie être moi.', 'J’ai apporté mon propre stylo.', 'Je n’ai pas copié sur le guichet d’à côté.', 'Toute hésitation sera classée.'];

/** Le cachet rond de l'administration : un sept, des étoiles, et de l'encre qui a manqué. */
const Cachet = () => (
  <svg className="cachet" viewBox="0 0 120 120" aria-hidden="true">
    <g fill="none" stroke="currentColor">
      <circle cx="60" cy="60" r="54" strokeWidth="5" strokeDasharray="250 9 60 20" />
      <circle cx="60" cy="60" r="35" strokeWidth="3" strokeDasharray="90 6 200" />
      <path d="M46 43h28L56 79" strokeWidth="9" strokeLinejoin="round" />
    </g>
    {Array.from({ length: 12 }, (_, i) => (
      <path key={i} d="M60 10l2.300 4.700 5.100.7-3.700 3.600.9 5.100-4.600-2.400-4.600 2.400.9-5.100-3.700-3.600 5.100-.7z" fill="currentColor" transform={`rotate(${i * 30} 60 60)`} opacity={i === 4 ? 0.35 : 1} />
    ))}
  </svg>
);

/**
 * La feuille entière du guichet. L'en-tête et la mention changent à chaque question, mais sont
 * les mêmes pour toute la table : `tirage` est commun, rien ici ne désigne l'imposteur.
 */
export function Feuille({ className, tirage, manche, objet, children }: { className: string; tirage: number; manche: number; objet?: string; children: ReactNode }) {
  return (
    <Formulaire
      className={`entiere ${className}`}
      entete={
        <>
          <span className="service">
            <strong>{SERVICES[tirage % SERVICES.length]}</strong>
            <span>{objet ?? `Formulaire ${((tirage * 37) % 89) + 10}-${'BCDKRZ'[tirage % 6]!} bis`}</span>
          </span>
          <span className="numero">{typo(`N° ${manche}`)}</span>
        </>
      }
    >
      <div className="corps">{children}</div>
      <footer className="pied" aria-hidden="true">
        <span>
          <strong>Cadre réservé à l’administration</strong>
          <span className="mention">{typo(MENTIONS[tirage % MENTIONS.length]!)}</span>
        </span>
        <Cachet />
      </footer>
    </Formulaire>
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
