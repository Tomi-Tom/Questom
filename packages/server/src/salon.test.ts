import { describe, expect, it, vi } from 'vitest';

import { OPTIONS_DEPART, attendus, combienDesigner, questionCommune, questionDe, type Options } from '@questom/engine';

import { Garde, RAFALE_MAX } from './garde.js';
import { TAILLE_MESSAGE_MAX, genererCode, normaliserCode, type MessageServeur, type VueSalon } from './protocole.js';
import { ABSENCE_MS, MARGE_MS, PATIENCE_MS, Salon } from './salon.js';

let t = 1_000;
const neuf = (graine = 5) => new Salon('KZQB', { maintenant: () => t, graine: () => graine });
const NOMS = ['Léa', 'Karim', 'Jeanne', 'Marius', 'Inès', 'Théo', 'Nadia', 'Paul', 'Zoé', 'Hugo', 'Salomé', 'Émile'];

let n = 0;
class Tel {
  recus: MessageServeur[] = [];
  bruts: string[] = [];
  cx = `t${++n}`;
  constructor(readonly s: Salon) {
    s.connecter(this.cx, (m) => {
      const brut = JSON.stringify(m);
      this.bruts.push(brut);
      this.recus.push(JSON.parse(brut) as MessageServeur);
    });
  }
  dire(m: unknown) {
    this.s.recevoir(this.cx, m);
    return this;
  }
  jouer(action: unknown) {
    return this.dire({ t: 'jouer', action });
  }
  repondre(texte = `réponse de ${this.vue.moi}`) {
    return this.jouer({ t: 'repondre', valeur: this.vue.partie!.forme === 'texte' ? texte : 1 });
  }
  couper() {
    this.s.deconnecter(this.cx);
  }
  get vue(): VueSalon {
    const e = this.recus.filter((m) => m.t === 'etat').at(-1);
    if (e?.t !== 'etat') throw new Error('pas de vue');
    return e.vue;
  }
  get jeton() {
    const b = this.recus.find((m) => m.t === 'bienvenue');
    return b?.t === 'bienvenue' ? b.jeton : '';
  }
  get erreur() {
    const e = this.recus.filter((m) => m.t === 'erreur').at(-1);
    return e?.t === 'erreur' ? e.code : null;
  }
}
const asseoir = (combien: number, o: Partial<Options> = {}, s = neuf()) => {
  const tels = NOMS.slice(0, combien).map((nom) => new Tel(s).dire({ t: 'entrer', nom }));
  tels[0]!.dire({ t: 'options', options: { ...OPTIONS_DEPART, ...o } });
  return { s, tels, hote: tels[0]!, de: (id: number) => tels.find((x) => x.vue.moi === id)! };
};
const lancer = (combien: number, o: Partial<Options> = {}, graine = 5) => {
  const r = asseoir(combien, o, neuf(graine));
  r.hote.dire({ t: 'commencer' });
  return r;
};
/** Fait avancer la manche d'un geste. */
const avancer = ({ s, hote, de }: ReturnType<typeof asseoir>) => {
  const p = s.partie!;
  if (p.phase === 'lecture') {
    hote.jouer({ t: 'montrer' }).jouer({ t: 'scruter' });
    return;
  }
  const x = de(attendus(p)[0]!);
  if (p.phase === 'reponse') x.repondre();
  else if (p.phase === 'chance') x.jouer({ t: 'deviner', texte: 'zzzz' });
  else {
    const { candidats, aDesigner } = x.vue.partie!;
    x.jouer({ t: 'voter', pour: candidats.filter((c) => c !== x.vue.moi).slice(0, combienDesigner(aDesigner, candidats, x.vue.moi) || 1) });
  }
};

