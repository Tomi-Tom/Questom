# Questom

**TBP-016** · La même question pour tous, ou presque. Tout le monde répond à la même question, sauf
quelqu'un qui en a reçu une autre, et qui ne le sait pas. De 3 à 12 joueurs, sur un seul appareil qu'on se
passe, ou chacun le sien. Téléphone, tablette et ordinateur, et on peut mélanger.

- En ligne : https://questom.tombp.fr
- Statut : prêt, à publier
- Dépôt : https://github.com/Tomi-Tom/Questom

## Reprendre en 2 minutes

Prendre **Node 24**. `package.json` annonce « 20 ou plus », mais Vitest et Wrangler, dans les versions
verrouillées, demandent au moins 22.19.

```bash
npm install
npm run build          # d'abord : le salon et les vérifications lisent le moteur compilé
npm run dev            # la page seule, http://localhost:5200 : suffit pour un seul appareil
npm run dev:en-ligne   # la page + le salon local sur le port 3316 : pour jouer chacun sur le sien
```

Avant de livrer :

```bash
npm run typecheck      # les quatre paquets
npm test               # moteur, serveur, worker, page
```

Un envoi sur `mobile` ou `pc` lance tout cela chez GitHub, plus des parties entières dans un vrai navigateur :
une ligne de `verifs/plan.txt` par machine, scripts dans `verifs/questom/`. `local.mjs` joue sur un seul
appareil, `enligne.mjs` ouvre plusieurs appareils mélangés et relit tout ce qu'ils ont reçu, `contenu.mjs`
touche chaque réglage et chaque texte hors partie.

## Où est quoi

```
packages/
  engine/   les règles et les questions, en TypeScript pur, hasard rejouable
  server/   le salon en ligne : qui est assis, qui voit quoi. Partagé avec le worker
  worker/   le salon en production (Cloudflare Worker + Durable Object)
  client/   la page (React, Vite)
docs/       les règles
scripts/    la fabrique des paires de mots
vendor/     copie figée du paquet commun @tombp/arcade
```

À ouvrir en premier :

- **Règles** : `packages/engine/src/partie.ts`
- **Questions écrites à la main** : `packages/engine/src/ecrites.ts`, une ligne par paire
- **Phrases à trou** : `packages/engine/src/gabarits.ts` ; **le tirage** : `questions.ts`
- **La table**, la même dans les deux modes : `packages/client/src/composants/Table.tsx`, `Dossiers.tsx`,
  `Reponse.tsx` (de quoi répondre), `Comparaison.tsx` (les deux formulaires l'un sur l'autre)
- **Un seul appareil** : `ecrans/JeuLocal.tsx`, `lib/memoire.ts`
- **En ligne, côté page** : `en-ligne/EnLigne.tsx`, `canal.ts` ; **côté serveur** : `packages/server/src/salon.ts`,
  `protocole.ts` (messages)
- **Styles** : `styles.css` (le bureau, le papier, les écrans hors partie), `table.css` (la partie)

## Comment ça marche

**Le moteur** est le même dans les deux modes : `jouer(partie, joueur, action)` rend une nouvelle partie,
ou lève une `ErreurQuestom` avec un message prêt à afficher. La page affiche selon `partie.phase` :
`reponse`, `lecture`, `vote`, `chance`, `bilan`, `fin`.

**L'imposteur ne sait pas qu'il l'est.** `vuePour` (`partie.ts`) est le seul filtre : elle donne à chacun sa
question, sans jamais dire laquelle des deux c'est. Tous les formulaires ont la même allure, et la page n'a
aucun moyen de les distinguer avant le bilan.

**Un seul appareil.** Aucun serveur. La partie est rangée dans le navigateur (`questom.partie`) après chaque
geste et reprend après un rechargement. La question n'est dans la page qu'une fois que la bonne personne a
touché « C'est moi ». Appareil tourné, application quittée ou page rechargée : il faut le redire. Ce qui était
écrit attend, sauf après un rechargement.

**En ligne.** Un code de quatre lettres, ou un lien `?salon=CODE`.

