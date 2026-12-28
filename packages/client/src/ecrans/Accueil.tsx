/**
 * L'accueil : le guichet lui-même. Au milieu, deux formulaires glissent l'un sur l'autre : on
 * comprend le jeu avant d'avoir lu une règle.
 */
import { LienArcade } from '@tombp/arcade';
import { morceaux } from '@questom/engine';
import { useEffect, useState } from 'react';

import { Bouton } from '../composants/Bouton.js';
import { Cadre } from '../composants/Cadre.js';
import { Formulaire, QuestionACase } from '../composants/Formulaire.js';
import { Porte, type Entree } from '../composants/Porte.js';
import { mouvementReduit, useForme } from '../lib/ecran.js';

export interface Reprise {
  titre: string;
  detail: string;
  reprendre: () => void;
}

/** Des exemples qui ne sont dans aucune famille : rien n'est gâché. */
const EXEMPLES: readonly { modele: string; reponses: readonly [string, string] }[] = [
  { modele: 'Que caches-tu [sous ton lit|à la douane] ?', reponses: ['des chaussettes', 'du saucisson'] },
  { modele: 'Un cadeau pour [ta grand-mère|ton pire ennemi]', reponses: ['un gilet', 'un hérisson'] },
  { modele: 'Combien de [cafés|siestes] par jour ?', reponses: ['deux', 'neuf'] },
];

function Demonstration() {
  const [{ i, ecarte }, setOu] = useState({ i: 0, ecarte: mouvementReduit() });
  useEffect(() => {
    if (mouvementReduit()) return;
    const t = window.setTimeout(() => setOu((o) => (o.ecarte ? { i: (o.i + 1) % EXEMPLES.length, ecarte: false } : { i: o.i, ecarte: true })), ecarte ? 4200 : 1900);
    return () => window.clearTimeout(t);
  }, [i, ecarte]);
  const e = EXEMPLES[i]!;
  return (
    <div className="demonstration" aria-hidden="true">
      <div className="comparaison" data-temps={ecarte ? 3 : 1} key={i}>
        <Formulaire papier="vert" entete={<span>Pour tout le monde</span>}>
          <QuestionACase morceaux={morceaux(e.modele, 0)} />
          <p className="ecrit">{e.reponses[0]}</p>
        </Formulaire>
        <Formulaire papier="rose" entete={<span>Pour une seule personne</span>}>
          <QuestionACase morceaux={morceaux(e.modele, 1)} />
          <p className="ecrit">{e.reponses[1]}</p>
        </Formulaire>
      </div>
    </div>
  );
}

export function Accueil({ reprises, surLocal, surEnLigne, surRegles, surQuestions }: { reprises: Reprise[]; surLocal: () => void; surEnLigne: (e: Entree | null) => void; surRegles: () => void; surQuestions: () => void }) {
  const table = useForme() === 'table';
  return (
    <Cadre className="accueil" gauche={<LienArcade id="TBP-016" />}>
      <main>
        <div className="titre">
          <h1 aria-label="Questom">
            <span aria-hidden="true">Questom</span>
          </h1>
          <p>Tout le monde répond à la même question. Sauf une personne, qui ne le sait pas.</p>
        </div>
        <Demonstration />
        <div className="portes">
          {reprises.map((r) => (
            <button key={r.titre} type="button" className="reprise" onClick={r.reprendre}>
              <strong>{r.titre}</strong>
              <span>{r.detail}</span>
            </button>
          ))}
          <div className="porte-local">
            {table && <h2>Un seul appareil</h2>}
            {table && <p>On se le passe, de 3 à 12.</p>}
            <Bouton onClick={surLocal}>{table ? 'Ouvrir les dossiers' : 'Sur un seul appareil'}</Bouton>
          </div>
          {table ? (
            <div className="porte-ligne">
              <h2>Chacun le sien</h2>
              <Porte surEntrer={surEnLigne} />
            </div>
          ) : (
            <Bouton onClick={() => surEnLigne(null)}>Chacun son appareil</Bouton>
          )}
          <nav className="liens">
            <button type="button" className="lien" onClick={surRegles}>
              Comment on joue
            </button>
            <button type="button" className="lien" onClick={surQuestions}>
              Les questions
            </button>
          </nav>
        </div>
      </main>
    </Cadre>
  );
}
