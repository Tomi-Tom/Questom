/** Ouvrir la partie sur un seul appareil : un dossier par personne, et les réglages. */
import { ErreurQuestom, JOUEURS_MAX, JOUEURS_MIN, NOM_MAX, cleNom, type Options } from '@questom/engine';
import { useRef, useState, type CSSProperties, type FormEvent } from 'react';

import { Bouton } from '../composants/Bouton.js';
import { Cadre } from '../composants/Cadre.js';
import { Questions } from '../composants/Questions.js';
import { Reglages } from '../composants/Reglages.js';
import { Signe } from '../composants/Signe.js';
import { useForme } from '../lib/ecran.js';
import { useRetour } from '../lib/retour.js';
import { ecrireConvives, ecrireOptions, lireConvives, lireOptions, type Convive } from '../lib/memoire.js';
import { SIGNES } from '../lib/signes.js';
import { pluriel, typo } from '../lib/textes.js';

const libre = (l: readonly Convive[], depuis = 0): number => {
  for (let k = 0; k < SIGNES.length; k++) {
    const s = (depuis + k) % SIGNES.length;
    if (!l.some((c) => c.signe === s)) return s;
  }
  return depuis;
};

export function Preparer({ surJouer, surRetour }: { surJouer: (l: Convive[], o: Options) => Promise<void>; surRetour: () => void }) {
  const [convives, setConvives] = useState<Convive[]>(() => {
    const l = lireConvives();
    while (l.length < JOUEURS_MIN) l.push({ nom: '', signe: libre(l) });
    return l;
  });
  const [options, setOptions] = useState(lireOptions);
  const [questions, setQuestions] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  const grand = useForme() === 'table';
  const liste = useRef<HTMLOListElement>(null);
  useRetour(surRetour);
  const regler = (o: Options) => {
    setOptions(o);
    ecrireOptions(o);
  };
  const changer = (i: number, p: Partial<Convive>) => {
    setErreur(null);
    setConvives((l) => l.map((c, k) => (k === i ? { ...c, ...p } : c)));
  };
  const vers = (i: number) => window.setTimeout(() => liste.current?.querySelectorAll('input')[i]?.focus(), 0);
  const ajouter = () => {
    setConvives((l) => (l.length < JOUEURS_MAX ? [...l, { nom: '', signe: libre(l) }] : l));
    vers(convives.length);
  };
  const presents = convives.filter((c) => c.nom.trim() !== '');
  const jouer = async (e?: FormEvent) => {
    e?.preventDefault();
    const cles = presents.map((c) => cleNom(c.nom));
    const double = cles.findIndex((c, i) => cles.indexOf(c) !== i);
    if (presents.length < JOUEURS_MIN) return setErreur(`Il faut être au moins ${JOUEURS_MIN} : il manque ${pluriel(JOUEURS_MIN - presents.length, 'prénom')}.`);
    if (double >= 0) return setErreur(`Deux « ${presents[double]!.nom.trim()} » à la table : change un des deux prénoms.`);
    setErreur(null);
    setOccupe(true);
    ecrireConvives(presents);
    try {
      await surJouer(presents, options);
    } catch (x) {
      setOccupe(false);
      setErreur(x instanceof ErreurQuestom ? x.message : 'Les questions ne sont pas arrivées. Vérifie ta connexion et réessaie.');
    }
  };
  return (
    <Cadre className="salle" surRetour={surRetour}>
      <main>
        <form className="registre" onSubmit={(e) => void jouer(e)}>
          <div className="registre-tete">
            <h1>{typo('Qui joue ?')}</h1>
            <p className="aide">Dans l’ordre où vous êtes assis. {grand ? 'Clique sur' : 'Touche'} un signe pour en changer.</p>
          </div>
          <ol ref={liste} data-n={convives.length}>
            {convives.map((c, i) => (
              <li key={i} style={{ '--teinte': SIGNES[c.signe]!.couleur } as CSSProperties}>
                <button type="button" className="pot" onClick={() => changer(i, { signe: libre(convives, c.signe + 1) })} aria-label={`Signe ${SIGNES[c.signe]!.nom}. En changer.`}>
                  <Signe s={c.signe} />
                </button>
                <input
                  value={c.nom}
                  maxLength={NOM_MAX}
                  aria-label={`Prénom ${i + 1}`}
                  placeholder={`Prénom ${i + 1}`}
                  autoComplete="off"
                  autoCapitalize="words"
                  spellCheck={false}
                  enterKeyHint="next"
                  onChange={(e) => changer(i, { nom: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' || c.nom.trim() === '') return;
                    e.preventDefault();
                    if (i + 1 < convives.length) vers(i + 1);
                    else ajouter();
                  }}
                />
                {convives.length > JOUEURS_MIN && (
                  <button type="button" className="oter" aria-label={`Retirer ${c.nom || `le prénom ${i + 1}`}`} onClick={() => setConvives((l) => l.filter((_, k) => k !== i))}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                )}
              </li>
            ))}
            {grand &&
              Array.from({ length: JOUEURS_MAX - convives.length }, (_, i) => (
                <li key={`vide${i}`} className="vide">
                  <button type="button" onClick={ajouter} aria-label="Ajouter quelqu’un">
                    <span aria-hidden="true">+</span>
                  </button>
                </li>
              ))}
          </ol>
          {!grand && convives.length < JOUEURS_MAX && (
            <button type="button" className="lien" onClick={ajouter}>
              Ajouter quelqu’un
            </button>
          )}
        </form>
        <Reglages options={options} surOptions={regler} joueurs={Math.max(presents.length, JOUEURS_MIN)} surQuestions={() => setQuestions(true)} />
        <div className="depart">
          {erreur && (
            <p className="erreur" role="alert">
              {typo(erreur)}
            </p>
          )}
          <Bouton onClick={() => void jouer()} disabled={occupe}>
            Distribuer les formulaires
          </Bouton>
        </div>
      </main>
      {questions && <Questions options={options} surOptions={regler} surFermer={() => setQuestions(false)} />}
    </Cadre>
  );
}