describe('s’asseoir', () => {
  it('le premier tient la table, chacun a son signe, et il faut être trois', () => {
    const { tels, hote } = asseoir(2);
    expect(hote.vue).toMatchObject({ code: 'KZQB', hote: hote.vue.moi });
    expect(new Set(hote.vue.membres.map((m) => m.signe)).size).toBe(2);
    hote.dire({ t: 'commencer' });
    expect(hote.erreur).toBe('message');
    expect(tels[1]!.dire({ t: 'commencer' }).vue.partie).toBeNull();
  });

  it('refuse un prénom vide, déjà pris, et la treizième personne', () => {
    const { s } = asseoir(12);
    expect(new Tel(s).dire({ t: 'entrer', nom: 'Zed' }).erreur).toBe('salon-plein');
    const { s: autre } = asseoir(3);
    expect(new Tel(autre).dire({ t: 'entrer', nom: '  ' }).erreur).toBe('nom');
    expect(new Tel(autre).dire({ t: 'entrer', nom: 'LEA' }).erreur).toBe('nom');
    expect(new Tel(autre).dire({ t: 'entrer', nom: 'Zed', v: 99 }).erreur).toBe('version');
  });

  it('on change de signe, sauf pour celui d’un autre', () => {
    const { tels } = asseoir(3);
    tels[1]!.dire({ t: 'signe', signe: 9 });
    expect(tels[0]!.vue.membres[1]!.signe).toBe(9);
    expect(tels[2]!.dire({ t: 'signe', signe: 9 }).erreur).toBe('message');
  });

  it('seul celui qui tient la table règle, lance et retire', () => {
    const { tels } = asseoir(4);
    for (const m of [{ t: 'options', options: { manches: 5 } }, { t: 'commencer' }, { t: 'expulser', id: 1 }]) {
      tels[1]!.recus = tels[1]!.recus.filter((x) => x.t !== 'erreur');
      expect(tels[1]!.dire(m).erreur).toBe('message');
    }
    expect(tels[0]!.vue.options.manches).toBe(3);
    tels[0]!.dire({ t: 'expulser', id: tels[3]!.vue.moi });
    expect(tels[3]!.recus.at(-1)).toEqual({ t: 'adieu', raison: 'expulse' });
    expect(tels[0]!.vue.membres).toHaveLength(3);
  });
});

