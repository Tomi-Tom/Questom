# Les règles de Questom, telles que codées

De 3 à 12 joueurs. Tout est dans `packages/engine/src/partie.ts`.

1. **Le formulaire.** Tout le monde reçoit la même question, sauf l'imposteur, qui en a une autre, voisine. Il
   ne le sait pas, et rien ne le lui dit. Il y a toujours strictement moins d'imposteurs que d'autres joueurs.
2. **La réponse.** Quelques mots, un nombre, quelqu'un de la table ou une note de 0 à 10 : la même forme pour
   les deux questions. En ligne, on peut se corriger tant que tout le monde n'a pas répondu.
3. **La lecture.** Toutes les réponses s'affichent avec les prénoms, dans l'ordre de la table. Puis la
   question de la table. L'imposteur comprend à cet instant, et doit se justifier.
4. **Le vote.** On tamponne autant de dossiers qu'il y a d'imposteurs, jamais le sien.
5. **L'égalité.** On revote une fois, entre les personnes à égalité seulement. Encore égalité : elles sont
   sauvées. Avant ce second vote, on ne dit pas si les premiers accusés avaient l'autre question.
6. **Le bilan.** Les deux formulaires l'un sur l'autre, le mot qui change, les imposteurs, les points.

| Points | Pour qui |
| --- | --- |
| 1 par imposteur tamponné | chaque joueur de la table, selon son vote |
| 1 de plus | chaque joueur de la table, si tous les imposteurs sont pris et personne d'autre |
| 3 | un imposteur pas démasqué |
| 2 | un imposteur démasqué qui retrouve la question de la table (dernière chance) |

## Les réglages

En ligne, celui qui tient la table les choisit. Le salon relit chaque valeur : l'inconnu redevient la valeur de départ.

| Réglage | Valeurs (en gras, celle de départ) |
| --- | --- |
| Imposteurs | **1** à 5, ou surprise |
| Parfois, il n'y en a pas | **non**, oui (avec surprise) |
| Manches | 1, **3**, 5, 8, ou sans fin |
| D'où viennent les questions | **un peu des deux**, écrites à la main, ou de la réserve |
| Familles écrites | **toutes sauf les piquantes**, ou celles qu'on coche |
| Thèmes de la réserve | **ceux du quotidien**, ou ceux qu'on coche |
| Temps pour répondre | **libre**, 30, 60 ou 90 s |
| Temps pour discuter | **libre**, 1, 2, 3 ou 5 min |
| La vraie question s'affiche | **avant de discuter**, ou après le vote |
| Dernière chance | **oui**, non (seulement si la question s'affiche après le vote) |
| Vote | **secret**, ou à tampon levé |
| En cas d'égalité | **on revote**, ou personne |

## Les cas à part

- **La surprise.** On tamponne autant de dossiers qu'on veut. Est accusé celui que la moitié de la table a
  tamponné. Un tampon de travers retire 1 point, sans descendre sous zéro. S'il n'y avait personne à trouver,
  ne tamponner personne rapporte 2 points. Quand c'est permis, « personne » sort une fois sur cinq.
- **La question après le vote.** Personne ne sait s'il est l'imposteur, même en votant. Démasqué, il a un seul
  essai pour retrouver la question de la table. Celui qui mène peut compter juste une réponse refusée.
- **Le temps est écoulé.** Ce qui est écrit part tout seul. Rien d'écrit : on joue sans cette réponse.
- **Quelqu'un part.** On joue sans lui. Si c'est un imposteur pas encore démasqué, ou s'il reste moins de trois
  personnes, la manche s'arrête sans points.
- **Passer une question.** Dans le menu, tant que la manche n'est pas finie. Tout le monde en reçoit une autre.
- **Les questions sorties** ne reviennent pas pendant douze heures.

Longueurs : 14 caractères pour un prénom, 40 pour une réponse, 90 pour la question devinée.
