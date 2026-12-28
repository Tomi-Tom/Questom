/** De quoi répondre, selon la question : une ligne à écrire, un nombre, quelqu'un, une note. */
import { NOTE_MAX, REPONSE_MAX, NOMBRE_MAX, nettoyer, type Forme, type Joueur, type Valeur } from '@questom/engine';
import type { CSSProperties, FormEvent, Ref } from 'react';

import { signe } from '../lib/signes.js';
import { Signe } from './Signe.js';

export const remplie = (v: Valeur): v is string | number => (typeof v === 'string' ? nettoyer(v, REPONSE_MAX) !== '' : v !== null);

export function Reponse({ forme, unite, valeur, surValeur, surValider, joueurs, champ, bloque }: { forme: Forme; unite: string; valeur: Valeur; surValeur: (v: Valeur) => void; surValider: () => void; joueurs: readonly Joueur[]; champ: Ref<HTMLInputElement>; bloque: boolean }) {
  const valider = (e: FormEvent) => {
    e.preventDefault();
    surValider();
  };
  if (forme === 'texte')
    return (
      <form className="ligne-reponse" onSubmit={valider}>
        <input
          ref={champ}
          value={typeof valeur === 'string' ? valeur : ''}
          maxLength={REPONSE_MAX}
          aria-label="Ta réponse"
          placeholder="Quelques mots"
          autoComplete="off"
          autoCapitalize="sentences"
          enterKeyHint="send"
          disabled={bloque}
          onChange={(e) => surValeur(e.target.value)}
        />
      </form>
    );
  if (forme === 'nombre')
    return (
      <form className="ligne-reponse nombre" onSubmit={valider}>
        <input
          ref={champ}
          value={typeof valeur === 'number' ? String(valeur) : ''}
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label={`Ta réponse${unite ? `, en ${unite}` : ', un nombre'}`}
          placeholder="0"
          autoComplete="off"
          enterKeyHint="send"
          disabled={bloque}
          onChange={(e) => {
            const chiffres = e.target.value.replace(/\D/g, '').slice(0, 7);
            surValeur(chiffres === '' ? null : Math.min(NOMBRE_MAX, Number(chiffres)));
          }}
        />
        {unite && <span aria-hidden="true">{unite}</span>}
      </form>
    );
  if (forme === 'note')
    return (
      <div className="notes" role="radiogroup" aria-label="Ta note sur 10">
        {Array.from({ length: NOTE_MAX + 1 }, (_, n) => (
          <button key={n} type="button" role="radio" aria-checked={valeur === n} disabled={bloque} onClick={() => surValeur(n)}>
            {n}
          </button>
        ))}
      </div>
    );
  return (
    <div className="gens" role="radiogroup" aria-label="Quelqu’un de la table" data-n={joueurs.length > 8 ? 'beaucoup' : 'peu'}>
      {joueurs.map((j) => (
        <button key={j.id} style={{ '--teinte': signe(j.signe).couleur } as CSSProperties} type="button" role="radio" aria-checked={valeur === j.id} disabled={bloque} onClick={() => surValeur(j.id)}>
          <Signe s={j.signe} />
          <span>{j.nom}</span>
        </button>
      ))}
    </div>
  );
}
