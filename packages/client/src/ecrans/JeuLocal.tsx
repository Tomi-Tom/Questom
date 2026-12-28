/**
 * Un seul appareil qu'on se passe. Aucun serveur : la partie vit ici, rangée après chaque
 * geste. L'écran montre toujours la vue de la personne qui tient l'appareil, et jamais sa
 * question avant qu'elle ait dit que c'était bien elle.
 */
import { ErreurQuestom, attendus, changerQuestion, forcer, jouer, mancheSuivante, nouvellePartie, terminer, vuePour, type Action, type Options, type Partie, type Question } from '@questom/engine';
import { useCallback, useMemo, useState } from 'react';

import { Menu } from '../composants/Menu.js';
import { Regles } from '../composants/Regles.js';
import { Table } from '../composants/Table.js';
import { ecrirePartie, ecrireSortis, lireSortis, type Convive } from '../lib/memoire.js';
import { useRetour } from '../lib/retour.js';
import { Fin } from './Fin.js';
import { Preparer } from './Preparer.js';

const graine = (): number => crypto.getRandomValues(new Uint32Array(1))[0]!;
async function tirer(o: Options): Promise<Question> {
  const m = await import('@questom/engine/questions');
  const biblio = m.veutBibliotheque(o) ? (await import('@questom/engine/bibliotheque')).BIBLIOTHEQUE : undefined;
  return m.tirerQuestion(o, lireSortis(), graine(), biblio);
}
const PANNE = 'Les questions ne sont pas arrivées. Vérifie ta connexion et réessaie.';

async function ouvrir(l: readonly { nom: string; signe: number }[], o: Options): Promise<Partie> {
  return nouvellePartie(l.map((c, id) => ({ id, nom: c.nom, signe: c.signe })), o, await tirer(o), graine(), lireSortis());
}

export function JeuLocal({ reprise, surAccueil }: { reprise: Partie | null; surAccueil: () => void }) {
  const [partie, setPartie] = useState<Partie | null>(reprise);
  const ranger = useCallback((p: Partie | null) => {
    setPartie(p);
    ecrirePartie(p && p.phase !== 'fin' ? p : null);
    if (p) ecrireSortis(p.sortis);
  }, []);
  if (!partie) return <Preparer surRetour={surAccueil} surJouer={async (l: Convive[], o) => ranger(await ouvrir(l, o))} />;
  if (partie.phase === 'fin')
    return (
      <Fin
        vue={vuePour(partie, null)}
        moi={null}
        surRejouer={() => void ouvrir(partie.joueurs.filter((j) => !j.parti), partie.options).then(ranger)}
        surSalle={() => ranger(null)}
        surSortir={() => {
          ranger(null);
          surAccueil();
        }}
      />
    );
  return <EnCours partie={partie} ranger={ranger} surAccueil={surAccueil} />;
}

function EnCours({ partie, ranger, surAccueil }: { partie: Partie; ranger: (p: Partie | null) => void; surAccueil: () => void }) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [menu, setMenu] = useState<'menu' | 'regles' | null>(null);
  useRetour(() => setMenu('menu'));
  /** Celui qui tient l'appareil. */
  const porteur = attendus(partie)[0] ?? partie.joueurs.find((j) => !j.parti)!.id;
  const vue = useMemo(() => vuePour(partie, porteur), [partie, porteur]);
  const essayer = useCallback(
    (f: () => Partie) => {
      try {
        ranger(f());
        setErreur(null);
      } catch (e) {
        if (!(e instanceof ErreurQuestom)) throw e;
        setErreur(e.message);
      }
    },
    [ranger],
  );
  const avecQuestion = (f: (q: Question) => Partie) =>
    void tirer(partie.options)
      .then((q) => essayer(() => f(q)))
      .catch(() => setErreur(PANNE));
  return (
    <>
      <Table
        vue={vue}
        partage
        jouer={(a: Action) => essayer(() => jouer(partie, porteur, a))}
        hote
        surSuite={() => (vue.derniere ? ranger(terminer(partie)) : avecQuestion((q) => mancheSuivante(partie, q)))}
        surFinir={() => ranger(terminer(partie))}
        surTemps={() => essayer(() => (partie.phase === 'lecture' ? jouer(partie, porteur, { t: 'scruter' }) : forcer(partie, porteur)))}
        erreur={erreur}
        surMenu={() => setMenu('menu')}
      />
      {menu === 'menu' && (
        <Menu
          surFermer={() => setMenu(null)}
          surRegles={() => setMenu('regles')}
          surChanger={partie.phase === 'bilan' ? null : () => avecQuestion((q) => changerQuestion(partie, q))}
          sorties={[
            { nom: 'Revenir à l’accueil', aide: 'La partie reste ici, tu pourras la reprendre.', faire: surAccueil },
            {
              nom: 'Arrêter la partie',
              confirmer: 'Oui, tout jeter',
              aide: 'La partie est perdue.',
              faire: () => {
                ranger(null);
                surAccueil();
              },
            },
          ]}
        />
      )}
      {menu === 'regles' && <Regles surFermer={() => setMenu('menu')} />}
    </>
  );
}
