import { describe, expect, it } from 'vitest';

import {
  ErreurQuestom,
  Hasard,
  OPTIONS_DEPART,
  attendus,
  changerQuestion,
  combienDesigner,
  direNombre,
  enJeu,
  forcer,
  imposteursMax,
  jouer,
  lireModele,
  mancheSuivante,
  memeQuestion,
  morceaux,
  nouvellePartie,
  questionDe,
  quitter,
  relireOptions,
  terminer,
  vuePour,
  type Forme,
  type Options,
  type Partie,
  type Question,
} from './index.js';

const NOMS = ['Léa', 'Karim', 'Zoé', 'Malo', 'Inès', 'Jules', 'Nora', 'Tom', 'Lina', 'Hugo', 'Awa', 'Paul'];
const table = (n: number) => NOMS.slice(0, n).map((nom, i) => ({ id: i + 1, nom, signe: i }));
const question = (forme: Forme = 'texte'): Question => ({ cle: `t:${forme}`, modele: 'Que manges-tu [au petit-déjeuner|en cachette] ?', forme, unite: '', cote: 0 });
const partie = (n: number, o: Partial<Options> = {}, graine = 7, forme: Forme = 'texte') => nouvellePartie(table(n), { ...OPTIONS_DEPART, ...o }, question(forme), graine);

const tousRepondent = (p: Partie) => attendus(p).reduce((q, id) => jouer(q, id, { t: 'repondre', valeur: p.manche.question.forme === 'texte' ? `réponse ${id}` : 1 }), p);
function jusquAuVote(p: Partie): Partie {
  let q = tousRepondent(p);
  if (q.options.commune === 'avant') q = jouer(q, 1, { t: 'montrer' });
  return jouer(q, 1, { t: 'scruter' });
}
/** Tout le monde tamponne ces personnes (et quelqu'un d'autre à la place de soi-même). */
function votent(p: Partie, choix: (id: number, combien: number) => number[]): Partie {
  return attendus(p).reduce((q, id) => jouer(q, id, { t: 'voter', pour: choix(id, combienDesigner(q.manche.aDesigner, q.manche.candidats, id)) }), p);
}
const contre = (p: Partie, cibles: number[]) => (id: number, n: number) => {
  const autres = p.manche.candidats.filter((c) => c !== id);
  const siens = cibles.filter((c) => c !== id);
  return n === 0 ? siens : [...siens, ...autres.filter((c) => !siens.includes(c))].slice(0, n);
};

describe('la distribution', () => {
  it('garde les imposteurs minoritaires, de 3 à 12', () => {
    for (let n = 3; n <= 12; n++) {
      expect(imposteursMax(n) * 2).toBeLessThan(n);
      for (let g = 0; g < 40; g++) {
        const fixe = partie(n, { imposteurs: 5 }, g).manche.imposteurs.length;
        expect(fixe).toBe(imposteursMax(n));
        const s = partie(n, { imposteurs: 'surprise' }, g).manche.imposteurs.length;
        expect(s).toBeGreaterThanOrEqual(1);
        expect(s * 2).toBeLessThan(n);
      }
    }
  });
  it('« personne » ne sort que si on l’a coché', () => {
    const zeros = Array.from({ length: 200 }, (_, g) => partie(6, { imposteurs: 'surprise', zero: true }, g * 31)).filter((p) => p.manche.imposteurs.length === 0).length;
    expect(zeros).toBeGreaterThan(15);
    expect(zeros).toBeLessThan(80);
  });
  it('refuse une table trop petite, trop grande, ou deux fois le même prénom', () => {
    expect(() => partie(2)).toThrow(ErreurQuestom);
    expect(() => nouvellePartie([...table(12), { id: 13, nom: 'Extra', signe: 0 }], OPTIONS_DEPART, question(), 1)).toThrow();
    expect(() => nouvellePartie([...table(3), { id: 4, nom: 'lea', signe: 5 }], OPTIONS_DEPART, question(), 1)).toThrow(/prénoms/);
  });
  it('donne la même question à tous, sauf à l’imposteur', () => {
    const p = partie(5);
    const [imp] = p.manche.imposteurs;
    for (const id of p.manche.participants) expect(questionDe(p.manche, id)).toBe(id === imp ? 'Que manges-tu en cachette ?' : 'Que manges-tu au petit-déjeuner ?');
  });
});

