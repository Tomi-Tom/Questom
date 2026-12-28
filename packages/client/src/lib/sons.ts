/** Les bruits du guichet, fabriqués sur place : aucun fichier à charger. */
import { bus, contexte, lireVolume } from '@tombp/arcade';

let bruitBlanc: AudioBuffer | null = null;

interface Souffle {
  f: number;
  q: number;
  duree: number;
  gain: number;
  retard?: number;
}

function souffle(ctx: AudioContext, sortie: AudioNode, s: Souffle): void {
  if (!bruitBlanc) {
    bruitBlanc = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = bruitBlanc.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + (s.retard ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = bruitBlanc;
  const filtre = ctx.createBiquadFilter();
  filtre.type = 'bandpass';
  filtre.frequency.value = s.f;
  filtre.Q.value = s.q;
  const env = ctx.createGain();
  env.gain.setValueAtTime(s.gain, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + s.duree);
  src.connect(filtre).connect(env).connect(sortie);
  src.start(t);
  src.stop(t + s.duree + 0.02);
}

function note(ctx: AudioContext, sortie: AudioNode, f: number, vers: number, duree: number, gain: number, retard = 0, type: OscillatorType = 'triangle'): void {
  const t = ctx.currentTime + retard;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(vers, t + duree);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(env).connect(sortie);
  o.start(t);
  o.stop(t + duree + 0.03);
}

function jouer(son: (ctx: AudioContext, sortie: AudioNode) => void): void {
  const ctx = contexte();
  const sortie = bus();
  if (!ctx || !sortie || lireVolume() <= 0) return;
  try {
    son(ctx, sortie);
  } catch {
    // Un son raté ne doit jamais arrêter la partie.
  }
}

export const sons = {
  /** Une feuille qu'on pose ou qu'on retourne. */
  papier: () =>
    jouer((c, s) => {
      souffle(c, s, { f: 3600, q: 0.7, duree: 0.09, gain: 0.3 });
      souffle(c, s, { f: 2300, q: 0.9, duree: 0.13, gain: 0.24, retard: 0.06 });
    }),
  /** Le formulaire glisse dans le dossier. */
  deposer: () =>
    jouer((c, s) => {
      souffle(c, s, { f: 2600, q: 0.8, duree: 0.12, gain: 0.26 });
      note(c, s, 210, 130, 0.07, 0.24, 0.1, 'sine');
    }),
  /** Le tampon : le bois, puis l'encre qui colle. */
  tampon: () =>
    jouer((c, s) => {
      note(c, s, 150, 62, 0.11, 0.55, 0, 'sine');
      souffle(c, s, { f: 900, q: 0.9, duree: 0.05, gain: 0.4 });
      souffle(c, s, { f: 2600, q: 1.6, duree: 0.05, gain: 0.08, retard: 0.09 });
    }),
  /** Les deux feuilles se décollent. */
  decoller: () =>
    jouer((c, s) => {
      souffle(c, s, { f: 1700, q: 0.7, duree: 0.2, gain: 0.2 });
      souffle(c, s, { f: 3400, q: 0.8, duree: 0.24, gain: 0.22, retard: 0.12 });
      note(c, s, 587, 585, 0.3, 0.13, 0.22);
      note(c, s, 740, 738, 0.45, 0.13, 0.34);
    }),
  /** La sonnette du comptoir. */
  accuse: () =>
    jouer((c, s) => {
      note(c, s, 2093, 2088, 0.9, 0.13, 0, 'sine');
      note(c, s, 3136, 3130, 0.5, 0.05, 0.004, 'sine');
      note(c, s, 5274, 5260, 0.22, 0.03, 0, 'sine');
    }),
  /** Personne. */
  innocent: () =>
    jouer((c, s) => {
      note(c, s, 392, 390, 0.16, 0.22, 0, 'triangle');
      note(c, s, 311, 309, 0.28, 0.22, 0.15, 'triangle');
    }),
  /** C'est à toi : on appelle ton numéro. */
  toi: () =>
    jouer((c, s) => {
      note(c, s, 659, 657, 0.16, 0.16, 0, 'triangle');
      note(c, s, 523, 521, 0.3, 0.16, 0.14, 'triangle');
    }),
  tic: () => jouer((c, s) => note(c, s, 1100, 900, 0.03, 0.12, 0, 'square')),
};
