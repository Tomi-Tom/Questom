/**
 * Le guichet, le même sur un seul appareil et en ligne : le formulaire au milieu, les dossiers
 * autour, le ticket à prendre en bas. Chaque étape change ce qu'on fait, jamais l'endroit où on
 * le fait. Rien, sur cet écran, ne distingue l'imposteur des autres avant la comparaison.
 */
import { BoutonSon } from '@tombp/arcade';
import { TENTATIVE_MAX, combienDesigner, type Action, type Joueur, type Scrutin, type Valeur, type VuePartie } from '@questom/engine';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

import { mouvementReduit, useClavier, useEcranAllume, useForme, vibrer } from '../lib/ecran.js';
import { useMaintien } from '../lib/maintien.js';
import { archiver } from '../lib/memoire.js';
import { useRaccourcis, useToucheMaintenue } from '../lib/raccourcis.js';
import { useDepouillement } from '../lib/scene.js';
import { signe } from '../lib/signes.js';
import { sons } from '../lib/sons.js';
import { direReponse, liste, nomDe, nomsDe, typo } from '../lib/textes.js';
import { Bouton } from './Bouton.js';
import { Comparaison, useComparaison } from './Comparaison.js';
import { Comptoir } from './Decor.js';
import { Dossiers, type Dossier } from './Dossiers.js';
import { Feuillet } from './Feuillet.js';
import { Feuille, Formulaire, Question } from './Formulaire.js';
import { Lieu } from './Lieu.js';
import { Reponse, remplie } from './Reponse.js';
import { Signe } from './Signe.js';

export interface TableProps {
  vue: VuePartie;
  /** On se passe un seul appareil. */
  partage: boolean;
  jouer: (a: Action) => void;
  /** Mène la table : c'est lui qui lance la suite. */
  hote: boolean;
  nomHote?: string;
  surSuite: () => void;
  surFinir: () => void;
  /** Le temps est écoulé, sur un seul appareil. */
  surTemps?: () => void;
  absents?: readonly number[];
  /** L'instant où le temps s'arrête (en ligne). */
  echeance?: number | null;
  surPasser?: (() => void) | null;
  bandeau?: ReactNode;
  erreur?: ReactNode;
  bloque?: boolean;
  surMenu: () => void;
}

