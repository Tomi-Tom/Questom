/** Avant de commencer : le code affiché en grand, les dossiers déjà ouverts, et les réglages. */
import { JOUEURS_MAX, JOUEURS_MIN } from '@questom/engine';
import type { MessageClient, VueSalon } from '@questom/server/protocole';
import { useState, type CSSProperties, type ReactNode } from 'react';

import { Bouton } from '../composants/Bouton.js';
import { Cadre } from '../composants/Cadre.js';
import { Questions } from '../composants/Questions.js';
import { Reglages } from '../composants/Reglages.js';
import { Signe } from '../composants/Signe.js';
import { useForme } from '../lib/ecran.js';
import { ecrireOptions } from '../lib/memoire.js';
import { SIGNES } from '../lib/signes.js';
import { copier, nomDe, partager, typo } from '../lib/textes.js';
import { lienInvitation } from './adresse.js';

export function Invitation({ code }: { code: string }) {
  const [note, setNote] = useState<string | null>(null);
  const table = useForme() === 'table';
  const lien = lienInvitation(code);
  const inviter = async () => {
    if (table) {
      setNote((await copier(lien)) ? 'Lien copié, tu n’as plus qu’à le coller.' : lien);
      return;
    }
    const r = await partager('Viens répondre avec nous sur Questom.', lien);
    setNote(r === 'copie' ? 'Lien copié, tu n’as plus qu’à le coller.' : r === 'rien' ? lien : null);
  };
  return (
    <div className="invitation">
      <p className="code" aria-label={`Code de la table : ${[...code].join(' ')}`}>
        {[...code].map((l, i) => (
          <span key={i}>
            {l}
          </span>
        ))}
      </p>
      <Bouton genre="etiquette" onClick={() => void inviter()}>
        {table ? 'Copier le lien' : 'Envoyer le lien'}
      </Bouton>
      {note && (
        <p className="aide" role="status">
          {note}
        </p>
      )}
    </div>
  );
}

export function Assis({ vue, envoyer, vides = false }: { vue: VueSalon; envoyer: (m: MessageClient) => void; vides?: boolean }) {
  const grand = useForme() === 'table';
  const hote = vue.moi === vue.hote;
  return (
    <ul className="assis">
      {vue.membres.map((m) => (
        <li key={m.id} className={m.connecte ? '' : 'absent'} style={{ '--teinte': SIGNES[m.signe]!.couleur } as CSSProperties}>
          <Signe s={m.signe} />
          <span className="nom">
            {m.nom}
            <small>{!m.connecte ? 'absent' : m.id === vue.moi ? 'toi' : m.id === vue.hote ? 'tient la table' : ''}</small>
          </span>
          {hote && m.id !== vue.moi && (
            <button type="button" className="oter" aria-label={`Retirer ${m.nom}`} onClick={() => envoyer({ t: 'expulser', id: m.id })}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </li>
      ))}
      {vides && grand && Array.from({ length: JOUEURS_MAX - vue.membres.length }, (_, i) => <li key={`vide${i}`} className="vide" aria-hidden="true" />)}
    </ul>
  );
}

export function Salle({ vue, envoyer, erreur, bandeau, surPartir }: { vue: VueSalon; envoyer: (m: MessageClient) => void; erreur: string | null; bandeau: ReactNode; surPartir: () => void }) {
  const [questions, setQuestions] = useState(false);
  const hote = vue.moi === vue.hote;
  const la = vue.membres.filter((m) => m.connecte).length;
  const manque = JOUEURS_MIN - la;
  const regler = (options: VueSalon['options']) => {
    ecrireOptions(options);
    envoyer({ t: 'options', options });
  };
  const monSigne = vue.membres.find((m) => m.id === vue.moi)?.signe;
  const nomHote = vue.membres.find((m) => m.id === vue.hote)?.nom ?? '…';
  return (
    <Cadre className="salle en-ligne" surRetour={surPartir} retour="Quitter">
      {bandeau}
      <main>
        <section className="registre">
          <div className="registre-tete">
            <h1>Le guichet est ouvert</h1>
            <Invitation code={vue.code} />
          </div>
          <Assis vue={vue} envoyer={envoyer} vides />
          {vue.membres.length < JOUEURS_MAX && <p className="aide places">{typo(manque > 0 ? `Encore ${manque} ${manque > 1 ? 'personnes' : 'personne'} et on peut jouer. La table a ${JOUEURS_MAX} places.` : `On peut jouer, ou attendre du monde : ${JOUEURS_MAX} places.`)}</p>}
          <fieldset className="pots">
            <legend>Ton signe</legend>
            {SIGNES.map((s, i) => {
              const pris = vue.membres.some((m) => m.signe === i && m.id !== vue.moi);
              return (
                <button key={s.nom} type="button" className="pot" style={{ '--teinte': s.couleur } as CSSProperties} aria-pressed={i === monSigne} disabled={pris} aria-label={`${s.nom}${pris ? ', pris' : ''}`} onClick={() => envoyer({ t: 'signe', signe: i })}>
                  <Signe s={i} />
                </button>
              );
            })}
          </fieldset>
        </section>
        <Reglages options={vue.options} surOptions={regler} joueurs={Math.max(JOUEURS_MIN, la)} surQuestions={() => setQuestions(true)} lecture={!hote} />
        <div className="depart">
          {erreur && (
            <p className="erreur" role="alert">
              {typo(erreur)}
            </p>
          )}
          {hote ? (
            <Bouton disabled={manque > 0} onClick={() => envoyer({ t: 'commencer' })}>
              Distribuer les formulaires
            </Bouton>
          ) : (
            <p className="attente-hote">{typo(`${nomHote} lance la partie quand tout le monde est là.`)}</p>
          )}
        </div>
      </main>
      {questions && <Questions options={vue.options} surOptions={hote ? regler : undefined} surFermer={() => setQuestions(false)} />}
    </Cadre>
  );
}

export const nomHoteDe = (vue: VueSalon): string => vue.membres.find((m) => m.id === vue.hote)?.nom ?? (vue.partie ? nomDe(vue.partie, vue.hote) : '…');
