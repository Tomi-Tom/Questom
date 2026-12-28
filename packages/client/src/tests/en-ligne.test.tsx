/** Chacun le sien : le fil qui se rouvre, et une page branchée sur un vrai salon. */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { OPTIONS_DEPART } from '@questom/engine';
import type { MessageServeur } from '@questom/server/protocole';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CanalSalon, type EtatCanal } from '../en-ligne/canal.js';
import { EnLigne } from '../en-ligne/EnLigne.js';
import { lirePlace } from '../en-ligne/memoire.js';
import { FauxWS, brancher, dernier } from './faux-salon.js';

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  FauxWS.tous = [];
  FauxWS.surOuverture = null;
  vi.stubGlobal('WebSocket', FauxWS);
  window.history.replaceState(null, '', '/');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('le fil', () => {
  const ouvrir = (demande: ConstructorParameters<typeof CanalSalon>[1]) => {
    const vu: { etat: EtatCanal | null } = { etat: null };
    return { canal: new CanalSalon('ws://salon/ws', demande, (e) => (vu.etat = e)), vu };
  };

  it('ouvre une table, garde la place, et revient avec le jeton après une coupure', () => {
    const { canal } = ouvrir({ creer: true, nom: 'Léa' });
    expect(dernier().url).toBe('ws://salon/ws?creer=1');
    dernier().ouvrir();
    expect(dernier().envoyes[0]).toMatchObject({ t: 'entrer', nom: 'Léa' });
    dernier().recevoir({ t: 'bienvenue', code: 'KZQB', jeton: 'secret' });
    expect(lirePlace()).toEqual({ code: 'KZQB', jeton: 'secret' });
    dernier().close();
    vi.advanceTimersByTime(600);
    expect(dernier().url).toBe('ws://salon/ws?code=KZQB');
    dernier().ouvrir();
    expect(dernier().envoyes[0]).toMatchObject({ t: 'entrer', jeton: 'secret' });
    canal.arreter();
  });

  it('une ligne morte qui se croit ouverte est rouverte', () => {
    const { canal } = ouvrir({ creer: true, nom: 'Léa' });
    dernier().ouvrir();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(dernier().envoyes.at(-1)).toEqual({ t: 'ping' });
    vi.advanceTimersByTime(7000);
    expect(FauxWS.tous).toHaveLength(2);
    canal.arreter();
  });

  it('une table inconnue arrête les tentatives et oublie la place', () => {
    localStorage.setItem('questom.salon', JSON.stringify({ code: 'ZZZZ', jeton: 'x' }));
    const { vu } = ouvrir({ creer: false, code: 'ZZZZ', jeton: 'x' });
    dernier().ouvrir();
    dernier().recevoir({ t: 'erreur', code: 'salon-inconnu', message: 'Aucune table.' });
    vi.advanceTimersByTime(20_000);
    expect(FauxWS.tous).toHaveLength(1);
    expect(vu.etat?.fin?.message).toBe('Aucune table.');
    expect(lirePlace()).toBeNull();
  });
});

describe('une page sur un vrai salon', () => {
  const passer = (ms = 100) => act(() => vi.advanceTimersByTimeAsync(ms));

  it('chacun ne reçoit que sa question, et rien de ce qui arrive ne désigne l’imposteur', async () => {
    localStorage.setItem('questom.options', JSON.stringify({ ...OPTIONS_DEPART, source: 'ecrites', familles: ['quotidien'] }));
    const salon = brancher();
    const autres = ['Karim', 'Jeanne'].map((nom, i) => {
      const recus: MessageServeur[] = [];
      return { nom, cx: `autre${i}`, recus };
    });
    render(<EnLigne entree={{ nom: 'Léa', code: null }} surAccueil={() => undefined} surLocal={() => undefined} adresse="ws://salon/ws" />);
    await passer();
    for (const a of autres) {
      salon.connecter(a.cx, (m) => a.recus.push(structuredClone(m)));
      act(() => salon.recevoir(a.cx, { t: 'entrer', nom: a.nom }));
    }
    await passer();
    expect(document.body.textContent).toContain('Karim');
    fireEvent.click(screen.getByRole('button', { name: /Distribuer les formulaires/ }));
    await passer();

    const vue = (l: MessageServeur[]) => l.filter((m) => m.t === 'etat').at(-1)!.vue.partie!;
    const miens = () => dernier().recus.map((m) => JSON.parse(m) as MessageServeur);
    const tous = [vue(miens()), ...autres.map((a) => vue(a.recus))];
    const questions = tous.map((v) => v.moi!.question);
    // Deux personnes ont la même, une seule a l'autre : personne ne reçoit celle qui n'est pas la sienne.
    expect(new Set(questions).size).toBe(2);
    for (const v of tous) {
      const brut = JSON.stringify(v);
      for (const q of questions) if (q !== v.moi!.question) expect(brut).not.toContain(q);
expect(JSON.stringify({ ...v, options: null })).not.toMatch(/"(modele|cote|imposteurs)":/);
      expect(v.commune).toBeNull();
      expect(v.bilan).toBeNull();
      expect(v.reponses).toEqual([]);
    }

    // On répond, puis la question ne se relit que sous le doigt.
    const nu = (t: string | null) => (t ?? '').replace(/[\s\u00a0\u202f]+/g, '');
    const mienne = nu(tous[0]!.moi!.question);
    expect(nu(document.body.textContent)).toContain(mienne);
    const champ = document.querySelector<HTMLInputElement>('.ligne-reponse input');
    if (champ) fireEvent.change(champ, { target: { value: champ.inputMode === 'numeric' ? '3' : 'des pâtes' } });
    else fireEvent.click(document.querySelector('.notes button, .gens button')!);
    fireEvent.click(document.querySelector('.mains .bouton.ticket')!);
    await passer();
    expect(vue(miens()).attendus).toHaveLength(2);
    expect(nu(document.body.textContent)).not.toContain(mienne);
    const prise = document.querySelector('.relire-prise')!;
    fireEvent.pointerDown(prise, { button: 0 });
    expect(nu(document.body.textContent)).toContain(mienne);
    fireEvent.pointerUp(window);
    expect(nu(document.body.textContent)).not.toContain(mienne);
    // Rien de secret n'est rangé dans l'appareil.
    expect(nu(JSON.stringify({ ...localStorage }))).not.toContain(mienne);
  });
});