export function Table(props: TableProps) {
  const { vue, partage, jouer, hote, bloque = false } = props;
  const moi = vue.moi?.id ?? null;
  const forme = useForme();
  const clavier = useClavier();
  useEcranAllume();
  const nom = (id: number) => nomDe(vue, id);

  // ─── Le dépouillement se joue ici, une fois, même si la partie a déjà avancé ───
  const [vus, setVus] = useState({ tirage: vue.tirage, n: vue.scrutins.length });
  const dejaVus = vus.tirage === vue.tirage ? vus.n : 0;
  const scrutin: Scrutin | null = vue.scrutins[dejaVus] ?? null;
  const scene = useDepouillement(scrutin, `${vue.tirage}-${dejaVus}`);
  const phase = scrutin ? 'depouillement' : vue.phase === 'fin' ? 'bilan' : vue.phase;
  const etape = `${vue.tirage}|${phase}|${vue.commune !== null}|${vue.scrutins.length}|${partage ? moi : ''}`;

  // ─── On se passe l'appareil : rien ne s'affiche avant que la bonne personne l'ait ───
  const [pris, setPris] = useState('');
  const aGarder = partage && moi !== null && (phase === 'reponse' || (phase === 'vote' && vue.options.vote === 'secret'));
  const garde = aGarder && pris !== etape;

  // ─── Ma réponse, tant qu'elle n'est pas déposée ───
  const [brouillon, setBrouillon] = useState<{ de: string; v: Valeur }>({ de: '', v: null });
  const cleReponse = `${vue.tirage}|${moi}`;
  const valeur = brouillon.de === cleReponse ? brouillon.v : null;
  const [corrige, setCorrige] = useState('');
  const deposee = phase === 'reponse' && vue.moi?.reponse !== undefined;
  const remplit = phase === 'reponse' && moi !== null && !garde && (!deposee || corrige === cleReponse);
  const champ = useRef<HTMLInputElement>(null);
  const envol = useRef<HTMLSpanElement>(null);
  const deposer = () => {
    if (!remplit || bloque || !remplie(valeur)) return;
    sons.deposer();
    glisser(envol.current);
    setCorrige('');
    jouer({ t: 'repondre', valeur });
  };

  const [choix, setChoix] = useState<{ de: string; ids: number[] }>({ de: '', ids: [] });
  const choisis = choix.de === etape ? choix.ids : [];
  const [recompte, setRecompte] = useState(false);

  // Mon tour arrive, sur mon propre appareil : on appelle mon numéro.
  const annonce = useRef('');
  const aFaire = !partage && moi !== null && ((phase === 'reponse' && !deposee) || (phase === 'vote' && vue.attendus.includes(moi)));
  useEffect(() => {
    if (!aFaire || annonce.current === etape) return;
    annonce.current = etape;
    sons.toi();
    vibrer([30, 50, 30]);
  }, [aFaire, etape]);
  useEffect(() => {
    if (vue.commune !== null && vue.phase === 'lecture') sons.papier();
  }, [vue.commune, vue.phase]);

  // L'appareil tourné, posé, ou l'application quittée : le formulaire se referme. Le brouillon attend.
  useEffect(() => {
    if (!partage || garde || phase !== 'reponse') return;
    const largeur = window.innerWidth;
    const fermer = () => setPris('');
    const surTaille = () => window.innerWidth !== largeur && fermer();
    const surVisible = () => document.hidden && fermer();
    window.addEventListener('pagehide', fermer);
    window.addEventListener('orientationchange', fermer);
    window.addEventListener('resize', surTaille);
    document.addEventListener('visibilitychange', surVisible);
    return () => {
      window.removeEventListener('pagehide', fermer);
      window.removeEventListener('orientationchange', fermer);
      window.removeEventListener('resize', surTaille);
      document.removeEventListener('visibilitychange', surVisible);
    };
  }, [partage, garde, phase, etape]);

  // ─── Le temps ───
  const discute = phase === 'lecture' && (vue.commune !== null || vue.options.commune === 'apres');
  const secondes = phase === 'reponse' ? vue.options.tempsReponse : discute ? vue.options.tempsDebat : 0;
  // Refermer et rouvrir son formulaire ne redonne pas de temps.
  const [depart, setDepart] = useState({ de: '', a: 0 });
  useEffect(() => {
    if (partage && discute) setDepart((d) => (d.de === etape ? d : { de: etape, a: Date.now() }));
  }, [partage, discute, etape]);
  const fin = secondes === 0 ? null : partage ? (garde || depart.de !== etape ? null : depart.a + secondes * 1000) : (props.echeance ?? null);
  const surLaFin = useRef(() => {});
  surLaFin.current = () => {
    // Ce qui est commencé part tout seul : on ne perd pas une réponse pour une seconde.
    if (remplit && remplie(valeur)) deposer();
    else if (partage) props.surTemps?.();
  };
  useEffect(() => {
    if (fin === null) return;
    const t = window.setTimeout(() => surLaFin.current(), Math.max(0, fin - Date.now()));
    return () => window.clearTimeout(t);
  }, [fin, etape]);

  const prendre = () => {
    // Le champ doit exister pendant le geste : c'est la condition pour que le clavier s'ouvre.
    flushSync(() => {
      setPris(etape);
      setDepart((d) => (d.de === etape ? d : { de: etape, a: Date.now() }));
    });
    champ.current?.focus();
  };
  // À l'ordinateur, le champ est prêt sans cliquer.
  useEffect(() => {
    if (remplit && clavier) champ.current?.focus();
  }, [remplit, clavier, etape]);

  // ─── Le vote ───
  const aDesigner = moi === null ? 0 : combienDesigner(vue.aDesigner, vue.candidats, moi);
  const libre = vue.aDesigner === 0;
  const peutVoter = phase === 'vote' && moi !== null && vue.attendus.includes(moi) && !garde;
  const votePret = libre ? choisis.length > 0 || vue.options.zero : choisis.length === aDesigner;
  const tamponner = (id: number) => {
    sons.tampon();
    vibrer(20);
    setChoix((c) => {
      const l = c.de === etape ? c.ids : [];
      const ids = l.includes(id) ? l.filter((x) => x !== id) : libre ? [...l, id] : aDesigner === 1 ? [id] : l.length < aDesigner ? [...l, id] : [...l.slice(1), id];
      return { de: etape, ids };
    });
  };
  const voter = () => {
    if (peutVoter && votePret && !bloque) jouer({ t: 'voter', pour: choisis });
  };

  // ─── La comparaison ───
  const { bilan } = vue;
  const temps = useComparaison(phase === 'bilan', `${vue.tirage}`, bilan?.imposteurs.length === 0);
  const revele = phase === 'bilan' && temps === 3;
  useEffect(() => {
    if (phase === 'bilan' && bilan) archiver({ manche: vue.manche, bilan, noms: nomsDe(vue, bilan.imposteurs) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, vue.tirage]);

  const continuer = () => {
    setRecompte(false);
    setVus({ tirage: vue.tirage, n: dejaVus + 1 });
  };
  const versVote = () => {
    sons.papier();
    jouer({ t: 'scruter' });
  };

  const maintien = useMaintien(sons.papier);
  const relit = !partage && moi !== null && ((phase === 'reponse' && !remplit) || phase === 'lecture');
  useToucheMaintenue(maintien, clavier && relit);

  let entree: (() => void) | null = null;
  if (garde) entree = prendre;
  else if (remplit) entree = remplie(valeur) ? deposer : null;
  else if (phase === 'lecture' && hote) entree = discute ? versVote : () => jouer({ t: 'montrer' });
  else if (peutVoter) entree = votePret ? voter : null;
  else if (phase === 'depouillement') entree = scene.fini ? continuer : null;
  else if (revele && hote) entree = props.surSuite;
  const chiffres = remplit && vue.forme === 'note' ? Object.fromEntries(Array.from({ length: 10 }, (_, n) => [String(n), () => setBrouillon({ de: cleReponse, v: n })])) : {};
  useRaccourcis(clavier && !bloque && !recompte, { Enter: entree, ...chiffres }, `${etape}${garde}${scene.fini}${temps}`);

  // ─── Les dossiers ───
  const votants = phase === 'depouillement' && scrutin ? scrutin.votes.flatMap((v) => v.pour.map((pour) => ({ de: v.de, pour }))).slice(0, scene.voix) : [];
  const derniers = phase === 'bilan' ? (vue.scrutins.at(-1)?.votes ?? []).flatMap((v) => v.pour.map((pour) => ({ de: v.de, pour }))) : [];
  const signeDe = (id: number) => vue.joueurs.find((j) => j.id === id)?.signe ?? 0;
  const montrePoints = phase === 'bilan' ? temps === 3 : vue.manche > 1 && phase !== 'depouillement';
  const dossiers: Dossier[] = vue.joueurs
    .filter((j) => !j.parti || vue.participants.includes(j.id))
    .map((j) => {
      const d: Dossier = { id: j.id, nom: j.nom, signe: j.signe, absent: j.parti || (props.absents ?? []).includes(j.id) };
      const joue = vue.participants.includes(j.id);
      if (!joue) d.note = 'à la prochaine';
      else if (d.absent) d.note = j.parti ? 'parti' : 'absent';
      else if (!partage && j.id === moi) d.note = 'toi';
      const r = vue.reponses.find((x) => x.joueur === j.id);
      if (r) d.reponse = direReponse(vue, r.valeur);
      if (r && vue.forme === 'personne' && r.valeur !== null) d.elu = signeDe(Number(r.valeur));
      if (montrePoints) d.points = j.points;
      if (phase === 'reponse' && joue) d.fait = !vue.attendus.includes(j.id);
      if (partage && (phase === 'reponse' || phase === 'vote')) d.tour = j.id === moi;
      if (phase === 'vote') {
        d.hors = peutVoter && (j.id === moi || !vue.candidats.includes(j.id));
        d.tampons = vue.bulletins.filter((b) => b.pour.includes(j.id)).map((b) => signeDe(b.de));
        if (!partage && joue && !d.absent && !vue.attendus.includes(j.id)) d.note = 'a voté';
      }
      if (scrutin) {
        d.tampons = votants.filter((v) => v.pour === j.id).map((v) => (v.de < 0 ? null : signeDe(v.de)));
        d.accuse = scene.accuse && (scrutin.accuses.length ? scrutin.accuses : scrutin.egalite).includes(j.id);
      }
      if (phase === 'chance') {
        d.tour = vue.attendus.includes(j.id);
        d.imposteur = vue.chances.some((c) => c.joueur === j.id);
      }
      if (phase === 'bilan') {
        d.tampons = derniers.filter((v) => v.pour === j.id).map((v) => (v.de < 0 ? null : signeDe(v.de)));
        if (temps >= 2) d.imposteur = bilan!.imposteurs.includes(j.id);
        if (temps === 3) d.gain = bilan!.points.find((x) => x.joueur === j.id)?.gain;
      }
      return d;
    });

  const dit = consigne(props, phase, { garde, remplit, deposee, peutVoter, aDesigner, libre, scrutin, scene, temps, discute });
  const rates = revele ? vue.chances.filter((c) => c.texte && !c.juste) : [];
  const joueurs = vue.joueurs.filter((j) => vue.participants.includes(j.id));
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (page.current) page.current.scrollTop = 0;
  }, [etape]);

  const relire = (
    <div className="relire">
      <button type="button" className="relire-prise" {...maintien.prise} aria-pressed={maintien.ouvert}>
        {maintien.ouvert ? 'Relâche pour cacher' : 'Maintiens pour relire ta question'}
      </button>
    </div>
  );

  // ─── Le formulaire, au milieu ───
  let centre: ReactNode;
  if (phase === 'bilan' && bilan) {
    centre = <Comparaison bilan={bilan} noms={nomsDe(vue, bilan.imposteurs)} temps={temps} verdict={verdictDe(vue)} />;
  } else if (garde && moi !== null) {
    centre = <Chemise joueur={vue.joueurs.find((j) => j.id === moi)!} mot={phase === 'vote' ? 'Vote secret' : 'Formulaire à remplir'} />;
  } else if (remplit) {
    centre = (
      <Feuille className="a-remplir" tirage={vue.tirage} manche={vue.manche}>
        <p className="identite">
          Déposé par <span className="ecrit">{nom(moi)}</span>
        </p>
        <Question texte={vue.moi!.question} />
        <Reponse forme={vue.forme} unite={vue.unite} valeur={valeur} surValeur={(v) => setBrouillon({ de: cleReponse, v })} surValider={deposer} joueurs={joueurs} champ={champ} bloque={bloque} />
      </Feuille>
    );
  } else if (maintien.ouvert && relit) {
    centre = (
      <Feuille className="relu" tirage={vue.tirage} manche={vue.manche} objet="Ta question">
        <Question texte={vue.moi!.question} />
      </Feuille>
    );
  } else if (phase === 'reponse') {
    centre = (
      <Feuille className="deposee" tirage={vue.tirage} manche={vue.manche}>
        {vue.moi ? (
          <>
            <p className="petit">Ta réponse</p>
            <p className="ecrit">{typo(direReponse(vue, vue.moi.reponse ?? null) ?? 'sans réponse')}</p>
          </>
        ) : (
          <p className="petit">Tu entres dans le jeu à la prochaine question.</p>
        )}
      </Feuille>
    );
  } else if (vue.commune !== null && !(phase === 'depouillement' && vue.options.commune === 'apres')) {
    centre = (
      <Feuille className="commune" tirage={vue.tirage} manche={vue.manche} objet="La question de la table">
        <Question texte={vue.commune} />
      </Feuille>
    );
  } else if (phase === 'chance' && moi !== null && vue.attendus[0] === moi) {
    centre = <Tentative key={moi} surDire={(texte) => jouer({ t: 'deviner', texte })} surRenoncer={() => jouer({ t: 'renoncer' })} bloque={bloque} />;
  } else centre = <Verso aveugle={vue.options.commune === 'apres'} />;

  return (
    <div className="table" ref={page} data-phase={phase} data-forme={forme} data-remplit={remplit || undefined} data-garde={garde || undefined} data-gens={dossiers.length > 8 ? 'beaucoup' : dossiers.length > 6 ? 'moyen' : 'peu'}>
      <header className="devanture">
        <Lieu ferme={garde} />
        <div className="barre">
          <button type="button" className="rond" onClick={props.surMenu} aria-label="Menu">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <div className="consigne" role="status" aria-live="polite">
            <h1>
              {dit.signe !== undefined && (
                <span className="pastille" style={{ background: signe(dit.signe).couleur }}>
                  <Signe s={dit.signe} />
                </span>
              )}
              {typo(dit.titre)}
            </h1>
            {dit.detail && <p>{typo(dit.detail)}</p>}
          </div>
          <div className="barre-fin">
            {fin !== null ? (
              <Afficheur fin={fin} />
            ) : (
              forme === 'table' && (
                <span className="afficheur fixe">
                  <small>Question</small>
                  {vue.options.manches ? `${vue.manche}/${vue.options.manches}` : vue.manche}
                </span>
              )
            )}
            {forme === 'table' && <BoutonSon />}
          </div>
        </div>
      </header>
      {props.bandeau}
      {forme === 'table' && phase !== 'bilan' && <Comptoir classes={vue.manche - 1} />}
      <div className="centre">
        {centre}
        <span className="envol" ref={envol} aria-hidden="true" />
      </div>

      <Dossiers dossiers={dossiers} surChoix={peutVoter ? tamponner : undefined} choisis={choisis} bloque={bloque} />

      <div className="mains">
        <span className="distributeur" aria-hidden="true">
          <b>Prenez un ticket</b>
        </span>
        {typeof props.erreur === 'string' ? (
          <p className="erreur" role="alert">
            {typo(props.erreur)}
          </p>
        ) : (
          props.erreur
        )}
        {garde && (
          <Bouton onClick={prendre} touche="Entrée">
            {typo(`C’est moi, ${nom(moi!)}`)}
          </Bouton>
        )}
        {remplit && (
          <Bouton onClick={deposer} disabled={!remplie(valeur) || bloque} touche="Entrée" onPointerDown={(e) => e.preventDefault()}>
            Déposer ma réponse
          </Bouton>
        )}
        {phase === 'reponse' && deposee && !remplit && (
          <>
            {relire}
            <Bouton genre="etiquette" disabled={bloque} onClick={() => {
                setBrouillon({ de: cleReponse, v: vue.moi!.reponse ?? null });
                setCorrige(cleReponse);
              }}>
              Corriger ma réponse
            </Bouton>
          </>
        )}
        {phase === 'lecture' && (
          <>
            {hote ? (
              <Bouton disabled={bloque} onClick={discute ? versVote : () => jouer({ t: 'montrer' })} touche="Entrée">
                {discute ? 'Passer au vote' : 'Montrer la question'}
              </Bouton>
            ) : (
              <p className="attente-hote">{typo(discute ? `${props.nomHote ?? '…'} ouvre le vote.` : `${props.nomHote ?? '…'} montre la question.`)}</p>
            )}
            {relit && relire}
          </>
        )}
        {peutVoter && (
          <Bouton disabled={!votePret || bloque} onClick={voter} touche="Entrée">
            {libre && choisis.length === 0 && vue.options.zero ? 'Personne : tout est en règle' : choisis.length > 1 ? `Valider mes ${choisis.length} tampons` : 'Valider mon tampon'}
          </Bouton>
        )}
        {phase === 'depouillement' && (
          <Bouton onClick={continuer} touche="Entrée" disabled={!scene.fini} className={scene.fini ? '' : 'attente'}>
            {scrutin!.suite === 'bilan' ? 'Comparer les formulaires' : 'Continuer'}
          </Bouton>
        )}
        {phase === 'bilan' &&
          (hote ? (
            <Bouton onClick={props.surSuite} touche="Entrée" disabled={bloque || !revele} className={revele ? '' : 'attente'}>
              {vue.derniere ? 'Voir le classement' : 'Question suivante'}
            </Bouton>
          ) : (
            <p className="attente-hote">{typo(`On attend ${props.nomHote ?? '…'} pour la suite.`)}</p>
          ))}
        {revele && hote && (rates.length > 0 || vue.options.manches === 0) && (
          <div className="petits">
            {rates.length > 0 && (
              <Bouton genre="etiquette" onClick={() => setRecompte(true)}>
                Revoir ce qu’il a deviné
              </Bouton>
            )}
            {vue.options.manches === 0 && (
              <Bouton genre="etiquette" onClick={props.surFinir}>
                Finir la partie
              </Bouton>
            )}
          </div>
        )}
        {props.surPasser && (
          <Bouton genre="etiquette" onClick={props.surPasser}>
            {typo(vue.attendus.length > 2 ? 'Ne plus attendre' : `Ne plus attendre ${nomsDe(vue, vue.attendus)}`)}
          </Bouton>
        )}
      </div>
      {recompte && rates.length > 0 && (
        <Feuillet titre="Est-ce que ça compte ?" surFermer={() => setRecompte(false)}>
          <p>{typo(`La question de la table était « ${vue.commune ?? ''} ».`)}</p>
          <div className="recompte">
            {rates.map((c) => (
              <div key={c.joueur}>
                <p>{typo(`${nom(c.joueur)} a proposé « ${c.texte} ».`)}</p>
                <Bouton
                  genre="etiquette"
                  onClick={() => {
                    jouer({ t: 'accorder', joueur: c.joueur });
                    setRecompte(false);
                  }}
                >
                  Oui, ça compte
                </Bouton>
              </div>
            ))}
          </div>
        </Feuillet>
      )}
    </div>
  );
}

