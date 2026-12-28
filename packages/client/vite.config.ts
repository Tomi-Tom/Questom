import { fileURLToPath, URL } from 'node:url';

import { configVitestRendu } from '@tombp/arcade/test';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const resoudre = (chemin: string) => fileURLToPath(new URL(chemin, import.meta.url));

// Le socle de test de rendu de la collection (jsdom, doublures de matchMedia
// et d'AudioContext, nettoyage) ; le moteur est lu à la source.
export default defineConfig(
  configVitestRendu({
    plugins: [react()],
    resolve: {
      alias: {
        '@questom/engine/questions': resoudre('../engine/src/questions.ts'),
        '@questom/engine/bibliotheque': resoudre('../engine/src/bibliotheque.ts'),
        '@questom/engine': resoudre('../engine/src/index.ts'),
        '@questom/server/protocole': resoudre('../server/src/protocole.ts'),
      },
    },
    test: { setupFiles: ['./src/tests/preparation.ts'] },
    // En développement, `/ws` est relayé jusqu'au salon local (`npm run dev:salon`, port 3316).
    server: { host: true, port: 5200, proxy: { '/ws': { target: 'ws://localhost:3316', ws: true } } },
    preview: { host: true, port: 5200 },
  }),
);
