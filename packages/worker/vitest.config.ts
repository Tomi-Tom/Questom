import { fileURLToPath, URL } from 'node:url';

import { defineConfig } from 'vitest/config';

const ici = (c: string) => fileURLToPath(new URL(c, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@questom/engine/questions': ici('../engine/src/questions.ts'),
      '@questom/engine/bibliotheque': ici('../engine/src/bibliotheque.ts'),
      '@questom/engine': ici('../engine/src/index.ts'),
      '@questom/server': ici('../server/src/lib.ts'),
    },
  },
  test: { globals: true },
});