/** La feuille repasse sous la vitre. On n'en voit que le dos : rien à lire en route. */
function glisser(e: HTMLElement | null): void {
  if (mouvementReduit()) return;
  e?.animate?.(
    [
      { opacity: 1, transform: 'none' },
      { opacity: 1, transform: 'translateY(4%) rotate(-1.2deg)', offset: 0.2, easing: 'cubic-bezier(.6,0,.9,.6)' },
      { opacity: 1, transform: 'translateY(-112%) rotate(1deg)' },
    ],
    { duration: 430 },
  );
}

/** Le tampon qui tombe sur le formulaire rose. */
function verdictDe(vue: VuePartie): string | null {
  const b = vue.bilan!;
  if (b.gagnant === 'personne' || b.imposteurs.length === 0) return null;
  const pris = vue.scrutins.at(-1)?.coupables.length ?? 0;
  if (vue.chances.some((c) => c.juste)) return 'Bien deviné';
  const s = b.imposteurs.length > 1 ? 's' : '';
  return pris === b.imposteurs.length ? `Démasqué${s}` : pris > 0 ? `${pris} sur ${b.imposteurs.length}` : `Inaperçu${s}`;
}

interface Contexte {
  garde: boolean;
  remplit: boolean;
  deposee: boolean;
  peutVoter: boolean;
  aDesigner: number;
  libre: boolean;
  scrutin: Scrutin | null;
  scene: { accuse: boolean };
  temps: number;
  discute: boolean;
}

