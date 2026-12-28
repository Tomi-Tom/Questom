import { signe } from '../lib/signes.js';

/** Le signe d'un dossier. Décoratif : le prénom est toujours écrit à côté, ou lu. */
export const Signe = ({ s, className = '' }: { s: number; className?: string }) => (
  <svg className={`signe ${className}`} viewBox="0 0 24 24" aria-hidden="true">
    <path d={signe(s).trace} />
  </svg>
);
