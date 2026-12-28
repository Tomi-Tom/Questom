/** La fermeture du guichet : le classement, et les questions de la partie, les deux versions côte à côte. */
import { BoutonSon, LienArcade } from '@tombp/arcade';
import { morceaux, type VuePartie } from '@questom/engine';
import type { CSSProperties, ReactNode } from 'react';

import { Bouton } from '../composants/Bouton.js';
import { Decor } from '../composants/Decor.js';
import { Signe } from '../composants/Signe.js';
import { lireArchives, type Archive } from '../lib/memoire.js';
import { signe } from '../lib/signes.js';
import { liste, typo } from '../lib/textes.js';

export function Fin({ vue, moi, surRejouer, surSalle, surSortir, attente, bandeau }: { vue: VuePartie; moi: number | null; surRejouer: (() => void) | null; surSalle: (() => void) | null; surSortir: () => void; attente?: string; bandeau?: ReactNode }) {
  const archives = lireArchives();
  const rang = vue.joueurs.filter((j) => !j.parti).sort((a, b) => b.points - a.points);
  const [haut, bas] = [rang[0]?.points ?? 0, rang.at(-1)?.points ?? 0];
  const gagnants = rang.filter((j) => j.points === haut);
  const tuGagnes = gagnants.length === 1 && gagnants[0]!.id === moi;
  const titre = haut === bas ? 'Égalité parfaite' : tuGagnes ? 'Tu gagnes !' : gagnants.length > 3 ? `${gagnants.length} gagnants !` : `${liste(gagnants.map((j) => j.nom))} ${gagnants.length > 1 ? 'gagnent' : 'gagne'} !`;
  return (
    <div className="ecran fin">
      <Decor />
      <header className="barre-simple">
        <LienArcade id="TBP-016" />
        <BoutonSon />
      </header>
      {bandeau}
      <main>
        <section className="classement papier listing" data-long={rang.length > 7 || undefined}>
          <h1>{typo(titre)}</h1>
          <ol>
            {rang.map((j) => (
              <li key={j.id} data-premier={(j.points === haut && haut !== bas) || undefined} style={{ '--teinte': signe(j.signe).couleur } as CSSProperties}>
                <Signe s={j.signe} />
                <span className="nom">{j.nom}</span>
                <strong>
                  {j.points} <small>point{j.points > 1 ? 's' : ''}</small>
                </strong>
              </li>
            ))}
          </ol>
          {haut !== bas && (
            <span className="verdict" aria-hidden="true">
              Dossier clos
            </span>
          )}
        </section>
        {archives.length > 0 && (
          <section className="archives" aria-label="Les questions de la partie">
            <h2>Les questions de la partie</h2>
            <ol>
              {archives.map((a) => (
                <li key={a.manche}>
                  <DeuxVersions a={a} />
                </li>
              ))}
            </ol>
          </section>
        )}
        <div className="depart">
          {surRejouer ? <Bouton onClick={surRejouer}>Rejouer ensemble</Bouton> : <p className="attente-hote">{typo(attente ?? '')}</p>}
          <div className="deux">
            {surSalle && (
              <Bouton genre="etiquette" onClick={surSalle}>
                Changer les réglages
              </Bouton>
            )}
            <Bouton genre="etiquette" onClick={surSortir}>
              Quitter
            </Bouton>
          </div>
        </div>
      </main>
    </div>
  );
}

/** « Que manges-tu [au petit-déjeuner] [en cachette] ? » : ce que la table a eu, puis l'imposteur. */
function DeuxVersions({ a }: { a: Archive }) {
  const { bilan, noms } = a;
  return (
    <p className="deux-versions">
      {morceaux(bilan.modele, bilan.cote).map((m, i) =>
        m.autre === null ? (
          <span key={i}>{typo(m.texte)}</span>
        ) : (
          <span key={i}>
            <mark className="vert">{typo(m.texte)}</mark>
            {bilan.imposteurs.length > 0 && <mark className="rose">{typo(m.autre)}</mark>}
          </span>
        ),
      )}
      <small>{typo(bilan.imposteurs.length === 0 ? 'Personne n’avait l’autre.' : `${noms} avai${bilan.imposteurs.length > 1 ? 'en' : ''}t l’autre.`)}</small>
    </p>
  );
}
