/**
 * Les douze dossiers. Une couleur ne suffit pas (on peut les confondre, ou ne pas les voir) :
 * chaque onglet porte aussi un signe, un objet qu'on trouve sur le bureau.
 */
export interface Signe {
  nom: string;
  /** L'onglet : assez sombre pour y écrire en blanc. */
  couleur: string;
  /** Le dessin, au trait, dans un carré de 24. */
  trace: string;
}

export const SIGNES: readonly Signe[] = [
  { nom: 'trombone', couleur: '#b3341f', trace: 'M7 8v8a5 5 0 0 0 10 0V6.5a3.5 3.5 0 0 0-7 0V16a1.6 1.6 0 0 0 3.6 0V8' },
  { nom: 'ciseaux', couleur: '#1d56b0', trace: 'M3.5 18a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M15.5 18a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M7.4 16L17 3.5M16.6 16L7 3.5' },
  { nom: 'plante', couleur: '#2a6b34', trace: 'M7 15.5h10L15.6 21H8.4zM12 15.5V8M12 11c0-4-3-6.5-7.5-6.5C4.5 8.5 7.5 11 12 11M12 9c0-3.5 3-6 7.5-6 0 4-3 6-7.5 6' },
  { nom: 'tampon', couleur: '#6a35a8', trace: 'M9 5a3 3 0 0 1 6 0c0 2.8-1.5 3.8-1.5 6.500H19V16H5v-4.500h5.500C10.5 8.8 9 7.8 9 5zM5 20h14' },
  { nom: 'crayon', couleur: '#a94f08', trace: 'M4 20l1.2-5L16 4.200l3.8 3.800L9 18.800zM13.5 6.700l3.8 3.8' },
  { nom: 'téléphone', couleur: '#0b6a70', trace: 'M3 11c0-6.5 18-6.5 18 0v1.500h-5V10c-2-.8-6-.8-8 0v2.500H3zM6.5 13L5 20h14l-1.5-7M10 16.300a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
  { nom: 'punaise', couleur: '#b41f68', trace: 'M8.5 3.500h7M10 3.500V9l-3.5 4.500h11L14 9V3.500M12 13.500V21' },
  { nom: 'café', couleur: '#6e4424', trace: 'M4 9h12v6a4.5 4.5 0 0 1-4.5 4.500h-3A4.5 4.5 0 0 1 4 15zM16 10.500h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3' },
  { nom: 'lampe', couleur: '#7a5d00', trace: 'M5 21h9M9.5 21L6 11.500l6-5.500M10.5 4.500l4-2.5 6 7-9 3.500z' },
  { nom: 'agrafeuse', couleur: '#2b2d42', trace: 'M3 18.500h18M21 18.500V16a5 5 0 0 0-4.5-5L4 7.500A1 1 0 0 0 3 8.500V12h10M6.5 18.500V15' },
  { nom: 'enveloppe', couleur: '#16688f', trace: 'M3 6h18v13H3zM3.5 6.500L12 14l8.5-7.5' },
  { nom: 'clé', couleur: '#59610f', trace: 'M3.5 15.500a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0-8.4 0M10.7 12.500L20 3.500M16.3 7l3 3M13.3 10l2.4 2.4' },
];

export const signe = (i: number): Signe => SIGNES[((i % SIGNES.length) + SIGNES.length) % SIGNES.length]!;
