/** Démarrage du salon local : `PORT` (3316 par défaut, TBP-016). */

import { creerServeur } from './noeud.js';

const PORT = Number(process.env.PORT ?? 3316);
const HOTE = process.env.HOST ?? '0.0.0.0';

const { http } = creerServeur();
http.listen(PORT, HOTE, () => {
  console.log(`Le salon de Questom écoute sur ws://localhost:${String(PORT)}/ws`);
});
