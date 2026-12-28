/** Un choix sur la fiche de réglages : on coche une case, comme sur un vrai formulaire. */
import { useId, type ReactNode } from 'react';

export function Choix<T extends string | number>({
  titre,
  aide,
  valeur,
  choix,
  surChoix,
  bloque = false,
}: {
  titre: string;
  aide?: ReactNode;
  valeur: T;
  choix: readonly { v: T; nom: string; lu?: string }[];
  surChoix: (v: T) => void;
  bloque?: boolean;
}) {
  const id = useId();
  return (
    <fieldset className="choix" disabled={bloque}>
      <legend>{titre}</legend>
      <div className="choix-ligne">
        {choix.map((c) => (
          <label key={String(c.v)} className={c.v === valeur ? 'pris' : ''}>
            <input type="radio" name={id} checked={c.v === valeur} onChange={() => surChoix(c.v)} aria-label={c.lu ?? c.nom} />
            <span>{c.nom}</span>
          </label>
        ))}
      </div>
      {aide && <p className="aide">{aide}</p>}
    </fieldset>
  );
}

export function Case({ titre, aide, valeur, surChoix, bloque = false }: { titre: string; aide?: ReactNode; valeur: boolean; surChoix: (v: boolean) => void; bloque?: boolean }) {
  return (
    <label className="case">
      <input type="checkbox" checked={valeur} disabled={bloque} onChange={(e) => surChoix(e.target.checked)} />
      <Coche />
      <span>
        {titre}
        {aide && <small>{aide}</small>}
      </span>
    </label>
  );
}

export const Coche = () => (
  <svg className="coche" viewBox="0 0 34 34" aria-hidden="true">
    <path className="coche-boite" d="M4 6h25v25H4z" />
    <path className="coche-trait" pathLength="1" d="M8 10l17 17M26 9L8 28" />
  </svg>
);
