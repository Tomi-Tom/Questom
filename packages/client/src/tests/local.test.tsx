/** Un seul appareil : la question ne se voit qu'une fois qu'on a dit que c'était bien soi. */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { OPTIONS_DEPART, attendus, questionCommune, questionDe, type Partie } from '@questom/engine';
import { beforeEach, describe, expect, it } from 'vitest';

import { App } from '../App.js';

const partie = () => JSON.parse(localStorage.getItem('questom.partie')!) as Partie;
const nu = (t: string | null) => (t ?? '').replace(/[\s\u00a0\u202f]+/g, '');
const page = () => nu(document.body.textContent);
const nom = (p: Partie, id: number) => p.joueurs.find((j) => j.id === id)!.nom;
const ticket = () => document.querySelector<HTMLButtonElement>('.mains .bouton.ticket')!;
const versions = (p: Partie) => p.manche.participants.map((id) => nu(questionDe(p.manche, id)));
const rienNeSeLit = () => versions(partie()).every((q) => !page().includes(q));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  sessionStorage.setItem('questom.ecran', '"local"');
  localStorage.setItem('questom.convives', JSON.stringify([{ nom: 'Léa', signe: 0 }, { nom: 'Karim', signe: 1 }, { nom: 'Jeanne', signe: 2 }]));
  localStorage.setItem('questom.options', JSON.stringify({ ...OPTIONS_DEPART, source: 'ecrites', familles: ['quotidien'] }));
});

const distribuer = async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Distribuer les formulaires' }));
  await waitFor(() => expect(screen.getByRole('button', { name: /C’est moi/ })).toBeTruthy(), { timeout: 20_000 });
};
const prendre = () => fireEvent.click(screen.getByRole('button', { name: /C’est moi/ }));
const remplir = (texte: string) => {
  const champ = document.querySelector<HTMLInputElement>('.ligne-reponse input');
  if (champ) fireEvent.change(champ, { target: { value: champ.inputMode === 'numeric' ? '12' : texte } });
  else fireEvent.click(document.querySelector('.notes button, .gens button')!);
};

describe('un seul appareil', () => {
  // Rejoué : la question et l'imposteur changent à chaque fois.
  it.each([1, 2, 3, 4, 5, 6])('chacun ne voit que sa question, et rien ne distingue l’imposteur (partie %i)', async () => {
    await distribuer();
    const allures = new Set<string>();
    for (let i = 0; i < 3; i++) {
      const p = partie();
      const moi = attendus(p)[0]!;
      // L'écran de passage : rien de la personne d'avant, rien de celle qui arrive.
      expect(rienNeSeLit()).toBe(true);
      expect(page()).not.toContain('réponse0');
      expect(screen.getByRole('button', { name: new RegExp(`C’est moi, ${nom(p, moi)}`) })).toBeTruthy();
      prendre();
      const miennes = nu(document.querySelector('.a-remplir .question')!.textContent);
      expect(miennes).toBe(nu(questionDe(p.manche, moi)));
      for (const autre of versions(p).filter((q) => q !== miennes)) expect(page()).not.toContain(autre);
      expect(page()).not.toMatch(/tuesl’imposteur/i);
      expect(ticket().disabled).toBe(true);
      const copie = document.querySelector('.table')!.cloneNode(true) as HTMLElement;
      copie.querySelectorAll('.question, h1, .identite, .dossiers').forEach((e) => e.remove());
      allures.add(copie.innerHTML);
      remplir(`réponse${i}`);
      fireEvent.click(ticket());
    }
    expect(allures.size).toBe(1);
    // Toutes les réponses, avec les prénoms ; pas encore la question.
    expect(partie().phase).toBe('lecture');
    expect(document.querySelectorAll('.fiche .ecrit')).toHaveLength(3);
    expect(rienNeSeLit()).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /Montrer la question/ }));
    expect(page()).toContain(nu(questionCommune(partie().manche)));
    expect(partie().manche.montree).toBe(true);
  }, 30_000);

  it.each(['pagehide', 'orientationchange'])('le formulaire se referme sur « %s », et garde ce qui était écrit', async (evt) => {
    await distribuer();
    prendre();
    remplir('un début');
    act(() => void window.dispatchEvent(new Event(evt)));
    expect(rienNeSeLit()).toBe(true);
    prendre();
    expect(ticket().disabled).toBe(false);
  }, 30_000);

  it('l’application quittée, le formulaire se referme', async () => {
    await distribuer();
    prendre();
    Object.defineProperty(document, 'hidden', { get: () => true, configurable: true });
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    delete (document as { hidden?: boolean }).hidden;
    expect(rienNeSeLit()).toBe(true);
  }, 30_000);

  it('page rechargée pendant qu’on lit : la partie revient, la question non', async () => {
    await distribuer();
    prendre();
    const { cle } = partie().manche.question;
    cleanup();
    render(<App />);
    expect(screen.getByRole('button', { name: /C’est moi/ })).toBeTruthy();
    expect(rienNeSeLit()).toBe(true);
    expect(partie().manche.question.cle).toBe(cle);
  }, 30_000);

  it('le vote se passe de main en main sans montrer celui d’avant', async () => {
    await distribuer();
    for (let i = 0; i < 3; i++) {
      prendre();
      remplir('oui');
      fireEvent.click(ticket());
    }
    fireEvent.click(ticket());
    fireEvent.click(ticket());
    expect(partie().phase).toBe('vote');
    prendre();
    expect(ticket().disabled).toBe(true);
    // Deux dossiers à tamponner : pas le sien.
    const dossiers = document.querySelectorAll('button.dossier');
    expect(dossiers).toHaveLength(2);
    fireEvent.click(dossiers[0]!);
    expect(document.querySelectorAll('.suspect')).toHaveLength(1);
    fireEvent.click(ticket());
    expect(screen.getByRole('button', { name: /C’est moi/ })).toBeTruthy();
    expect(document.querySelectorAll('.suspect, .tampons')).toHaveLength(0);
    prendre();
    expect(document.querySelectorAll('.suspect, .tampons')).toHaveLength(0);
  }, 30_000);
});