1. L'appareil envoie une intention par WebSocket, une connexion qui reste ouverte.
2. **Le salon décide**, avec le moteur, et enregistre son état.
3. Chacun reçoit sa propre vue : sa question seulement, les réponses quand tout le monde a fini, les votes à la fin.

Un jeton (`questom.salon`) rend la place au retour. Après 40 s d’attente, l’hôte peut continuer sans la personne.

## L'univers et les écrans

Le guichet d'une administration bienveillante : bureau céladon, sous-main violet, papier en continu à trous,
carbones rose et vert, tickets jaunes, encre à tampon. Un joueur, c'est un dossier avec sa couleur **et** son
signe (agrafeuse, trombone, tampon). Voter, c'est tamponner un dossier. Au bilan, le formulaire rose glisse
sur le vert : tout coïncide, sauf une case. Polices Archivo et Patrick Hand, livrées avec le jeu ; sons
fabriqués par la page.

`lib/ecran.ts` pose `data-forme` sur la page : `poche` (téléphone et tablette debout), `couche` (téléphone
couché), `table` (ordinateur, tablette couchée : les dossiers sont autour du sous-main).

- **Le clavier du téléphone** ne cache ni la question ni le bouton. `useHauteurVisible` mesure ce qui reste
  visible et pose `data-serre` : la page se resserre à la question, la ligne et le ticket.
- **La comparaison.** `QuestionACase` réserve à la case qui change la place de la plus longue des deux
  versions : les deux feuilles ont la même mise en page et se superposent vraiment.
- **Le clavier de l'ordinateur.** Entrée valide, 0 à 9 donnent une note, M maintenue relit sa question, Échap ferme.

## Les questions

Deux sources, mélangées au départ :

- **340 paires écrites à la main**, en six familles. Une ligne de `ecrites.ts` :
  `t Une odeur qui te [rappelle les vacances|met de bonne humeur]`. La lettre dit la forme de la réponse :
  `t` quelques mots, `n` un nombre, `p` quelqu'un de la table, `o` une note. Les piquantes sont à cocher.
- **La réserve de mots d'Undertom**, glissée dans des phrases à trou. `npm run mots` relit Undertom (rangé à
  côté) : 29 747 paires lues, 12 368 gardées, dont 752 pour tous les jours. Sont écartés les voisins trop
  proches (« guitare sèche » et « guitare électrique » donneraient les mêmes réponses ; ceux du quotidien ont été
  relus un par un, la liste est dans `scripts/trop-proches.json`) et les mots dont le genre ou la nature ne sont pas sûrs : la phrase doit rester en bon français.

Une paire est bonne si une réponse donnée à l'une reste croyable pour l'autre, avec un doute.

## Mise en ligne

- **La page** : Vercel, avec `vercel.json`. `VITE_CHANNEL_URL` y est posée.
- **Le serveur** : le Worker `questom-salon`, à la main, avec `npm run worker:deploy`
  (après `npx wrangler login` une fois).

Variables (noms seulement) : `VITE_CHANNEL_URL` (adresse du serveur), `ORIGINES` (sites admis, dans
`packages/worker/wrangler.jsonc`), `PORT` et `HOST` (salon local).

## Pièges connus

- Un changement du moteur ou de `packages/server` demande de republier **aussi** le worker.
- Si l'adresse du site change, mettre à jour `ORIGINES` et redéployer le worker, sinon il refuse la page.
- **Tout ce qui part vers un joueur passe par `vuePour`** : c'est le seul filtre.
- Un nouveau texte du jeu ne doit jamais dire « tu es l'imposteur », ni changer d'allure pour lui, avant le bilan.
- `reserve-donnees.ts` et `bibliotheque-donnees.ts` sont fabriqués : corriger `scripts/`, puis relancer `npm run mots`.
- Changer une fiche au hub ne change rien ici tant que l'archive de `vendor/` n'est pas remplacée.

## Documentation

- [docs/REGLES.md](docs/REGLES.md) : les règles telles que codées, et les réglages
