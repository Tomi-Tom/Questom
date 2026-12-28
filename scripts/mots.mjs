/**
 * Fabrique la réserve de Questom à partir de celle d'Undertom.
 *
 *   npm run mots                         (Undertom rangé à côté de Questom)
 *   npm run mots -- ../autre/Undertom
 *
 * Undertom range ses mots par paires de voisins : c'est exactement ce qu'il faut ici, un mot
 * pour la table et l'autre pour l'imposteur. Deux fichiers en sortent :
 *
 *  - `reserve-donnees.ts` : les thèmes du quotidien. Chaque mot y porte son genre, relu à la
 *    main dans `genres.json`, et chaque paire sa « nature » (une bête, un objet, un lieu…) :
 *    c'est elle qui décide des phrases de `gabarits.ts` où la paire peut entrer.
 *  - `bibliotheque-donnees.ts` : les thèmes précis (mangas, chansons, films…). Ces mots-là
 *    sont cités entre guillemets, sans article : tous entrent, sans rien savoir d'eux.
 *
 * Un mot d'Undertom inconnu de `genres.json` arrête le script : il faut lui donner un genre.
 * Le résultat est enregistré dans le dépôt, le jeu n'a jamais besoin d'Undertom pour tourner.
 */
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const undertom = path.resolve(process.argv[2] ?? '../Undertom');
const vers = (f) => path.resolve('packages/engine/src', f);

const r = await build({ entryPoints: [path.join(undertom, 'packages/engine/src/mots.ts')], bundle: true, format: 'esm', write: false, logLevel: 'error' });
const u = await import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`);
const propre = (m) => m.replace(/'/g, '’').trim();
const L = (s) => new Set(s.split('|').map((x) => x.trim()));

// ─── Les genres ───
const genres = new Map();
for (const [g, l] of Object.entries(JSON.parse(fs.readFileSync('scripts/genres.json', 'utf8')))) for (const m of l.split('|')) genres.set(m, g);
/** Un h aspiré, un y ou un « ou » qui refuse l'élision : le hérisson, le yaourt, le ouistiti. */
const ASPIRES = /^(hach|hai|hall|halo$|hamac|hamburger|hameau|hammam|hamster|hanche|hand|hangar|hanneton|haïku|hareng|haricot|harpe|hashtag|haut|heaume|hennin|héraut|hérisson|héron|héros|herse|hêtre|hibou|hip-hop|hockey|homard|hongrie|honte|hoquet|hors-|hot-dog|houle|houmous|houppette|hublot|huit|husky|hutte|halte|hollandaise|ouistiti|ukulélé)/i;
/** Des noms communs qui gardent leur majuscule. */
const MAJUSCULES = /^([^ ]?[A-Z0-9]{2,}|QR code|Viking|Gaulois|Néandertalien|Homo sapiens|Père Noël)/;
const MUETS = /^(haltères|haltérophilie)$/i;
function code(brut) {
  const m = propre(brut);
  const g = genres.get(m);
  if (!g) throw new Error(`Genre inconnu : « ${m} ». L'ajouter dans scripts/genres.json.`);
  if (g === '-') return null;
  const garde = (/^[nFM]/.test(g) && !/^(Midi|Minuit|Décembre|Janvier)$/.test(m)) || MAJUSCULES.test(m) || g === 'FP' || g === 'MP';
  const nu = garde ? m : m[0].toLowerCase() + m.slice(1);
  const lettre = g.length === 2 ? 'p' : g.toLowerCase();
  const aspire = ASPIRES.test(m) && !MUETS.test(m);
  return `${/^[FM]/.test(g) ? '!' : ''}${aspire ? lettre.toUpperCase() : lettre}${nu}`;
}