/** Qui fait quoi maintenant : la phrase en haut de l'écran. La même pour tous, imposteur compris. */
function consigne({ vue, partage }: TableProps, phase: string, c: Contexte): { titre: string; detail: string; signe?: number } {
  const moi = vue.moi?.id ?? null;
  const nom = (id: number | null) => (id === null ? '…' : nomDe(vue, id));
  const s = (id: number | null) => (id === null ? {} : { signe: vue.joueurs.find((j) => j.id === id)?.signe ?? 0 });
  const nb = vue.nbImposteurs;
  const attente = vue.attendus.length > 3 ? `On attend encore ${vue.attendus.length} personnes.` : `On attend ${nomsDe(vue, vue.attendus)}.`;
  const doute = nb === null ? 'Tout le monde n’a peut-être pas la même question.' : nb > 1 ? `${nb} personnes ont une autre question. Toi, peut-être.` : 'Une personne a une autre question. Toi, peut-être.';
  switch (phase) {
    case 'reponse':
      if (moi === null) return { titre: 'Chacun remplit son formulaire', detail: attente };
      if (c.garde) return { titre: `Passe l’appareil à ${nom(moi)}`, detail: 'Les autres regardent ailleurs.', ...s(moi) };
      if (c.remplit) return { titre: partage ? `${nom(moi)}, réponds` : 'Réponds à ta question', detail: doute, ...s(moi) };
      return { titre: 'C’est déposé', detail: attente };
    case 'lecture':
      if (!c.discute) return { titre: 'Toutes les réponses sont là', detail: 'Lisez-les à voix haute, puis montrez la question.' };
      return {
        titre: nb === null ? 'Qui avait une autre question ?' : nb > 1 ? 'Quelles réponses clochent ?' : 'Quelle réponse cloche ?',
        detail: vue.commune === null ? 'La question reste cachée jusqu’après le vote.' : 'Chacun s’explique. L’imposteur vient de comprendre.',
      };
    case 'vote': {
      if (c.garde) return { titre: `Passe l’appareil à ${nom(moi)}`, detail: 'Son vote est secret.', ...s(moi) };
      if (c.peutVoter) {
        const quoi = c.libre ? (vue.options.zero ? 'Autant de tampons que tu veux, ou aucun.' : 'Autant de tampons que tu veux.') : c.aDesigner > 1 ? `Pose ${c.aDesigner} tampons.` : 'Pose ton tampon sur un dossier.';
        if (vue.revote) return { titre: partage ? `Égalité : ${nom(moi)} revote` : 'Égalité, on revote', detail: vue.candidats.length > 3 ? quoi : `${liste(vue.candidats.map(nom), 'ou')} ?`, ...s(moi) };
        return { titre: partage ? `${nom(moi)}, qui est l’imposteur ?` : 'Qui est l’imposteur ?', detail: quoi, ...s(moi) };
      }
      return { titre: moi === null ? 'Ils votent' : 'C’est tamponné', detail: attente };
    }
    case 'depouillement': {
      const v = c.scrutin!;
      if (!c.scene.accuse) return { titre: 'On compte les tampons', detail: '' };
      if (v.suite === 'revote') return { titre: 'Égalité !', detail: `On revote entre ${nomsDe(vue, v.egalite)}.` };
      if (v.accuses.length === 0) return { titre: 'Personne n’est accusé', detail: v.egalite.length ? `Égalité entre ${nomsDe(vue, v.egalite)}.` : 'Pas assez de tampons sur un même dossier.' };
      if (v.suite === 'chance') return { titre: `${nomsDe(vue, v.coupables)} avai${v.coupables.length > 1 ? 'en' : ''}t une autre question !`, detail: v.accuses.length > v.coupables.length ? `Pas ${nomsDe(vue, v.accuses.filter((x) => !v.coupables.includes(x)))}.` : 'Reste à deviner celle de la table.' };
      return { titre: `La table accuse ${nomsDe(vue, v.accuses)}`, detail: 'Les formulaires vont le dire.' };
    }
    case 'chance': {
      const q = vue.attendus[0] ?? null;
      return q === moi ? { titre: `${nom(q)}, dernière chance`, detail: 'Quelle était la question de la table ?', ...s(q) } : { titre: `${nom(q)} cherche votre question`, detail: 'Ne soufflez rien.', ...s(q) };
    }
    default: {
      const b = vue.bilan!;
      if (c.temps < 2 && b.imposteurs.length > 0) return { titre: 'On compare les formulaires', detail: '' };
      const eux = nomsDe(vue, b.imposteurs);
      const pl = b.imposteurs.length > 1;
      if (b.gagnant === 'personne') return { titre: 'Question abandonnée', detail: 'Quelqu’un a quitté la table.' };
      if (b.imposteurs.length === 0) {
        const n = vue.scrutins.at(-1)?.accuses ?? [];
        return { titre: 'Personne n’était l’imposteur !', detail: n.length ? `${nomsDe(vue, n)} ${n.length > 1 ? 'avaient' : 'avait'} la même question que tout le monde.` : 'Et la table ne s’est pas laissé avoir.' };
      }
      const trouve = vue.chances.find((x) => x.juste);
      if (trouve) return { titre: `${nom(trouve.joueur)} a retrouvé la question !`, detail: 'Démasqué, mais pas battu.' };
      if (b.gagnant === 'table') return { titre: `C’était bien ${eux} !`, detail: vue.chances.some((x) => x.texte) ? `${liste(vue.chances.filter((x) => x.texte).map((x) => `« ${x.texte} »`))} : raté.` : 'La table a vu juste.' };
      const coupables = vue.scrutins.at(-1)?.coupables ?? [];
      const libres = b.imposteurs.filter((id) => !coupables.includes(id));
      return { titre: `C’était ${eux} !`, detail: libres.length < b.imposteurs.length ? `${nomsDe(vue, libres)} ${libres.length > 1 ? 'passent inaperçus' : 'passe inaperçu'}.` : pl ? 'Personne ne les a vus.' : 'Et la table est passée à côté.' };
    }
  }
}

