/**
 * Les questions écrites à la main. Une ligne, une paire : ce qui change est entre crochets,
 * « [pour les uns|pour l'autre] ». Le sens est tiré au sort : les deux versions doivent donc
 * se tenir, et une réponse à l'une doit rester croyable pour l'autre.
 *
 * Avant la question, la forme de la réponse : `t` quelques mots, `n` un nombre (`n:euros`),
 * `p` quelqu'un de la table, `o` une note sur 10.
 */
export interface FamilleBrute {
  id: string;
  nom: string;
  aide: string;
  lignes: string;
}

export const FAMILLES_BRUTES: readonly FamilleBrute[] = [
  {
    id: 'quotidien',
    nom: 'Tous les jours',
    aide: 'Le frigo, le réveil, les clés perdues.',
    lignes: `
t Que fais-tu en premier [en rentrant chez toi|en te levant le matin] ?
t Que manges-tu quand tu n'as pas envie de [cuisiner|faire les courses] ?
t Un objet que tu [perds|prêtes] trop souvent
t Un bruit qui [t'agace|t'endort]
t Une odeur qui te [rappelle les vacances|met de bonne humeur]
t Qu'y a-t-il toujours au fond de [ton sac|tes poches] ?
t Ta phrase pour [terminer un appel qui dure|refuser une invitation]
t Un aliment toujours présent dans ton [frigo|placard]
t Une tâche ménagère à confier à [un robot|un enfant de dix ans]
t Que regardes-tu [en mangeant|avant de dormir] ?
t Ton excuse préférée quand tu arrives [en retard|les mains vides]
t Une chose que tu achètes [sans regarder le prix|seulement en promotion]
t Un plat que tu prépares [en dix minutes|quand tu reçois du monde]
t Le pire moment pour [recevoir un appel|avoir le hoquet]
t Que fait-on [dans un ascenseur|dans une salle d'attente] ?
t Que fais-tu quand tu n'arrives pas à [dormir|te concentrer] ?
t Une chose que tu vérifies deux fois avant de [partir en voyage|te coucher]
t Un truc que tu gardes [au cas où|par nostalgie]
t Ce que tu commandes toujours [au restaurant|en livraison]
t La chanson parfaite pour [faire le ménage|un long trajet en voiture]
t Un vêtement que tu ne portes [que chez toi|qu'en vacances]
t La première chose que tu mets dans ta valise pour [la mer|la montagne]
t Une chose qu'on trouve dans [toutes les cuisines|tous les bureaux]
t Un sujet dont on parle trop [au travail|en famille]
t Quelque chose qu'on oublie toujours [en vacances|au supermarché]
t Un geste que tu fais [en réfléchissant|quand tu t'ennuies]
t Ta boisson idéale [au petit-déjeuner|quand tu es malade]
t Que fais-tu en même temps que [tu marches|tu téléphones] ?
t Que fais-tu quand [Internet ne marche plus|il pleut tout le week-end] ?
t Un endroit où tu pourrais [t'endormir|attendre une heure sans te plaindre]
t Une chose qu'il vaut mieux acheter [d'occasion|en double]
t Que réponds-tu à [« Ça va ? »|« Tu fais quoi ce soir ? »]
t Une bonne raison de [changer de trottoir|faire demi-tour]
t Un aliment qu'on finit toujours par manger avec [les doigts|une cuillère]
t Une chose qui devrait être [gratuite|interdite le dimanche]
t Un objet qui marche mieux quand on [tape|souffle] dessus
t Ce qui te fait sortir du lit [un dimanche|un lundi]
t Que fais-tu [pendant les publicités|quand l'eau des pâtes chauffe] ?
t Quelque chose qui n'est jamais [à la bonne taille|à la bonne température]
t Ce que tu regardes en premier [chez quelqu'un|dans un hôtel]
t Une petite chose qui [gâche|sauve] une journée
t Le plat à éviter [avant un rendez-vous|en voiture]
n:heures À quelle heure [te lèves-tu|déjeunes-tu] le dimanche ?
n:minutes Combien de minutes passes-tu [sous la douche|à te brosser les dents] le matin ?
n Combien de [chaises|coussins] y a-t-il chez toi ?
n:minutes Combien de minutes peux-tu [faire la queue|écouter une musique d'attente] sans râler ?
n Combien de [miroirs|verres] y a-t-il chez toi ?
n Combien de fois par semaine [manges-tu des pâtes|fais-tu la vaisselle] ?
n:heures Combien d'heures par jour passes-tu [sur ton téléphone|sur une chaise] ?
n Combien de fois par matin [regardes-tu l'heure|dis-tu « encore cinq minutes »] ?
n Combien [de messages envoies-tu|d'appels passes-tu] par jour ?
n Combien de paires de [chaussures|chaussettes] as-tu ?
n:euros Combien d'euros mets-tu au maximum dans [un repas au restaurant|une paire de chaussures] ?
n:minutes Combien de minutes tiens-tu sans [parler|regarder ton téléphone] ?
n:jours Au bout de combien de jours [jettes-tu un reste de pâtes|changes-tu tes draps] ?
n Combien de [clés|cartes] as-tu sur toi aujourd'hui ?
o Sur 10, à quel point aimes-tu [faire les courses|faire la cuisine] ?
o Sur 10, à quel point ton logement est-il [rangé|confortable] en ce moment ?
o Sur 10, ton niveau en [cuisine|bricolage]
o Sur 10, à quel point le [lundi matin|changement d'heure] te pèse-t-il ?
o Sur 10, ton talent pour [garder une plante en vie|plier un drap-housse]
o Sur 10, l'importance [du petit-déjeuner|de la sieste] dans ta vie
o Sur 10, à quel point tu dors bien [chez toi|en voyage]
p Qui, à cette table, a [le sac le plus lourd|le téléphone toujours déchargé] ?
p Qui, à cette table, [se lève le plus tôt|répond le plus vite aux messages] ?
p Qui, à cette table, [cuisine le mieux|mange le plus vite] ?
p Qui, à cette table, passe le plus de temps [dans la salle de bains|à chercher ses clés] ?
p Qui, à cette table, [parle à ses plantes|chante sous la douche] ?
p Qui, à cette table, [lit les notices jusqu'au bout|monte un meuble sans la notice] ?
`,
  },
  {
    id: 'table',
    nom: 'La table et les amis',
    aide: 'Ce que vous pensez les uns des autres.',
    lignes: `
p Qui, à cette table, appellerais-tu [en cas de panne|pour porter un canapé] ?
p Qui, à cette table, survivrait le plus longtemps [sur une île déserte|au premier jour des soldes] ?
p Qui, à cette table, ferait [le meilleur président|le pire président] ?
p Qui, à cette table, [garde le mieux un secret|ment le mieux] ?
p Qui, à cette table, finira [célèbre|en prison] ?
p Qui, à cette table, [arrive toujours en retard|part toujours en dernier] ?
p Qui, à cette table, pourrait [adopter dix chats|ouvrir un restaurant] ?
p Qui, à cette table, choisirais-tu pour [un long voyage en voiture|un jeu télévisé] ?
p Qui, à cette table, [pleure devant les films|rit au mauvais moment] ?
p Qui, à cette table, donne les meilleurs [conseils|cadeaux] ?
p Qui, à cette table, [se perd même avec un plan|oublie les prénoms] ?
p Qui, à cette table, serait le plus dangereux avec [une perceuse|un karaoké] ?
p Qui, à cette table, [change d'avis le plus souvent|a toujours raison] ?
p Qui, à cette table, tiendrait le moins longtemps [sans téléphone|sans parler] ?
p Qui, à cette table, ferait un excellent [espion|professeur] ?
p Qui, à cette table, enverrais-tu [négocier un prix|t'excuser à ta place] ?
p Qui, à cette table, [raconte le mieux une histoire|exagère le plus] ?
p Qui, à cette table, aurait [le journal intime le plus drôle|la maison la mieux rangée] ?
p Qui, à cette table, [mangerait le dernier gâteau sans demander|goûterait un plat inconnu les yeux fermés] ?
p Qui, à cette table, serait le premier à [paniquer|faire une blague] dans un ascenseur bloqué ?
p Qui, à cette table, voudrais-tu comme [voisin|patron] ?
p Qui, à cette table, [dormirait n'importe où|se réveille de mauvaise humeur] ?
p Qui, à cette table, mérite [des vacances|une amende] ?
p Qui, à cette table, [danse le mieux|croit danser le mieux] ?
p À qui, à cette table, confierais-tu [ton chien|ton mot de passe] pour une semaine ?
p Avec qui, à cette table, voudrais-tu échanger [ta vie|ta garde-robe] pendant un jour ?
p Qui, à cette table, [gagnerait aux échecs|tricherait aux échecs] ?
p Qui, à cette table, serait [le méchant|le héros] dans un film ?
t Une phrase qu'on entend toujours [dans notre groupe|à une réunion de famille]
t La meilleure raison d'annuler [une soirée|un coup de main pour un déménagement]
t Un sujet qui fait durer [les repas|les disputes] entre amis
t Ce qu'on apporte à [un dîner|un pique-nique]
t La qualité la plus importante chez [un ami|un colocataire]
t Le défaut qu'on pardonne le plus facilement à [un ami|un voisin]
t Un cadeau qui fait [toujours plaisir|semblant de faire plaisir]
t Une activité idéale pour [faire connaissance|se réconcilier]
t Un nom d'équipe pour [cette table|un club de pétanque]
t Un mot [que cette table|qu'un enfant de cinq ans] utilise trop
t Ce qui rend une soirée [réussie|interminable]
t Le meilleur endroit pour [fêter un anniversaire|annoncer une mauvaise nouvelle]
t Une règle que tout le monde devrait suivre [à table|en voiture]
t Ce qu'on dit quand [un cadeau ne plaît pas|un plat n'est pas bon]
t Que fais-tu si tu casses quelque chose [chez un ami|dans un magasin] ?
t Un jeu qui [finit toujours en dispute|ne finit jamais]
t La première chose qu'on remarque chez [cette table|une équipe de rugby]
t Un compliment à faire à [quelqu'un d'ici|son patron]
t Une chose à ne jamais faire [chez les autres|pendant un mariage]
n Combien de personnes d'ici pourraient [te porter|te battre à la course] ?
n Combien d'amis inviterais-tu à [ton anniversaire|un week-end à la campagne] ?
n:minutes Au bout de combien de minutes de retard [faut-il prévenir|pars-tu sans attendre] ?
n:euros Combien d'euros prêterais-tu [à un ami|à un collègue] sans poser de question ?
n Combien de numéros de téléphone [connais-tu par cœur|n'appelles-tu jamais] ?
n:jours Combien de jours pourrais-tu vivre [avec toute cette table|dans une tente] ?
o Sur 10, à quel point cette table est-elle [bruyante|organisée] ?
o Sur 10, ta capacité à [garder un secret|garder ton sérieux]
o Sur 10, à quel point es-tu [facile à vivre|facile à faire rire] ?
o Sur 10, ton talent pour [mentir|deviner quand on te ment]
o Sur 10, à quel point aimes-tu [les surprises|qu'on chante pour ton anniversaire] ?
o Sur 10, tes chances de [gagner la prochaine manche|rater ton prochain train]
`,
  },
  {
    id: 'nombres',
    nom: 'Des nombres',
    aide: 'Il faut estimer. Les écarts font parler.',
    lignes: `
n Combien [de bonbons|d'œufs durs] peux-tu manger d'affilée ?
n Dans combien de [pays|zoos] as-tu déjà mis les pieds ?
n Combien de [livres|films] as-tu finis cette année ?
n Combien de [pompes|sauts à la corde] peux-tu faire d'affilée ?
n:heures Combien d'heures de sommeil te faut-il pour [être en forme|survivre à une réunion] ?
n:ans À quel âge devient-on [adulte|vieux] ?
n:ans À quel âge devrait-on [apprendre à nager|avoir son premier téléphone] ?
n:euros Combien d'euros vaut [un bon croissant|un bon sandwich] ?
n:euros Combien d'euros faudrait-il te donner pour [te raser la tête|manger un ver de terre] ?
n:minutes Combien de minutes dure une [bonne sieste|bonne réunion] ?
n:heures Combien d'heures peux-tu [conduire|marcher] sans pause ?
n Combien [de marches|d'étages] montes-tu avant d'être à bout de souffle ?
n Combien de [mails|photos] y a-t-il dans ton téléphone ?
n Combien de fois as-tu [déménagé|changé de coiffure] dans ta vie ?
n:kilomètres À combien de kilomètres habites-tu de [ton lieu de naissance|la mer] ?
n:minutes En combien de minutes peux-tu [faire ta valise|manger une pizza] ?
n Combien de langues sais-tu [parler|reconnaître à l'oreille] ?
n Combien de [parapluies|chaussettes] as-tu pu perdre dans ta vie ?
n Combien de [cafés|verres d'eau] bois-tu par jour ?
n:degrés À partir de combien de degrés [mets-tu un manteau|te baignes-tu] ?
n:ans Combien d'années peut-on garder [un matelas|un téléphone] ?
n:euros Combien d'euros dépenses-tu par mois en [croissants|abonnements] ?
n:jours Combien de jours de vacances de suite faut-il pour [oublier le travail|s'ennuyer] ?
n:minutes Combien de minutes faut-il pour cuire [des pâtes|un poulet] ?
n Combien de personnes faut-il pour [une bonne fête|une bonne partie de cartes] ?
n Combien de fois par an vas-tu [au cinéma|chez le dentiste] ?
n Combien de [plantes|horloges] y a-t-il chez toi ?
n Combien de chansons connais-tu [par cœur|en langue étrangère] ?
n:heures Combien d'heures à l'avance arrives-tu [à l'aéroport|à la gare] ?
n Combien de [tartines|crêpes] manges-tu quand tu as très faim ?
n:minutes Combien de minutes tiendrais-tu dans [un bain glacé|une pièce pleine d'araignées] ?
n Combien de fois par semaine [appelles-tu quelqu'un de ta famille|dis-tu « je suis fatigué »] ?
n:euros À partir de combien d'euros trouves-tu [un tee-shirt trop cher|une pizza trop chère] ?
n Combien de chats faut-il avoir pour que ce soit [assez|trop] ?
n:minutes Combien de minutes laisses-tu passer avant de [répondre à un message|renvoyer un message] ?
n:ans Quel âge aimerais-tu avoir [pour toujours|pendant une journée] ?
n:ans Quel âge as-tu [dans ta tête|le lundi matin] ?
n Combien de [boutons|poches] y a-t-il sur tes habits, là, maintenant ?
n Combien de fois as-tu regardé [ton film préféré|la même série] ?
n Combien de [stylos|chargeurs] y a-t-il chez toi ?
n:minutes Combien de minutes peut durer [un discours de mariage|un opéra] avant l'ennui ?
n Combien d'épisodes peux-tu enchaîner [un soir de semaine|un dimanche de pluie] ?
n:jours Combien de jours peux-tu porter le même [jean|tee-shirt] ?
n Combien de fois par jour ouvres-tu [ton frigo|ta fenêtre] ?
n Combien de [glaces|barbecues] par été, c'est raisonnable ?
n:ans Jusqu'à quel âge peut-on [croire au Père Noël|dormir avec une peluche] ?
n:heures Combien d'heures dure [un repas de famille|un bon mariage] ?
n:minutes Combien de minutes marcherais-tu pour [du pain|le meilleur gâteau du monde] ?
n Combien de paires de chaussures emportes-tu pour [un week-end|un mois de voyage] ?
n Combien de réveils te faut-il pour [un lundi|un départ à cinq heures] ?
`,
  },
  {
    id: 'absurde',
    nom: 'N’importe quoi',
    aide: 'Des dragons, des fromages qui parlent, des lois idiotes.',
    lignes: `
t Que ferait [un pingouin|un vampire] de ses vacances ?
t Que dirait [ton frigo|ton canapé] s'il pouvait parler ?
t Un superpouvoir [inutile|parfait pour tricher]
t Le nom d'un parfum pour [chiens|robots]
t Une loi absurde à voter pour [les pigeons|les voisins]
t Que mettrais-tu dans un musée [de l'ennui|des petites catastrophes] ?
t Un métier [qui n'existe pas encore|à confier à un chat]
t La pire chose à trouver [dans un sandwich|sous ton lit]
t Que cache vraiment [la Lune|le chat des voisins] ?
t Une question à poser à [un extraterrestre|un poisson rouge]
t Le titre du livre que tu écrirais sur [les chaussettes perdues|ta dernière sieste]
t Que vendrait-on dans un distributeur [en enfer|au paradis] ?
t Un objet à [marier avec un parapluie|envoyer dans l'espace]
t Une excuse pour rater [la fin du monde|le mariage d'un dragon]
t Le petit nom que donnerait un pirate à [son perroquet|sa jambe de bois]
t Que ferais-tu si tu étais invisible [dans une banque|dans un supermarché] ?
t Le premier geste d'un [mammouth|fantôme] qui se réveille en ville
t Une épreuve à ajouter aux Jeux olympiques [des paresseux|des grands-parents]
t Ce qu'un [ogre|astronaute] mange au goûter
t Le cri de guerre d'une armée de [canards|boulangers]
t Un sport à pratiquer [en pyjama|avec une pastèque]
t Un ingrédient secret pour [une potion d'amour|une soupe qui endort]
t Que peut-on faire avec [mille cuillères|un éléphant pendant une heure] ?
t Une raison d'avoir peur [des escargots|des coussins]
t La devise d'un pays peuplé de [chats|distraits]
t Ce qu'on entendrait à la radio [des taupes|des nuages]
t Une tradition pour la journée mondiale [des orteils|de la purée]
t Que ferait un roi [s'il était coincé dans un ascenseur|s'il perdait sa couronne] ?
t Le pire cadeau à faire à [un dragon|une sorcière]
t Le nom d'un groupe de rock formé par [des moutons|des dentistes]
t Une chose qu'on ne devrait jamais dire à [un volcan|un cheval]
t La première chose à faire si [tu te réveilles minuscule|ton chat se met à parler]
t Un objet qui ferait un très bon [président|colocataire]
t Un bruit pour remplacer [les klaxons|les applaudissements]
t La vraie raison pour laquelle [les dinosaures ont disparu|les chaussettes disparaissent]
t Un slogan pour vendre [de l'air en boîte|une chaise à trois pieds]
t Ce qu'on trouve au bout [d'un arc-en-ciel|du couloir de l'administration]
t Un animal qu'on devrait [mettre en équipe de foot|laisser conduire le bus]
t Le règlement d'une piscine pour [hippopotames|fantômes] : premier article
t Une insulte très polie pour [un moustique|une imprimante]
t Le plat du jour dans un restaurant pour [loups-garous|nuages]
t Que ferait-on toute la journée si [le travail était interdit|la nuit durait un mois] ?
n Combien de canards faut-il pour [arrêter un bus|gouverner un village] ?
n:minutes Combien de minutes tiendrais-tu face à [une oie en colère|un enfant qui demande pourquoi] ?
n:euros Combien d'euros pour [louer un dragon une journée|acheter un nuage] ?
n:ans Quel âge a [le plus vieux fantôme|le plus vieux yaourt] du quartier ?
n Combien de bras faudrait-il pour [faire le ménage|faire un vrai câlin] ?
n:kilos Combien de kilos pèse [un secret|un cauchemar d'éléphant] ?
n Combien de pingouins tiennent dans [une baignoire|un ascenseur] ?
n:minutes Au bout de combien de minutes [un zombie s'ennuie-t-il|un robot se vexe-t-il] ?
n Combien de vœux faudrait-il à un [génie|enfant] pour tout gâcher ?
n Combien de fromages faut-il pour [construire une cabane|acheter une île] ?
o Sur 10, tes chances face à [un kangourou|un cygne] en combat loyal
o Sur 10, à quel point ferais-tu [un bon fantôme|un bon meuble] ?
o Sur 10, à quel point fait-on confiance à [un pigeon|un GPS] ?
o Sur 10, la dangerosité [d'une grand-mère pressée|d'une chèvre curieuse]
o Sur 10, ton envie de vivre [sous la mer|dans un arbre]
o Sur 10, ta résistance [aux chatouilles|à un vendeur de matelas]
p Qui, à cette table, a été [un chat|une plante] dans une vie passée ?
p Qui, à cette table, [parle en secret aux pigeons|dirige le monde en secret] ?
p Qui, à cette table, serait élu roi des [grenouilles|pirates] ?
p Qui, à cette table, se ferait [adopter par des loups|expulser d'un zoo] ?
p Qui, à cette table, ferait le meilleur [épouvantail|dompteur de lions] ?
p Qui, à cette table, sacrifierais-tu en premier à [un dragon|une foule de touristes] ?
p Qui, à cette table, pourrait se battre avec [une porte tournante|un ours] ?
p Qui, à cette table, le [chat du quartier|facteur] préfère-t-il ?
p Qui, à cette table, a sûrement [un jumeau caché|un trésor caché] ?
`,
  },
  {
    id: 'souvenirs',
    nom: 'Souvenirs',
    aide: 'L’école, les vacances, les bêtises.',
    lignes: `
t Un jeu auquel tu jouais [dans la cour|chez tes grands-parents]
t Le goûter de ton enfance [après l'école|à la plage]
t Une bêtise que tu faisais [à l'école|en vacances]
t Le métier que tu voulais faire [à six ans|à quinze ans]
t Un dessin animé de ton enfance que tu [regardais en boucle|trouvais effrayant]
t Une chose qui te faisait peur [dans le noir|chez le docteur]
t Un objet que tu [collectionnais|voulais à tout prix] dans ton enfance
t La matière que tu [préférais|redoutais] à l'école
t Ce que tu disais pour [ne pas aller à l'école|te coucher plus tard]
t Un plat que tu [détestais|réclamais] dans ton enfance
t Le meilleur endroit pour [se cacher|jouer] quand tu avais huit ans
t Un vêtement que tu portais [à l'école|pour les grandes occasions] dans ton enfance
t La chanson de ton [premier été entre amis|dernier voyage]
t Un cadeau que tu as [adoré|vite oublié] dans ton enfance
t Ce que tu faisais [pendant les longs trajets|le dimanche après-midi] dans ton enfance
t Une chose que tu croyais dur comme fer [à cinq ans|à douze ans]
t Quelque chose que tu as [cassé|perdu] et caché à tes parents
t Un lieu de vacances où tu [retournerais demain|ne remettras jamais les pieds]
t La première chose que tu as achetée avec [ton argent de poche|ton premier salaire]
t Une phrase que répétaient [tes parents|tes professeurs]
t Un surnom qu'on donnait [aux copains|aux profs]
t Le plus beau souvenir de [neige|plage]
t Une odeur qui te rappelle [l'école|une maison de vacances]
t La pire chose mangée [à la cantine|en voyage]
t Une photo de toi que tu [caches|montres à tout le monde]
t Un film qui t'a fait [pleurer|peur] dans ton enfance
t Ce qu'il y avait dans [ta trousse|tes poches] à dix ans
t Une chose que tu faisais mieux [à dix ans|l'année dernière]
t Ton premier souvenir [de sport|de spectacle]
t Une chose de ton enfance [qui a disparu|que tu utilises encore]
n:ans À quel âge as-tu [appris à faire du vélo|perdu ta dernière dent de lait] ?
n:ans À quel âge as-tu [dormi loin de chez toi|voyagé sans tes parents] pour la première fois ?
n:ans À quel âge as-tu [fait ton premier gâteau|payé ton premier restaurant] ?
n:ans À quel âge as-tu eu ton premier [téléphone|chagrin d'amour] ?
n Combien de fois as-tu eu [un plâtre|une punition] ?
n À combien d'heures de [colle|cours séchés] estimes-tu ta scolarité ?
n:ans De quel âge date ton plus vieux [souvenir|ami] ?
n Combien de fois as-tu [changé d'école|copié sur ton voisin] ?
o Sur 10, ton côté [sage|bavard] à l'école
o Sur 10, à quel point tes [premières vacances entre amis|dernières vacances] étaient réussies
o Sur 10, à quel point aimais-tu [la cantine|le sport à l'école] ?
o Sur 10, ta fierté devant [tes dessins d'enfant|tes photos de classe]
p Qui, à cette table, était sûrement [le chouchou du professeur|le clown de la classe] ?
p Qui, à cette table, aurais-tu choisi [en premier au foot|pour copier en contrôle] ?
p Qui, à cette table, [faisait le mur|dormait avec une veilleuse] ?
p Avec qui, à cette table, as-tu [le plus de souvenirs|le moins de points communs] ?
p Qui, à cette table, a gardé [tous ses bulletins de notes|son doudou] ?
p Qui, à cette table, devait être un enfant [adorable|épuisant] ?
`,
  },
  {
    id: 'piquant',
    nom: 'Piquant',
    aide: 'Rendez-vous, petits mensonges, flirt. Entre adultes.',
    lignes: `
t Le pire endroit pour [un premier rendez-vous|une rupture]
t Une chose à ne jamais dire [au premier rendez-vous|au réveil à côté de quelqu'un]
t Un message à ne jamais envoyer [à son ex|à son patron] à trois heures du matin
t Un détail physique qui te fait [craquer|fuir]
t Ce que tu fais pour [séduire|te remettre d'une rupture]
t Une excuse pour [écourter un rendez-vous|ne pas rester dormir]
t Un mensonge que tout le monde dit [en amour|sur son CV]
t Un parfum de glace qui décrirait [ta vie amoureuse|ton dernier baiser]
t Le moment idéal pour [un premier baiser|dire « je t'aime »]
t Une musique pour [un slow collé serré|une rupture]
t Un surnom qu'on donne à [son amoureux|son amant]
t Une chose que tu caches quand [quelqu'un vient dormir chez toi|tes parents viennent chez toi]
t La meilleure façon de [draguer|se faire pardonner]
t Une tenue pour [plaire|semer la panique] en soirée
t Ce qui se passe à une soirée [après minuit|quand il n'y a plus de musique]
t Un endroit étonnant pour [s'embrasser|s'endormir à deux]
t La pire chose à découvrir [dans la salle de bains|dans le téléphone] de quelqu'un qui te plaît
t Un défaut qu'on ne voit [qu'après trois mois|que chez son ex]
t Le mot que tu utilises pour [dire non gentiment|dire oui sans en avoir l'air]
t Une chose que tu ne ferais qu'[en vacances|avec les lumières éteintes]
t Le meilleur compliment à recevoir [au lit|à une soirée]
t Ce qu'on regarde en premier sur [une photo de profil|quelqu'un qui entre dans un bar]
t Un cadeau pour [une première nuit|un premier anniversaire] à deux
n:rendez-vous Au bout de combien de rendez-vous peut-on [rester dormir|rencontrer les parents] ?
n:minutes Combien de minutes dure [un baiser parfait|un premier rendez-vous raté] ?
n:jours Combien de jours attends-tu avant [de rappeler quelqu'un qui te plaît|d'avouer que quelqu'un te plaît] ?
n Combien de fois as-tu eu [un coup de foudre|envie de recontacter un ex] ?
n Combien de personnes as-tu [embrassées|trouvées très à ton goût] dans ta vie ?
n:ans Quelle différence d'âge est [trop grande|idéale] dans un couple ?
n:heures À quelle heure une soirée devient-elle [intéressante|dangereuse] ?
n:minutes Combien de minutes passes-tu à [te préparer pour un rendez-vous|regretter un mauvais rendez-vous] ?
o Sur 10, tes talents [de séduction|au lit]
o Sur 10, ton côté [jaloux|romantique]
o Sur 10, ton dernier [baiser|rendez-vous]
o Sur 10, à quel point ton historique de messages est [compromettant|romantique]
o Sur 10, ta résistance à [une tentation|une déclaration en public]
o Sur 10, à quel point aimes-tu [qu'on te drague|draguer]
p Qui, à cette table, [embrasse le mieux|drague le mieux], à ton avis ?
p Qui, à cette table, a [le plus de secrets|le plus d'ex] ?
p Qui, à cette table, pourrait [se marier à Las Vegas|avoir deux vies] ?
p Qui, à cette table, enverrait un message [à son ex|très osé] ce soir ?
p Qui, à cette table, serait le pire [compagnon de rendez-vous|complice de mensonge] ?
p Qui, à cette table, [s'est déjà baigné tout nu|s'est déjà sauvé au petit matin] ?
p Qui, à cette table, te ferait [le plus rougir|le plus rire] en rendez-vous ?
p Qui, à cette table, a le regard le plus [charmeur|fuyant] ?
p Qui, à cette table, [flirte sans s'en rendre compte|tombe amoureux chaque semaine] ?
p À qui, à cette table, demanderais-tu [un conseil d'amour|de choisir ta tenue de rendez-vous] ?
`,
  },
];
