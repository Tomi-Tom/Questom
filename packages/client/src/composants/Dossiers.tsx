/**
 * Les dossiers sur le bureau, un par personne : l'onglet dit qui, la fiche ce qu'il a répondu,
 * et les tampons tombent dessus au moment du vote.
 */
import type { CSSProperties } from 'react';

import { signe } from '../lib/signes.js';
import { typo } from '../lib/textes.js';
import { Signe } from './Signe.js';

export interface Dossier {
  id: number;
  nom: string;
  signe: number;
  /** Écrit à côté du prénom : « toi », « absent »… */
  note?: string | undefined;
  absent?: boolean;
  /** `undefined` : fermé, on ne sait pas encore. `null` : rien n'a été écrit. */
  reponse?: string | null | undefined;
  /** Il a fait ce qu'on attendait de lui. */
  fait?: boolean;
  /** C'est à lui. */
  tour?: boolean;
  /** Un tampon par voix : le signe de qui l'a posé, ou `null` si le vote est secret. */
  tampons?: (number | null)[];
  accuse?: boolean;
  imposteur?: boolean;
  /** On ne peut pas le tamponner. */
  hors?: boolean;
  points?: number | undefined;
  gain?: number | undefined;
}

/** De quoi écrire le plus gros possible sans déborder : sa longueur, et celle de son plus long mot. */
const ampleur = (t: string): CSSProperties => ({ '--n': t.length, '--l': Math.max(...typo(t).split(/[ -]+/).map((m) => m.length)) }) as CSSProperties;

/** Où va chaque dossier autour du sous-main : la moitié à gauche, la moitié à droite. */
function placer(i: number, n: number): CSSProperties {
  const gauche = Math.ceil(n / 2);
  const cols = gauche > 3 ? 2 : 1;
  const [k, combien] = i < gauche ? [i, gauche] : [i - gauche, n - gauche];
  const rangs = Math.ceil(gauche / cols);
  const seul = cols === 2 && k === combien - 1 && combien % 2 === 1;
  const decale = rangs - Math.ceil(combien / cols);
  const col = (i < gauche ? 1 : cols + 2) + (k % cols);
  return { gridColumn: seul ? `${col} / span 2` : col, gridRow: 1 + Math.floor(k / cols) + (cols === 1 ? 0 : decale), '--penche': `${[-1.1, 0.8, -0.5, 1.3, -0.9, 0.6][i % 6]!}deg` } as CSSProperties;
}

export function Dossiers({ dossiers, autour, surChoix, choisis = [], bloque = false }: { dossiers: readonly Dossier[]; autour: boolean; surChoix?: ((id: number) => void) | undefined; choisis?: readonly number[]; bloque?: boolean }) {
  const n = dossiers.length;
  const gauche = Math.ceil(n / 2);
  const cols = gauche > 3 ? 2 : 1;
  return (
    <ul className={`dossiers ${autour ? 'autour' : ''}`} data-n={n > 8 ? 'beaucoup' : n > 6 ? 'moyen' : 'peu'} data-cols={cols} data-vote={surChoix ? true : undefined} style={{ '--cols': cols, '--rangs': Math.ceil(gauche / cols), '--n': n } as CSSProperties}>
      {dossiers.map((d, i) => {
        const s = signe(d.signe);
        const choisi = choisis.includes(d.id);
        const tampons = d.tampons ?? [];
        const contenu = (
          <>
            <span className="onglet">
              <Signe s={d.signe} />
              <span className="nom" data-long={d.nom.length > 9 || undefined}>
                {d.nom}
              </span>
              {d.note && <small>{d.note}</small>}
              {d.points !== undefined && (
                <span className="points" aria-label={`${d.points} point${d.points > 1 ? 's' : ''}`}>
                  {d.points}
                </span>
              )}
            </span>
            <span className="fiche" data-vide={d.reponse === undefined || undefined}>
              {d.reponse === undefined ? d.fait && <span className="depose">déposé</span> : d.reponse === null ? <em>sans réponse</em> : <span className="ecrit" style={ampleur(d.reponse)}>{typo(d.reponse)}</span>}
            </span>
            {tampons.length > 0 && (
              <span className="tampons" style={{ '--t': tampons.length } as CSSProperties} aria-label={`${tampons.length} tampon${tampons.length > 1 ? 's' : ''}`}>
                {tampons.map((t, k) => (
                  <span key={k} className="rond" style={{ '--tourne': `${((k * 47 + i * 23) % 50) - 25}deg` } as CSSProperties}>
                    {t === null ? <b>!</b> : <Signe s={t} />}
                  </span>
                ))}
              </span>
            )}
            {choisi && (
              <span className="suspect" aria-hidden="true">
                Suspect
              </span>
            )}
            {!!d.gain && <span className="gain">+{d.gain}</span>}
          </>
        );
        const props = {
          className: 'dossier',
          'data-tour': d.tour || undefined,
          'data-fait': d.fait || undefined,
          'data-absent': d.absent || undefined,
          'data-accuse': d.accuse || undefined,
          'data-imposteur': d.imposteur || undefined,
          'data-hors': d.hors || undefined,
        };
        return (
          <li key={d.id} style={{ '--teinte': s.couleur, ...(autour ? placer(i, n) : {}) } as CSSProperties}>
            {surChoix && !d.hors ? (
              <button type="button" {...props} aria-pressed={choisi} disabled={bloque} onClick={() => surChoix(d.id)}>
                {contenu}
              </button>
            ) : (
              <div {...props}>{contenu}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
