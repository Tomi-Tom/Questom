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
  /** La réponse est quelqu'un de la table : son signe. */
  elu?: number;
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

/** Jusqu'à six, une rangée sur le comptoir. Au-delà, deux, toujours centrées. */
const parRang = (n: number): number => (n > 6 ? Math.ceil(n / 2) : n);
const PENCHE = [-0.9, 0.7, -0.4, 1, -0.7, 0.5];

/** Le tampon lui-même : il tombe, il marque, il repart. */
const Outil = () => (
  <svg className="outil" viewBox="0 0 90 120" aria-hidden="true">
    <path d="M28 20a17 17 0 0 1 34 0c0 20-10 22-8 44H36c2-22-8-24-8-44z" fill="#a0623a" />
    <path d="M35 17a10 10 0 0 1 9-9" stroke="#e0a878" strokeWidth="5" fill="none" strokeLinecap="round" />
    <path d="M36 52h18v12H36z" fill="#7a4526" />
    <rect x="8" y="64" width="74" height="30" rx="5" fill="#2b2350" />
    <rect x="8" y="64" width="74" height="9" rx="4" fill="#53468c" />
    <rect x="12" y="94" width="66" height="10" rx="2" fill="#5a2fc0" />
  </svg>
);

export function Dossiers({ dossiers, surChoix, choisis = [], bloque = false }: { dossiers: readonly Dossier[]; surChoix?: ((id: number) => void) | undefined; choisis?: readonly number[]; bloque?: boolean }) {
  const n = dossiers.length;
  return (
    <ul className="dossiers" data-vote={surChoix ? true : undefined} style={{ '--cols': parRang(n) } as CSSProperties}>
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
              {d.reponse === undefined ? (
                d.fait ? (
                  <span className="depose">déposé</span>
                ) : (
                  <Signe s={d.signe} />
                )
              ) : d.reponse === null ? <em>sans réponse</em> : d.elu !== undefined ? (
                <span className="ecrit elu" style={ampleur(d.reponse)}>
                  <small>a choisi</small>
                  <span className="jeton" style={{ '--teinte': signe(d.elu).couleur } as CSSProperties}>
                    <Signe s={d.elu} />
                    <span>{d.reponse}</span>
                  </span>
                </span>
              ) : (
                <span className="ecrit" style={ampleur(d.reponse)}>
                  {typo(d.reponse)}
                </span>
              )}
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
                <span>Suspect</span>
              </span>
            )}
            {choisi && <Outil />}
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
          // Chaque coup de tampon secoue le dossier : une animation sur deux, pour qu'elle reparte.
          'data-coup': tampons.length ? tampons.length % 2 : undefined,
        };
        return (
          <li key={d.id} style={{ '--teinte': s.couleur, '--penche': `${PENCHE[i % 6]!}deg` } as CSSProperties}>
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