describe('des parties entières, sans fuite', () => {
  for (const [combien, imposteurs] of [[3, 1], [5, 2], [8, 3], [12, 'surprise']] as const)
    it(`${combien} joueurs, ${imposteurs} : personne ne reçoit la question d’un autre, ni qui est l’imposteur`, () => {
      for (const [vote, commune] of [['secret', 'avant'], ['ouvert', 'apres']] as const) {
        const r = asseoir(combien, { imposteurs, vote, commune, manches: 2 }, neuf(combien * 7));
        const { s, tels, hote } = r;
        for (let manche = 1; manche <= 2; manche++) {
          const depuis = tels.map((x) => x.bruts.length);
          hote.dire({ t: 'commencer' });
          const { manche: m } = s.partie!;
          for (let i = 0; i < 400 && s.partie!.phase !== 'bilan'; i++) {
            for (const [k, tel] of tels.entries()) {
              const recu = tel.bruts.slice(depuis[k]).join('\n');
              const mienne = questionDe(m, tel.vue.moi);
              const lue = JSON.stringify(mienne).slice(1, -1);
              expect(recu).toContain(lue);
              for (const id of m.participants) {
                const autre = questionDe(m, id);
                if (autre === mienne || (s.partie!.manche.montree && autre === questionCommune(m))) continue;
                expect(recu).not.toContain(JSON.stringify(autre).slice(1, -1));
              }
              expect(recu).not.toContain(m.question.cle);
              expect(recu).not.toMatch(/"imposteurs":\[|"modele"|"cote"|"imposteur"|"jeton"/);
              if (s.partie!.phase === 'reponse') expect(recu).not.toMatch(/"reponses":\[\{/);
              if (vote === 'secret') expect(recu).not.toMatch(/"bulletins":\[\{/);
              if (commune === 'apres') expect(recu).not.toMatch(/"commune":"[^a]/);
            }
            avancer(r);
          }
          expect(s.partie!.phase).toBe('bilan');
          for (const x of tels) expect(x.vue.partie!.bilan!.modele).toBe(m.question.modele);
          if (manche === 2) hote.dire({ t: 'terminer' });
        }
        expect(tels.at(-1)!.vue.partie!.phase).toBe('fin');
      }
    });

  it('messages faux, hors tour ou d’un inconnu : rien ne bouge', () => {
    const { s, tels } = lancer(4);
    const avant = JSON.stringify(s.partie);
    const faux = [
      null, 3, [], { t: 'jouer' }, { t: 'jouer', action: { t: 'voter', pour: ['x'] } }, { t: 'jouer', action: { t: 'voter', pour: [2] } },
      { t: 'jouer', action: { t: 'deviner', texte: 'x' } }, { t: 'jouer', action: { t: 'repondre', valeur: { a: 1 } } },
      { t: 'jouer', action: { t: 'repondre', valeur: 'x'.repeat(5000) } }, { t: 'jouer', action: { t: 'repondre', valeur: 1.5 } },
      { t: 'jouer', action: { t: 'montrer' } }, { t: 'jouer', action: { t: 'scruter' } }, { t: 'changer' }, { t: '???' }, { t: 'signe', signe: 2 },
    ];
    for (const m of faux) tels[1]!.dire(m);
    const inconnu = new Tel(s);
    for (const m of faux) inconnu.dire(m);
    expect(inconnu.recus.every((m) => m.t === 'erreur')).toBe(true);
    expect(JSON.stringify(s.partie)).toBe(avant);
  });

  it('changer de question : tout repart, sans compter la manche', () => {
    const { s, hote, tels } = lancer(4);
    tels[1]!.repondre();
    const avant = s.partie!.manche.question.cle;
    hote.dire({ t: 'changer' });
    expect(s.partie!.manche.question.cle).not.toBe(avant);
    expect(s.partie!.manche).toMatchObject({ numero: 1, reponses: [] });
  });
});

describe('couper, revenir, partir', () => {
  it('le jeton rend la place, le signe et le même formulaire', () => {
    const { s, tels } = lancer(4);
    const b = tels[2]!.repondre();
    const avant = b.vue;
    b.couper();
    expect(tels[0]!.vue.membres[2]!.connecte).toBe(false);
    const b2 = new Tel(s).dire({ t: 'entrer', jeton: b.jeton });
    expect(b2.vue.moi).toBe(avant.moi);
    expect(b2.vue.partie!.moi).toEqual(avant.partie!.moi);
    expect(new Tel(s).dire({ t: 'entrer', jeton: 'faux' }).erreur).toBe('jeton-inconnu');
  });

  it('un absent ne bloque personne : après un moment, on fait sans sa réponse', () => {
    const { s, tels } = lancer(4);
    for (const x of tels.slice(1)) x.repondre();
    tels[0]!.couper();
    s.tic();
    expect(s.partie!.phase).toBe('reponse');
    t += ABSENCE_MS;
    s.tic();
    expect(s.partie!.phase).toBe('lecture');
    // Il revient : il est toujours de la partie, et peut voter.
    const retour = new Tel(s).dire({ t: 'entrer', jeton: tels[0]!.jeton });
    expect(retour.vue.partie!.participants).toContain(tels[0]!.vue.moi);
  });

  it('celui qui tient la table disparaît : quelqu’un d’autre la reprend', () => {
    const { s, tels } = lancer(4);
    tels[0]!.couper();
    t += ABSENCE_MS;
    s.tic();
    expect(tels[1]!.vue.hote).toBe(tels[1]!.vue.moi);
    tels[1]!.dire({ t: 'partir' });
    expect(tels[2]!.vue.hote).toBe(tels[2]!.vue.moi);
  });

  it('quelqu’un qui traîne : au bout d’un moment, l’hôte peut passer', () => {
    const { s, tels, hote } = lancer(4);
    for (const x of tels.slice(0, 3)) x.repondre();
    hote.dire({ t: 'passer' });
    expect(s.partie!.phase).toBe('reponse');
    t += PATIENCE_MS;
    s.tic();
    expect(hote.vue.peutPasser).toBe(true);
    expect(tels[1]!.vue.peutPasser).toBe(false);
    hote.dire({ t: 'passer' });
    expect(s.partie!.phase).toBe('lecture');
  });

  it('partir en pleine manche laisse les autres finir ; un nouveau venu attend la suivante', () => {
    const { s, tels, hote, de } = lancer(6);
    const [imp] = s.partie!.manche.imposteurs as [number];
    tels.slice(1).find((x) => x.vue.moi !== imp)!.dire({ t: 'partir' });
    expect(s.partie!.phase).toBe('reponse');
    const zed = new Tel(s).dire({ t: 'entrer', nom: 'Zed' });
    expect(zed.vue.partie!.moi).toBeNull();
    for (const c of [0, 1] as const) expect(JSON.stringify(zed.vue)).not.toContain(JSON.stringify(questionDe({ ...s.partie!.manche, imposteurs: c ? [imp] : [] }, imp)).slice(1, -1));
    if (de(imp) !== hote) {
      de(imp).dire({ t: 'partir' });
      expect(s.partie!.manche.bilan!.gagnant).toBe('personne');
      hote.dire({ t: 'commencer' });
      expect(s.partie!.manche.participants).toContain(zed.vue.moi);
    }
  });
});

describe('le temps', () => {
  it('à l’échéance, les réponses se ferment ; après la discussion, on vote', () => {
    const { s, hote, tels } = lancer(4, { tempsReponse: 30, tempsDebat: 60 });
    expect(hote.vue.reste).toBe(30_000);
    tels[1]!.repondre();
    t += 30_000;
    s.tic();
    // Le temps du voyage : une réponse envoyée à la dernière seconde compte encore.
    tels[2]!.repondre();
    t += MARGE_MS;
    s.tic();
    expect(s.partie!.phase).toBe('lecture');
    expect(s.partie!.manche.reponses.map((r) => r.valeur === null)).toEqual([true, false, false, true]);
    expect(hote.vue.reste).toBeNull();
    hote.jouer({ t: 'montrer' });
    expect(hote.vue.reste).toBe(60_000);
    t += 60_000 + MARGE_MS;
    s.tic();
    expect(s.partie!.phase).toBe('vote');
    expect(hote.vue.reste).toBeNull();
  });
});

describe('le salon se range et se réveille', () => {
  it('la partie reprend là où elle en était, avec les questions déjà sorties', () => {
    const { s, tels } = lancer(4);
    tels[1]!.repondre();
    const s2 = new Salon('KZQB', { maintenant: () => t, graine: () => 5 }, JSON.parse(JSON.stringify(s.serialiser())));
    const a = new Tel(s2).dire({ t: 'entrer', jeton: tels[1]!.jeton });
    expect(a.vue.partie!.moi!.reponse).toBeTruthy();
    expect(s2.serialiser().sortis).toHaveLength(1);
  });

  it('dix manches de suite : jamais deux fois la même question', () => {
    const { s, hote } = lancer(3, { manches: 0 }, 11);
    const cles = [s.partie!.manche.question.cle];
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    for (let i = 0; i < 9; i++) {
      for (let k = 0; k < 60 && s.partie!.phase !== 'bilan'; k++) {
        t += ABSENCE_MS + PATIENCE_MS;
        s.tic();
        hote.dire({ t: 'passer' }).jouer({ t: 'montrer' }).jouer({ t: 'scruter' });
      }
      hote.dire({ t: 'commencer' });
      cles.push(s.partie!.manche.question.cle);
    }
    expect(new Set(cles).size).toBe(10);
  });
});

describe('la porte d’entrée', () => {
  it('le débit : une vraie partie passe, une rafale non', () => {
    let h = 0;
    const g = new Garde(() => h);
    for (let i = 0; i < 100; i++) {
      h += 150;
      expect(g.examiner('{"t":"ping"}').ok).toBe(true);
    }
    let refus = 0;
    for (let i = 0; i < RAFALE_MAX * 2; i++) if (!g.examiner('{}').ok) refus++;
    expect(refus).toBeGreaterThan(RAFALE_MAX / 2);
    expect(g.examiner('x'.repeat(TAILLE_MESSAGE_MAX + 1))).toMatchObject({ ok: false, raison: 'taille' });
  });
  it('les codes', () => {
    expect(normaliserCode(' kz-qb ')).toBe('KZQB');
    expect(normaliserCode('KZQ1')).toBeNull();
    for (let i = 0; i < 50; i++) expect(normaliserCode(genererCode())).not.toBeNull();
  });
});