// ─── Les natures ───
const NATURE = { cuisine: 'A', desserts: 'A', fromages: 'A', 'fruits-legumes': 'A', boissons: 'A', animaux: 'B', ferme: 'B', marins: 'B', insectes: 'B', oiseaux: 'B', maison: 'O', ustensiles: 'O', vetements: 'O', objets: 'O', bricolage: 'O', lieux: 'L', meteo: 'C', 'pays-villes': 'V', metiers: 'M', emotions: 'E', prehistoire: 'B' };
/** Une paire dont un mot est dans la liste sort de la nature de son thème et ne garde que les phrases qui vont partout. */
const HORS = {
  cuisine: L('Déjeuner|Dîner|Petit-déjeuner|Brunch|Entrée|Plat principal'),
  fromages: L('Fromagerie|Crèmerie|Laiterie'),
  boissons: L('Théière|Paille|Thermos|Biberon|Glaçon|Sachet de thé'),
  animaux: L('Tanière|Safari'),
  ferme: L('Collier|Niche|Étable|Poulailler|Bocal|Croquettes|Foin|Miaulement|Aboiement|Épouvantail|Mangeoire|Grange|Bergerie|Bêlement|Litière|Fourrage|Basse-cour'),
  marins: L('Algue|Corail|Nageoire|Branchies|Plancton|Krill'),
  insectes: L('Ruche|Toile d’araignée|Reine|Dard|Moustiquaire|Antenne|Nid de guêpes|Miel|Larve|Asticot|Essaim|Gendarme|Cocon|Lente'),
  oiseaux: L('Œuf|Plume|Nid|Migration|Volière|Nichoir|Gazouillis'),
  maison: L('Grenier|Balcon|Toilettes|Chambre|Garage|Maison|Cuisine|Jardin|Toit|Salon|Appartement|Parquet|Voisin|Ménage|Moquette|Chauffage|Rez-de-chaussée|Couloir|Papier peint|Déménagement|Buanderie|Loft|Lambris|Débarras|Palier|Plinthe|Immeuble|Villa|Chambre d’amis|Porte|Porte d’entrée|Cabane|Penderie|Escalier|Cheminée'),
  ustensiles: L('Papier aluminium|Vaisselle'),
  vetements: L('Laine|Soie|Taille|Poche'),
  objets: L('Dentifrice|Colle|Bougie parfumée|Photo|Ballon de baudruche'),
  bricolage: L('Papier de verre|Ciment|Peinture|Carrelage|Enduit|Mortier|Contreplaqué|Colle à bois|Vernis|Joint|Laine de verre|Crépi|Gouttière|Établi'),
  lieux: L('Piscine|Rue|Trottoir|Quartier|Pont|Gratte-ciel|Place|Ruelle|Boulevard|Parking|Ville|Château d’eau|Beffroi|Port|Musée|Parc national'),
  meteo: L('Bottes de pluie|Baromètre|Ombrelle|Température|Bulletin météo|Manche à air|Ciré|Anticyclone|Pluviomètre'),
  emotions: L('Fatigue'),
  prehistoire: L('Grotte|Pierre|Hutte|Préhistoire|Feu de bois|Chasseur|Tribu|Paléontologue|Âge de pierre|Menhir|Peau de bête|Œuf de dinosaure|Ambre|Agriculture|Homo sapiens|Âge du bronze|Chaman|Peau|Pinceau|Fossile|Glaciation|Totem|Homme des cavernes|Caverne|Silex|Peinture rupestre|Lave|Pictogramme|Néolithique|Biface|Ocre|Lascaux|Torche|Paléolithique|Bipède|Herbivore'),
};
/** L'inverse : dans n'importe quel thème, deux mots de la même liste prennent cette nature. */
const DEDANS = {
  L: L('Fromagerie|Crèmerie|Laiterie|Étable|Écurie|Poulailler|Clapier|Grange|Hangar|Bergerie|Porcherie|Tanière|Terrier|Grenier|Cave|Toilettes|Salle de bains|Chambre|Salon|Garage|Maison|Appartement|Cuisine|Salle à manger|Chambre d’amis|Bureau|Studio|Immeuble|Pavillon|Villa|Chalet|Couloir|Vestibule|Buanderie|Cellier|Loft|Duplex|Débarras|Cagibi|Cabane|Tente|Collège|Lycée|Refuge|Gîte d’étape|Igloo|Tipi|Hutte|Grotte|Bungalow|Mobil-home|Donjon|Cachot|Oubliettes|Chapelle|Cathédrale|Monastère|Abbaye|Cloître|Cabaret|Music-hall|Ferme|Ranch|Hacienda|Mairie|École|Château|Chaumière|Château hanté|Maison hantée|Crèche|Bal|Discothèque|Open space|Bureau individuel|Laboratoire|Observatoire|Planétarium|Ciné-club|Cinémathèque|Musée|Bibliothèque|Abri de jardin|Prison|Bureau du shérif'),
  O: L('Collier|Laisse|Bottes de pluie|Parapluie|Baromètre|Thermomètre|Ombrelle|Parasol|Ciré|Coupe-vent|Théière|Cafetière|Paille|Touillette|Thermos|Gourde|Volière|Cage|Nichoir|Mangeoire|Pelle|Râteau|Arrosoir|Tuyau d’arrosage|Pot de fleurs|Vase|Banc|Hamac|Nain de jardin|Épouvantail|Sécateur|Cisaille|Brouette|Remorque|Jardinière|Bêche|Fourche|Tondeuse|Débroussailleuse|Taille-haie|Souffleur|Balançoire|Seau|Tuba|Palmes|Ballon de plage|Raquettes de plage|Planche de surf|Bodyboard|Lunettes de soleil|Casquette|Serviette|Transat|Matelas gonflable|Chapeau de paille|Glacière|Panier pique-nique|Bouée|Brassards|Lunettes de natation|Masque de plongée|Lunettes de ski|Casque de ski|Piolet|Crampons|Bâtons de ski|Bâtons de marche|Agrafeuse|Perforatrice|Taille-crayon|Gomme|Surligneur|Feutre|Classeur|Trieur|Imprimante|Photocopieuse|Calculatrice|Équerre|Compas|Règle|Rapporteur|Trousse|Cartable|Sac à dos|Punaise|Trombone|Stylo plume|Stylo bille|Crayon de couleur|Télescope|Microscope|Jumelles|Tablette|Liseuse|Clé USB|Disque dur|Webcam|Micro|Scanner|Clavier|Souris|Béquille|Fauteuil roulant|Raquette|Batte|Maillot|Dossard|Sifflet|Chronomètre|Toupie|Yoyo|Marionnette|Peluche|Poupée|Figurine|Cerf-volant|Boomerang|Ours en peluche|Doudou|Cerceau|Diabolo|Bilboquet|Kendama|Mikado|Dominos|Hand spinner|Vinyle|Cassette|Masque|Perruque|Baguette magique|Boule de cristal|Lampe magique|Balai volant|Tapis volant|Miroir magique|Grimoire|Livre de sorts|Couronne|Sceptre|Diadème|Bouclier|Heaume|Longue-vue|Crochet|Cache-œil|Jambe de bois|Boussole|Sextant|Lasso|Fouet|Corde|Chapeau de cow-boy|Sombrero|Nœud papillon|Cravate|Chapeau melon|Haut-de-forme|Canne|Montre à gousset|Montre-bracelet|Monocle|Lorgnon|Gramophone|Radio|Phonographe|Machine à écrire|Tambourin|Tonneau|Coffre|Rame|Pagaie|Toge|Tunique|Casque à cornes|Casque ailé|Casque de Viking|Casque romain'),
  R: L('Mal de tête|Mal de ventre|Mal de dos|Mal de gorge|Rhume|Toux|Grippe|Hoquet|Bâillement|Éternuement|Gastro|Ronflement|Somnambulisme|Indigestion|Nausée|Fièvre|Frisson|Varicelle|Rougeole|Engelure|Gerçure|Mal de mer|Scorbut|Allergie|Intolérance'),
  S: L('Tennis|Badminton|Football|Rugby|Pétanque|Bowling|Natation|Plongée|Judo|Karaté|Basket|Handball|Golf|Mini-golf|Boxe|Lutte|Surf|Planche à voile|Ping-pong|Billard|Danse|Gymnastique|Kayak|Aviron|Parachute|Parapente|Volley|Water-polo|Cyclisme|VTT|Tir à l’arc|Hockey sur glace|Curling|Course à pied|Marche nordique|Vélo|Musculation|Fitness|Baseball|Cricket|Squash|Skateboard|BMX|Karting|Motocross|Football américain|Snowboard|Trampoline|Équitation|Polo|Escrime|Kendo|Yoga|Méditation|Natation synchronisée|Taekwondo|Kung-fu|Haltérophilie|Aïkido|Hockey sur gazon|Biathlon|Triathlon|Sumo|Pentathlon|Lecture|Écriture|Dessin|Peinture|Tricot|Couture|Jardinage|Bricolage|Magie|Jonglage|Broderie|Crochet|Poterie|Sculpture|Coloriage|Chant|Pâtisserie|Collage|Découpage|Accrobranche|Escalade|Origami|Aquarelle|Gouache|Calligraphie|Macramé|Tissage|Marqueterie|Mosaïque|Géocaching|Scrapbooking|Karaoké|Guitare|Violon|Xylophone|Triangle|Piano|Accordéon|Batterie|Tambour|Flûte|Harmonica|Trompette|Saxophone|Violoncelle|Contrebasse|Flûte traversière|Flûte à bec|Trombone|Tuba|Maracas|Tambourin|Synthétiseur|Piano électrique|Ukulélé|Banjo|Guitare électrique|Basse|Djembé|Bongo|Orgue|Clarinette|Hautbois|Harpe|Lyre|Castagnettes|Grelots|Clavecin|Cornemuse|Biniou|Mandoline|Luth|Kazoo|Sifflet|Basson|Valse|Tango|Salsa|Samba|Ballet|Danse contemporaine|Hip-hop|Breakdance|Danse classique|Danse moderne|Claquettes|Danse irlandaise|Danse orientale|Danse africaine|Danse de salon|Danse en ligne|Flamenco|Paso doble|Rumba|Cha-cha-cha|Bachata|Merengue|Polka|Mazurka|Charleston|Fox-trot|Ski|Alpinisme|Spéléologie|Randonnée|Patin à glace|Luge|Ski alpin|Ski de fond|Slalom|Saut à ski|Roller|Kitesurf|Paddle|Pédalo|Échecs|Dames|Belote|Tarot|Rami|Baby-foot|Flipper|Via ferrata|Slam|Rap|Pêche|Chasse'),
  T: L('Vélo|Trottinette|Bus|Tramway|Train|Métro|Avion|Hélicoptère|Voiture|Camion|Moto|Camion de pompiers|Ambulance|Bateau|Sous-marin|Scooter|Taxi|Voilier|Paquebot|Canoë|Radeau|Tracteur|Moissonneuse|Tandem|Monocycle|Autocar|Minibus|Draisienne|Tricycle|Voiture électrique|Voiture hybride|Vélo électrique|Trottinette électrique|Jet privé|Avion de ligne|VTC|Vélo de course|VTT|Montgolfière|Dirigeable|Calèche|Carrosse|Péniche|Ferry|Jet-ski|Hors-bord|Hydravion|Planeur|Side-car|Triporteur|Catamaran|Trimaran|Pirogue|Gyropode|Monoroue|Pousse-pousse|Tuk-tuk|Remorqueur|Brise-glace|Motoneige|Quad|Barque|Chaloupe|Galion|Frégate|Fusée|Navette spatiale|Diligence|Charrette|Chariot bâché|Limousine|Cabriolet|Pelleteuse|Bétonnière|Berline|Break|Benne à ordures|Balayeuse|Biplan|Monoplan|Drakkar|Galère|Automobile|Tacot|Traîneau'),
  F: L('Noël|Nouvel An|Anniversaire|Mariage|Halloween|Carnaval|Fête des mères|Fête des pères|Pâques|Baptême|Réveillon|Goûter|Soirée pyjama|Boum|Saint-Valentin|Fiançailles|Chandeleur|Mardi gras|Communion|Pot de départ|Crémaillère|Fête surprise|Soirée à thème|Fête des voisins|Fête de quartier|14 Juillet|Nouvel An chinois|Pentecôte|Chasse aux œufs|Chasse au trésor|Kermesse|Fête de village|Fête de la musique|Feux de la Saint-Jean|Défilé|Parade|Épiphanie|Mi-carême|Pique-nique|Barbecue|Concert|Spectacle|Festival|Bal masqué|Soirée dansante|Bal|Gala|Banquet|Festin|Récréation|Réunion|Conférence|Rentrée|Fin d’année|Voyage scolaire|Sortie scolaire|Classe verte|Classe de neige|Vacances|Voyage|Croisière|Excursion|Visite guidée|Vacances d’été|Vacances d’hiver|Jeux olympiques|Coupe du monde|Brocante|Vide-grenier|Marché aux puces|Déjeuner|Dîner|Petit-déjeuner|Brunch|Tournoi|Joute|Déménagement|Emménagement|Sieste|Grasse matinée|Week-end|Lundi|Vernissage|Inauguration|Bowling'),
  P: L('Sorcière|Fée|Vampire|Zombie|Princesse|Reine|Petite souris|Père Noël|Cendrillon|Blanche-Neige|Fantôme|Squelette|Prince charmant|Chevalier|Pinocchio|Peter Pan|Ange|Grand méchant loup|Ogre|Dragon|Licorne|Géant|Nain|Pégase|Elfe|Lutin|Momie|Loup-garou|Troll|Gobelin|Enchanteur|Sorcier|Petit Chaperon rouge|Boucle d’or|Raiponce|Belle au bois dormant|Hansel et Gretel|Petit Poucet|Marraine la fée|Génie|Aladdin|Ali Baba|Chat botté|Fée Carabosse|Méchante reine|Yéti|Monstre du Loch Ness|Vilain Petit Canard|Petite Sirène|Peau d’Âne|Ogresse|Sirène|Nymphe|Gnome|Farfadet|Phénix|Griffon|Revenant|Spectre|Marchand de sable|Croque-mitaine|Lapin blanc|Chat de Cheshire|Golem|Gargouille|Korrigan|Dame du Lac|Fée Morgane|Ondine|Baba Yaga|Pharaon|Viking|Pirate|Gladiateur|Roi|Gaulois|Zeus|Poséidon|Hercule|Achille|Centaure|Minotaure|Cyclope|Titan|Thor|Odin|Empereur|Centurion|Légionnaire|Héros|Demi-dieu|Sphinx|Athéna|Aphrodite|Apollon|Artémis|Gorgone|Hydre|Chimère|Valkyrie|Ulysse|Jason|Râ|Osiris|Héra|Déméter|Muse|Cerbère|Satyre|Faune|Mousquetaire|Ninja|Samouraï|Moine|Ermite|Bouffon|Jongleur|Prince|Duchesse|Prêtre|Paysan|Fermier|Duc|Comte|Marchand|Artisan|Écuyer|Roi Arthur|Lancelot|Pèlerin|Voyageur|Mendiant|Vagabond|Seigneur|Vassal|Serf|Troubadour|Ménestrel|Page|Forgeron|Maréchal-ferrant|Alchimiste|Apothicaire|Héraut|Messager|Baron|Marquis|Copiste|Scribe|Chambellan|Intendant|Herboriste|Capitaine|Moussaillon|Marin|Matelot|Cartographe|Navigateur|Corsaire|Kraken|Serpent de mer|Flibustier|Boucanier|Robot|Extraterrestre|Astronaute|Astronome|Astrologue|Cosmonaute|Spationaute|Androïde|Cyborg|Martien|Sélénite|Clone|Homo sapiens|Néandertalien|Homme des cavernes|Chaman|Paléontologue|Archéologue|Chasseur|Cueilleur|Cow-boy|Shérif|Policier|Adjoint|Pionnier|Colon|Chercheur d’or|Prospecteur|Gaucho|Orpailleur|Mineur|Cavalier|Cocher|Danseuse|Chanteuse|Chauffeur|Majordome|Pianiste|Trompettiste|Groom|Portier|Gouvernante|Valet de chambre|Garçonne|Dandy|Télégraphiste|Standardiste|Héros|Méchant|Superhéros|Super-vilain|Acteur|Réalisateur|Producteur|Figurant|Scénariste|Dialoguiste|Cascadeur|Doublure|Présentateur|Animateur|Ouvreuse|Projectionniste|Maquilleur|Costumier|Élève|Professeur|Maîtresse|Directrice|Lycéen|Étudiant|Stagiaire|Apprenti|Collègue|Supérieur|Proviseur|Principal|Directeur|Patron|Arbitre|Entraîneur|Joueur|Champion|Finaliste|Remplaçant|Supporter|Spectateur|Batteur|Guitariste|Chanteur|Rappeur|Danseuse étoile|Petit rat|Chef d’orchestre|Soliste|Choriste|Auteur|Éditeur|Lecteur|Peintre|Écrivain|Poète|Marionnettiste|Ventriloque|Restaurateur|Conservateur|Mécène|Collectionneur|Mariée|Demoiselle d’honneur|Garçon d’honneur|Témoin|Lapin de Pâques|Renne|Lutin du Père Noël|Voisin|Colocataire|Touriste|Vacancier|Sauveteur|Maître-nageur|Aoûtien|Juillettiste|Routard|Globe-trotteur|Moniteur de ski|Guide de montagne|Influenceur|Streamer|Contrôleur|Chef de gare|Piéton|Cycliste|Inventeur|Chercheur'),
};
const ORDRE = ['P', 'S', 'T', 'F', 'R', 'L', 'O'];
function nature(theme, [a, b]) {
  for (const n of ORDRE) if (DEDANS[n].has(a) && DEDANS[n].has(b) && !(NATURE[theme] === 'B' && n === 'P') && !(theme === 'metiers')) return n;
  const n = NATURE[theme] ?? 'G';
  return HORS[theme]?.has(a) || HORS[theme]?.has(b) ? 'G' : n;
}