describe('le secret', () => {
  it('ne dit jamais à personne qu’il est l’imposteur avant le bilan, ni la question des autres', () => {
    for (const commune of ['avant', 'apres'] as const) {
      for (let g = 0; g < 12; g++) {
        let p = partie(6, { commune, vote: 'ouvert' }, g);
        const verifier = (q: Partie, communeCachee: boolean) => {
          for (const id of [...q.manche.participants, null]) {
            const v = vuePour(q, id);
            const brut = JSON.stringify(v);
            expect(brut).not.toMatch(/imposteurs"?:\s*\[/);
            expect(v).not.toHaveProperty('question');
            expect(brut).not.toContain('[au petit');
            if (communeCachee) {
              expect(v.commune).toBeNull();
              const mienne = id === null ? null : questionDe(q.manche, id);
              for (const t of ['petit-déjeuner', 'en cachette']) expect(brut.includes(t)).toBe(mienne?.includes(t) ?? false);
            }
          }
        };
        verifier(p, true);
        p = jouer(p, 1, { t: 'repondre', valeur: 'du chocolat noir' });
        expect(JSON.stringify(vuePour(p, 2))).not.toContain('chocolat');
        expect(vuePour(p, 1).moi!.reponse).toBe('du chocolat noir');
        verifier(p, true);
        p = tousRepondent(p);
        expect(vuePour(p, 2).reponses).toHaveLength(6);
        verifier(p, true);
        if (commune === 'avant') {
          p = jouer(p, 1, { t: 'montrer' });
          expect(vuePour(p, p.manche.imposteurs[0]!).commune).toBe('Que manges-tu au petit-déjeuner ?');
        }
        p = jouer(p, 1, { t: 'scruter' });
        verifier(p, commune === 'apres');
      }
    }
  });
  it('les vues de l’imposteur et d’un autre ont exactement la même forme', () => {
    const p = partie(5);
    const forme = (id: number) => JSON.stringify(vuePour(p, id), (k, v) => (k === 'question' || k === 'id' ? 'x' : v));
    expect(new Set(p.manche.participants.map(forme)).size).toBe(1);
  });
  it('les réponses arrivent dans l’ordre de la table, pas dans celui des dépôts', () => {
    let p = partie(4);
    for (const id of [3, 1, 4, 2]) p = jouer(p, id, { t: 'repondre', valeur: 'x' });
    expect(p.manche.reponses.map((r) => r.joueur)).toEqual([1, 2, 3, 4]);
  });
  it('un nombre surprise reste une surprise jusqu’au bilan', () => {
    const p = jusquAuVote(partie(7, { imposteurs: 'surprise', zero: true }));
    expect(vuePour(p, 1).nbImposteurs).toBeNull();
    expect(vuePour(votent(p, contre(p, p.manche.imposteurs)), 1).nbImposteurs).toBe(p.manche.imposteurs.length);
  });
  it('un vote secret ne dit pas de qui', () => {
    let p = jusquAuVote(partie(4));
    p = votent(p, (id) => [id === 1 ? 2 : id === 2 ? 1 : id === 3 ? 1 : 2]);
    expect(p.phase).toBe('vote');
    expect(vuePour(p, 1).scrutins[0]!.votes.every((v) => v.de === -1)).toBe(true);
  });
});

describe('les réponses', () => {
  it('se corrigent tant que tout le monde n’a pas répondu', () => {
    let p = jouer(partie(3), 1, { t: 'repondre', valeur: 'un' });
    p = jouer(p, 1, { t: 'repondre', valeur: 'deux' });
    expect(p.manche.reponses).toEqual([{ joueur: 1, valeur: 'deux' }]);
  });
  it('refuse ce qui ne va pas avec la question', () => {
    const essai = (forme: Forme, valeur: string | number) => () => jouer(partie(4, {}, 1, forme), 1, { t: 'repondre', valeur });
    expect(essai('texte', '   ')).toThrow();
    expect(essai('texte', 4)).toThrow();
    expect(essai('nombre', -1)).toThrow();
    expect(essai('nombre', 1.5)).toThrow();
    expect(essai('nombre', 1e9)).toThrow();
    expect(essai('note', 11)).toThrow();
    expect(essai('personne', 9)).toThrow();
    expect(essai('personne', 1)).not.toThrow();
    expect(essai('note', 0)).not.toThrow();
    expect(jouer(partie(3), 1, { t: 'repondre', valeur: 'a'.repeat(200) }).manche.reponses[0]!.valeur).toHaveLength(40);
  });
  it('se passent de quelqu’un quand le temps manque', () => {
    let p = partie(3);
    p = jouer(jouer(p, 1, { t: 'repondre', valeur: 'a' }), 2, { t: 'repondre', valeur: 'b' });
    p = forcer(p, 3);
    expect(p.phase).toBe('lecture');
    expect(p.manche.reponses[2]!.valeur).toBeNull();
  });
});

describe('le vote', () => {
  it('table gagnante : 2 points chacun, rien pour l’imposteur', () => {
    let p = jusquAuVote(partie(5));
    const [imp] = p.manche.imposteurs as [number];
    p = votent(p, contre(p, [imp]));
    expect(p.phase).toBe('bilan');
    expect(p.manche.bilan!.gagnant).toBe('table');
    for (const j of p.joueurs) expect(j.points).toBe(j.id === imp ? 0 : 2);
  });
  it('imposteur passé inaperçu : 3 points', () => {
    let p = jusquAuVote(partie(5));
    const [imp] = p.manche.imposteurs as [number];
    p = votent(p, contre(p, [imp === 1 ? 2 : 1]));
    expect(p.manche.bilan!.gagnant).toBe('imposteurs');
    expect(p.joueurs.find((j) => j.id === imp)!.points).toBe(3);
  });
  it('une égalité se revote une fois, ou sauve tout le monde', () => {
    const partage = (id: number) => [id === 1 ? 2 : id === 2 ? 1 : id === 3 ? 1 : 2];
    let p = votent(jusquAuVote(partie(4)), partage);
    expect(p.manche.scrutins[0]).toMatchObject({ suite: 'revote', accuses: [], egalite: [1, 2] });
    expect(p.manche.candidats).toEqual([1, 2]);
    p = votent(p, partage);
    expect(p.phase).toBe('bilan');
    expect(p.manche.scrutins[1]!.accuses).toEqual([]);
    p = votent(jusquAuVote(partie(4, { egalite: 'personne' })), partage);
    expect(p.phase).toBe('bilan');
  });
  it('surprise : la moitié des tampons accuse, un tampon de travers coûte', () => {
    let p = jusquAuVote(partie(9, { imposteurs: 'surprise' }, 3));
    const imp = p.manche.imposteurs;
    const innocents = p.manche.participants.filter((i) => !imp.includes(i));
    const [a, b] = innocents as [number, number];
    p = votent(p, (id) => (id === a ? imp : id === b ? [imp[0]!, a] : imp.filter((i) => i !== id).concat(imp.length === 1 && id === imp[0] ? [a] : [])));
    expect(p.manche.bilan!.gagnant).toBe('table');
    const gain = (id: number) => p.manche.bilan!.points.find((x) => x.joueur === id)!.gain;
    expect(gain(a)).toBe(imp.length + 1);
    expect(gain(b)).toBe(1);
  });
  it('personne à trouver : ne tamponner personne rapporte 2', () => {
    let g = 0;
    while (partie(5, { imposteurs: 'surprise', zero: true }, g).manche.imposteurs.length) g++;
    let p = jusquAuVote(partie(5, { imposteurs: 'surprise', zero: true }, g));
    p = votent(p, (id) => (id === 1 ? [2] : []));
    expect(p.manche.bilan).toMatchObject({ gagnant: 'table', imposteurs: [] });
    expect(p.joueurs.map((j) => j.points)).toEqual([0, 2, 2, 2, 2]);
  });
  it('refuse les bulletins tordus', () => {
    const p = jusquAuVote(partie(5));
    for (const pour of [[1], [], [2, 3], [99]]) expect(() => jouer(p, 1, { t: 'voter', pour })).toThrow(ErreurQuestom);
    expect(() => jouer(jusquAuVote(partie(5, { imposteurs: 'surprise' })), 1, { t: 'voter', pour: [] })).toThrow();
  });
  it('ne commence pas avant que la question soit montrée', () => {
    expect(() => jouer(tousRepondent(partie(3)), 1, { t: 'scruter' })).toThrow(/question/);
  });
});

describe('la dernière chance, en aveugle', () => {
  const jusquaLaChance = () => {
    const p = jusquAuVote(partie(5, { commune: 'apres' }));
    return votent(p, contre(p, p.manche.imposteurs));
  };
  it('retrouver la question rapporte 2 et prive la table de sa victoire', () => {
    let p = jusquaLaChance();
    const [imp] = p.manche.imposteurs as [number];
    expect(p.phase).toBe('chance');
    expect(vuePour(p, 1).commune).toBeNull();
    p = jouer(p, imp, { t: 'deviner', texte: 'ce que tu manges au petit dejeuner' });
    expect(p.manche.bilan!.gagnant).toBe('imposteurs');
    expect(p.joueurs.find((j) => j.id === imp)!.points).toBe(2);
  });
  it('la table peut accorder une réponse refusée, sans compter deux fois', () => {
    let p = jusquaLaChance();
    const [imp] = p.manche.imposteurs as [number];
    p = jouer(p, imp, { t: 'deviner', texte: 'ton repas du matin' });
    expect(p.manche.bilan!.gagnant).toBe('table');
    p = jouer(p, 1, { t: 'accorder', joueur: imp });
    for (const j of p.joueurs) expect(j.points).toBe(j.id === imp ? 2 : 1);
    expect(() => jouer(p, 1, { t: 'accorder', joueur: imp })).toThrow();
  });
  it('se juge sur les mots qui changent', () => {
    const [c, s] = ['Un bruit qui t’agace', 'Un bruit qui t’endort'];
    expect(memeQuestion('un bruit qui agace', c, s)).toBe(true);
    expect(memeQuestion('bruit agacant', c, s)).toBe(false);
    expect(memeQuestion('un bruit', c, s)).toBe(false);
  });
});

describe('partir en cours de route', () => {
  it('l’imposteur s’en va : la manche s’arrête sans points', () => {
    const p = partie(5);
    const q = quitter(p, p.manche.imposteurs[0]!);
    expect(q.phase).toBe('bilan');
    expect(q.manche.bilan!.gagnant).toBe('personne');
  });
  it('un autre s’en va : on continue sans lui, à toutes les étapes', () => {
    for (const etape of [(p: Partie) => p, tousRepondent, jusquAuVote]) {
      const p = etape(partie(5));
      const parti = p.manche.participants.find((i) => !p.manche.imposteurs.includes(i))!;
      let q = quitter(p, parti);
      expect(q.phase).toBe(p.phase);
      expect(enJeu(q)).not.toContain(parti);
      if (q.phase === 'reponse') q = tousRepondent(q);
      if (q.phase === 'lecture') q = jouer(jouer(q, 1, { t: 'montrer' }), 1, { t: 'scruter' });
      q = votent(q, contre(q, q.manche.imposteurs));
      expect(q.manche.bilan!.gagnant).toBe('table');
    }
  });
});

describe('la soirée', () => {
  it('enchaîne les manches, change de question sans compter, accueille un arrivant', () => {
    let p = jusquAuVote(partie(3));
    p = votent(p, contre(p, p.manche.imposteurs));
    p = mancheSuivante(p, { ...question(), cle: 'autre' }, p.options, [{ id: 40, nom: 'Sam', signe: 9 }]);
    expect(p.manche.numero).toBe(2);
    expect(p.manche.participants).toContain(40);
    p = changerQuestion(tousRepondent(p), { ...question(), cle: 'encore' });
    expect(p.manche.numero).toBe(2);
    expect(p.phase).toBe('reponse');
    expect(p.sortis).toEqual(['t:texte', 'autre', 'encore']);
    p = votent(jusquAuVote(p), (id) => [id === 40 ? 1 : 40]);
    expect(terminer(p).phase).toBe('fin');
  });
  it('relit des réglages abîmés', () => {
    expect(relireOptions({ imposteurs: 77, manches: 'x', familles: ['a', 4, 'a'], themes: 3, vote: 'ouvert' })).toEqual({ ...OPTIONS_DEPART, familles: ['a'], vote: 'ouvert' });
    expect(relireOptions(null)).toEqual(OPTIONS_DEPART);
  });
  it('finit toujours, quels que soient les gestes (2000 manches au hasard)', () => {
    const h = new Hasard(42);
    for (let k = 0; k < 2000; k++) {
      const n = 3 + h.entier(10);
      let p = partie(
        n,
        {
          imposteurs: h.choisir<number | 'surprise'>([1, 2, 3, 5, 'surprise']),
          zero: h.pile(),
          commune: h.choisir(['avant', 'apres'] as const),
          derniereChance: h.pile(),
          egalite: h.choisir(['revote', 'personne'] as const),
        },
        h.entier(1e9),
        h.choisir(['texte', 'nombre', 'personne', 'note'] as const),
      );
      for (let pas = 0; p.phase !== 'bilan'; pas++) {
        expect(pas).toBeLessThan(80);
        if (h.entier(40) === 0) p = quitter(p, h.choisir(p.manche.participants));
        else if (p.phase === 'lecture') p = jouer(jouer(p, 1, { t: 'montrer' }), 1, { t: 'scruter' });
        else {
          const id = h.choisir(attendus(p));
          if (h.entier(12) === 0) p = forcer(p, id);
          else if (p.phase === 'reponse') p = jouer(p, id, { t: 'repondre', valeur: p.manche.question.forme === 'texte' ? 'oui' : 1 });
          else if (p.phase === 'chance') p = jouer(p, id, { t: 'deviner', texte: 'je ne sais pas' });
          else {
            const autres = h.melanger(p.manche.candidats.filter((c) => c !== id));
            const nb = combienDesigner(p.manche.aDesigner, p.manche.candidats, id);
            p = jouer(p, id, { t: 'voter', pour: autres.slice(0, nb || 1) });
          }
        }
      }
      for (const j of p.joueurs) expect(j.points).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('les petits outils', () => {
  it('découpent un modèle des deux côtés', () => {
    const m = 'Un [chat|chien] qui [dort|mord]';
    expect(lireModele(m, 0)).toBe('Un chat qui dort');
    expect(lireModele(m, 1)).toBe('Un chien qui mord');
    expect(morceaux(m, 1)[1]).toEqual({ texte: 'chien', autre: 'chat' });
  });
  it('disent les nombres', () => {
    expect(direNombre(1, 'minutes')).toBe('1\u00a0minute');
    expect(direNombre(12500, 'euros')).toBe('12\u202f500\u00a0euros');
    expect(direNombre(1, 'rendez-vous')).toBe('1\u00a0rendez-vous');
    expect(direNombre(3, '')).toBe('3');
  });
});