/** Le dossier fermé de la personne à qui l'on passe l'appareil. */
const Chemise = ({ joueur, mot }: { joueur: Joueur; mot: string }) => (
  <div className="chemise" style={{ '--teinte': signe(joueur.signe).couleur } as CSSProperties}>
    <span className="chemise-onglet">
      <Signe s={joueur.signe} />
    </span>
    <p data-long={joueur.nom.length > 9 || undefined}>{joueur.nom}</p>
    <small>{mot}</small>
  </div>
);

/** La question, face contre table : le même dos pour tout le monde. */
const Verso = ({ aveugle }: { aveugle: boolean }) => (
  <Formulaire className="entiere verso">
    <div className="corps">
      <span className="verso-tampon" aria-hidden="true">
        Confidentiel
      </span>
      <p>{aveugle ? 'Personne ne voit la question avant la fin du vote.' : 'La question est de l’autre côté.'}</p>
    </div>
  </Formulaire>
);

function Tentative({ surDire, surRenoncer, bloque }: { surDire: (t: string) => void; surRenoncer: () => void; bloque: boolean }) {
  const [texte, setTexte] = useState('');
  const dire = (e: FormEvent) => {
    e.preventDefault();
    if (texte.trim()) surDire(texte);
  };
  return (
    <Formulaire className="tentative" entete={<span>La question de la table était</span>}>
      <form onSubmit={dire}>
        <div className="ligne-reponse">
          <input value={texte} maxLength={TENTATIVE_MAX} onChange={(e) => setTexte(e.target.value)} aria-label="La question de la table" placeholder="Ce que tu devines" autoComplete="off" autoCapitalize="sentences" enterKeyHint="send" autoFocus />
        </div>
        <div className="deux">
          <Bouton genre="etiquette" onClick={surRenoncer} disabled={bloque}>
            Je ne sais pas
          </Bouton>
          <Bouton type="submit" disabled={bloque || texte.trim() === ''}>
            C’est ça
          </Bouton>
        </div>
      </form>
    </Formulaire>
  );
}

/** L'afficheur du guichet : les secondes qui restent. */
function Afficheur({ fin }: { fin: number }) {
  const lire = () => Math.max(0, Math.ceil((fin - Date.now()) / 1000));
  const [reste, setReste] = useState(lire);
  useEffect(() => {
    const t = window.setInterval(() => setReste(lire()), 200);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fin]);
  useEffect(() => {
    if (reste <= 5 && reste > 0) sons.tic();
  }, [reste]);
  const texte = reste >= 100 ? `${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, '0')}` : String(reste);
  return (
    <span className="afficheur" data-presse={reste <= 5 || undefined} role="timer" aria-label={`${reste} secondes`}>
      {texte}
    </span>
  );
}