// ─── Trop proches ───
/**
 * L'imposteur doit pouvoir se trahir. « Guitare sèche » et « guitare électrique » donnent les mêmes
 * réponses : deux mots qui partagent une racine, ou qui commencent pareil, ne font pas une paire.
 */
const VIDES = new Set(['les', 'des', 'une', 'the', 'and', 'dans', 'pour', 'avec', 'sans']);
const racinesDe = (m) => m.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((x) => x.length > 2 && !VIDES.has(x));
function semblables(a, b) {
  const [x, y] = [racinesDe(a), racinesDe(b)];
  if (x[0] && x[0] === y[0]) return true;
  const racines = x.filter((m) => m.length > 3).map((m) => m.slice(0, 5));
  return y.some((m) => m.length > 3 && racines.includes(m.slice(0, 5)));
}
/** Le reste a été relu à la main, thème par thème : ici, les voisins qui n'ont pas assez d'écart. */
const TROP_PROCHES = new Map(Object.entries(JSON.parse(fs.readFileSync('scripts/trop-proches.json', 'utf8'))).map(([t, l]) => [t, new Set(l.split('|'))]));

// ─── Trier ───
const vues = new Set();
let lus = 0;
let ecartees = 0;
const garde = { reserve: 0, bibliotheque: 0 };
const generales = new Set(u.IDS_GENERALES);
const parTheme = new Map();
const sansPrecision = (m) => m.replace(/\s*\([^)]*\)\s*$/, '').trim() || m;
for (const p of u.PAIRES) {
  lus += 1;
  // Les paires qui relient deux thèmes (« Crocodile » l'animal, « Crocodile » le pirate) ne vont dans aucune phrase.
  if (p.lien) continue;
  // Les paires les plus serrées d'Undertom (« potiron » et « citrouille ») donnent deux fois la
  // même question : personne ne pourrait se trahir, ni se justifier.
  if (p.difficulte === 3) continue;
  if (semblables(...p.mots) || TROP_PROCHES.get(p.categorie)?.has(p.mots.join('/'))) {
    ecartees += 1;
    continue;
  }
  const mots = p.mots.map(propre);
  const cle = [...mots].sort().join('/');
  if (vues.has(cle)) continue;
  const general = generales.has(p.categorie);
  let n = '*', paire;
  if (general) {
    const codes = mots.map(code);
    if (codes.includes(null)) continue;
    n = nature(p.categorie, mots);
    paire = codes.join('/');
  } else {
    const nus = mots.map(sansPrecision);
    if (nus[0] === nus[1] || nus.some((m) => /[/|«»[\]{}]/.test(m))) continue;
    paire = nus.join('/');
  }
  vues.add(cle);
  garde[general ? 'reserve' : 'bibliotheque'] += 1;
  if (!parTheme.has(p.categorie)) parTheme.set(p.categorie, new Map());
  const t = parTheme.get(p.categorie);
  t.set(n, [...(t.get(n) ?? []), paire]);
}

