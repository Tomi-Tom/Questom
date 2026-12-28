/**
 * La fiche de réglages. Les deux qui comptent sont toujours visibles ; les autres se déplient,
 * et leur résumé dit déjà ce qui est choisi. On peut commencer sans y toucher.
 */
import { MANCHES_POSSIBLES, imposteursMax, type Options } from '@questom/engine';
import { useEffect, useState, type ReactNode } from 'react';

import { typo } from '../lib/textes.js';
import { Case, Choix } from './Choix.js';

type Reserve = typeof import('@questom/engine/questions');

/** Les questions pèsent leur poids : elles n'arrivent que lorsqu'on en a besoin. */
export function useReserve(): Reserve | null {
  const [m, setM] = useState<Reserve | null>(null);
  useEffect(() => {
    let la = true;
    void import('@questom/engine/questions').then((x) => la && setM(x));
    return () => {
      la = false;
    };
  }, []);
  return m;
}

const minutes = (s: number): string => (s === 0 ? 'libre' : `${s / 60} min`);

export function Reglages({ options: o, surOptions, joueurs, surQuestions, lecture = false }: { options: Options; surOptions: (o: Options) => void; joueurs: number; surQuestions: () => void; lecture?: boolean }) {
  const mettre = (p: Partial<Options>) => surOptions({ ...o, ...p });
  const max = imposteursMax(Math.max(3, joueurs));
  const nbs = Array.from({ length: Math.max(max, typeof o.imposteurs === 'number' ? o.imposteurs : 1) }, (_, i) => i + 1);
  const m = useReserve();
  const c = { bloque: lecture };
  const piquant = m !== null && o.familles.includes(m.PIQUANT);
  const sources = { melange: 'écrites et réserve', ecrites: 'écrites à la main', reserve: 'tirées de la réserve' }[o.source];
  return (
    <div className="reglages papier listing">
      <h2>Réglages</h2>
      <Choix
        {...c}
        titre="Imposteurs"
        valeur={o.imposteurs}
        surChoix={(imposteurs) => mettre({ imposteurs })}
        choix={[...nbs.map((v) => ({ v: v as number | 'surprise', nom: String(v), lu: `${v} imposteur${v > 1 ? 's' : ''}` })), { v: 'surprise' as const, nom: 'surprise' }]}
        aide={
          o.imposteurs === 'surprise'
            ? max === 1
              ? o.zero
                ? 'Un, ou personne. On l’apprend à la fin.'
                : 'À partir de 5, il peut y en avoir plusieurs.'
              : `De ${o.zero ? 0 : 1} à ${max}. On l’apprend à la fin.`
            : max === 1
              ? 'À partir de 5, il peut y en avoir plusieurs.'
              : typeof o.imposteurs === 'number' && o.imposteurs > max
                ? `À ${joueurs}, il n’y en aura que ${max}.`
                : undefined
        }
      />
      {o.imposteurs === 'surprise' && <Case titre="Parfois, il n’y en a pas" aide="Tout le monde a la même question, et tout le monde se méfie." valeur={o.zero} bloque={lecture} surChoix={(zero) => mettre({ zero })} />}
      <Choix {...c} titre="Manches" valeur={o.manches} surChoix={(manches) => mettre({ manches })} choix={MANCHES_POSSIBLES.map((v) => ({ v: v as number, nom: v === 0 ? 'sans fin' : String(v), lu: v === 0 ? 'sans fin' : `${v} manche${v > 1 ? 's' : ''}` }))} />

      <Groupe titre="Les questions" resume={`${sources}${piquant ? ', piquantes comprises' : ''}`}>
        <Choix
          {...c}
          titre="D’où elles viennent"
          valeur={o.source}
          surChoix={(source) => mettre({ source })}
          choix={[
            { v: 'melange' as Options['source'], nom: 'un peu des deux' },
            { v: 'ecrites' as const, nom: 'écrites à la main' },
            { v: 'reserve' as const, nom: 'de la réserve' },
          ]}
          aide={o.source === 'reserve' ? 'Deux mots voisins glissés dans la même phrase : le hérisson pour vous, le porc-épic pour l’autre.' : o.source === 'ecrites' ? 'Celles qu’on a écrites une par une.' : 'Une fois sur deux, deux mots voisins glissés dans la même phrase.'}
        />
        <button type="button" className="lien" onClick={surQuestions}>
          {lecture ? 'Voir les questions' : 'Choisir les questions'}
        </button>
      </Groupe>

      <Groupe titre="Le temps" resume={`${o.tempsReponse ? `${o.tempsReponse} s pour répondre` : 'libre pour répondre'}, ${o.tempsDebat ? `${minutes(o.tempsDebat)} pour discuter` : 'libre pour discuter'}`}>
        <Choix {...c} titre="Pour répondre" valeur={o.tempsReponse} surChoix={(tempsReponse) => mettre({ tempsReponse })} choix={([0, 30, 60, 90] as const).map((v) => ({ v: v as Options['tempsReponse'], nom: v ? `${v} s` : 'libre', lu: v ? `${v} secondes` : 'sans limite' }))} />
        <Choix {...c} titre="Pour discuter" valeur={o.tempsDebat} surChoix={(tempsDebat) => mettre({ tempsDebat })} choix={([0, 60, 120, 180, 300] as const).map((v) => ({ v: v as Options['tempsDebat'], nom: minutes(v), lu: v ? `${v / 60} minutes` : 'sans limite' }))} />
      </Groupe>

      <Groupe titre="La discussion" resume={o.commune === 'avant' ? 'question montrée avant' : `question montrée après${o.derniereChance ? ', dernière chance' : ''}`}>
        <Choix
          {...c}
          titre="La vraie question s’affiche"
          valeur={o.commune}
          surChoix={(commune) => mettre({ commune })}
          choix={[
            { v: 'avant' as Options['commune'], nom: 'avant de discuter' },
            { v: 'apres' as const, nom: 'après le vote' },
          ]}
          aide={o.commune === 'avant' ? 'L’imposteur découvre tout, et doit se justifier.' : 'Plus dur : personne ne sait s’il est l’imposteur, même pendant le vote.'}
        />
        {o.commune === 'apres' && <Case titre="Dernière chance" aide="Démasqué, l’imposteur marque 2 points s’il devine la question de la table." valeur={o.derniereChance} bloque={lecture} surChoix={(derniereChance) => mettre({ derniereChance })} />}
      </Groupe>

      <Groupe titre="Le vote" resume={`${o.vote === 'secret' ? 'secret' : 'à tampon levé'}, ${o.egalite === 'revote' ? 'on revote si égalité' : 'égalité, personne'}`}>
        <Choix
          {...c}
          titre="Comment"
          valeur={o.vote}
          surChoix={(vote) => mettre({ vote })}
          choix={[
            { v: 'secret' as Options['vote'], nom: 'secret' },
            { v: 'ouvert' as const, nom: 'à tampon levé' },
          ]}
          aide={o.vote === 'ouvert' ? 'On voit tomber les tampons, et qui les pose.' : undefined}
        />
        <Choix
          {...c}
          titre="En cas d’égalité"
          valeur={o.egalite}
          surChoix={(egalite) => mettre({ egalite })}
          choix={[
            { v: 'revote' as Options['egalite'], nom: 'on revote' },
            { v: 'personne' as const, nom: 'personne' },
          ]}
        />
      </Groupe>
    </div>
  );
}

function Groupe({ titre, resume, children }: { titre: string; resume: string; children: ReactNode }) {
  return (
    <details className="groupe">
      <summary>
        <strong>{titre}</strong>
        <span>{typo(resume)}</span>
      </summary>
      <div className="groupe-dedans">{children}</div>
    </details>
  );
}