// ─── Écrire ───
const s = (x) => `'${x.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const nomDe = new Map(u.CATEGORIES.map((c) => [c.id, c.nom]));
const TETE = "/* Fabriqué par scripts/mots.mjs à partir des paires d'Undertom. Ne pas modifier à la main. */\n";
const compte = (id) => [...parTheme.get(id).values()].reduce((n, l) => n + l.length, 0);
const rayons = [
  ...u.FAMILLES.map((f) => ({ id: f.id, nom: f.nom, general: true, themes: f.categories.map((id) => ({ id, nom: nomDe.get(id) })) })),
  ...u.RAYONS.map((x) => ({ id: `rayon-${x.id}`, nom: x.nom, general: false, themes: x.themes.map((t) => ({ id: t.id, nom: t.nom })) })),
].map((x) => ({ ...x, themes: x.themes.filter((t) => parTheme.has(t.id)) }));
let t = `${TETE}
export interface RayonBrut {
  id: string;
  nom: string;
  /** Ses thèmes sont cochés d'office. */
  general: boolean;
  /** [identifiant, nom, nombre de paires] */
  themes: readonly (readonly [string, string, number])[];
}
export const RAYONS_BRUTS: readonly RayonBrut[] = [
`;
for (const x of rayons) t += `  { id: ${s(x.id)}, nom: ${s(x.nom)}, general: ${x.general}, themes: [\n${x.themes.map((y) => `    [${s(y.id)}, ${s(y.nom)}, ${compte(y.id)}],\n`).join('')}  ] },\n`;
t += `];\n\n/** thème → nature → « mot/mot|mot/mot » ; chaque mot porte son genre devant lui. */\nexport const RESERVE: Readonly<Record<string, Readonly<Record<string, string>>>> = {\n`;
for (const id of u.IDS_GENERALES) t += `  ${s(id)}: {\n${[...parTheme.get(id)].map(([n, l]) => `    ${n}: ${s(l.join('|'))},\n`).join('')}  },\n`;
fs.writeFileSync(vers('reserve-donnees.ts'), `${t}};\n`);
let b = `${TETE}\n/** thème → « mot/mot|mot/mot » */\nexport const BIBLIOTHEQUE: Readonly<Record<string, string>> = {\n`;
for (const [id, m] of parTheme) if (!generales.has(id)) b += `  ${s(id)}: ${s(m.get('*').join('|'))},\n`;
fs.writeFileSync(vers('bibliotheque-donnees.ts'), `${b}};\n`);
console.log(`${lus} paires lues chez Undertom.`);
console.log(`Écartées parce que trop proches : ${ecartees} (et toutes les plus serrées d'Undertom).`);
console.log(`Gardées : ${garde.reserve} paires du quotidien, ${garde.bibliotheque} dans la bibliothèque.`);
const parNature = {};
for (const id of generales) for (const [n, l] of parTheme.get(id) ?? []) parNature[n] = (parNature[n] ?? 0) + l.length;
console.log('Par nature :', Object.entries(parNature).map(([n, k]) => `${n} ${k}`).join(', '));
