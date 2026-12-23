# Région 3 — les Caraïbes : « La Cambuse Échouée »

> **Validé par l'utilisateur** : La Cambuse Échouée, Grande Tournée à trois restaurants (droit déjà acquis
> conservé une fois), trois sauces pour Iris. Changement : le Quartier-Maître Coco est une noix de coco
> VERTE ouverte (calotte coupée, chair blanche, paille, petit parasol), pour ne ressembler à aucun visage humain. Pirates génériques et originaux : aucune
> franchise de film, de jeu ou de parc (ni nom, ni personnage, ni navire, ni réplique, ni
> musique). On rit de la piraterie, de la mer, de la cuisine et de Gaspard, jamais des
> habitants. Aucun lieu réel. Aucun ennemi ne recule sous les coups. Croquis :
> `/tmp/claude-0/s/800883000982/scratchpad/caraibes/caids.png` et
> `/tmp/claude-0/s/800883000982/scratchpad/caraibes/decors.png`.

## 1. Le lieu

Un restaurant les pieds dans le sable, bâti avec les planches d'un vieux rafiot échoué, où
une bande de pirates reconvertis tient les fourneaux parce que c'est le seul endroit où
l'on mange à heures fixes. Le Front de libération de la nourriture a débarqué en plein
service : l'équipage s'est réfugié dans le tonneau à farine et a appelé Gaspard.

**Trois noms possibles** : **La Cambuse Échouée** (recommandé ; la cambuse est la réserve à
vivres d'un navire) · Le Perroquet Payeur · L'Ancre et la Louche.

**Ambiance** : midi qui cogne, puis fin de journée orangée à la Passe. Guirlandes de verre
soufflé, filets, tonneaux, menus peints sur des bouts de coque. Les cuisiniers (pirates en
tablier, au décor, sans rôle de combat) passent la tête par le passe-plat.

| Rôle | Couleur |
|---|---|
| Lagon (fond, accents froids) | `#1f9e9a` |
| Ciel et eau profonde | `#2a6f8f` |
| Sable | `#d9b06a` |
| Bois de coque délavé | `#8a6a4a` |
| Toile à voile | `#e6d8b8` |
| Hibiscus (accent chaud) | `#d8432f` |
| Jaune giraumon | `#eaa021` |
| Feuille de bananier | `#3f7a35` |

### Décors (thèmes 8 à 11, un fichier chacun)

| Poste | Décor | Ce qui vit (3 mouvements au plus par segment) |
|---|---|---|
| **1. La Criée** | Ponton et étals sur la plage : bancs de glace, casiers, filets, barque retournée en comptoir, lagon au fond, ardoise « Pêche du jour ». | Barque qui tangue, filet qui balance, reflets du lagon. |
| **2. Le Jardin** | Potager de l'arrière-cour : bananiers, christophines sur treille, tonneaux-jardinières, linge à carreaux, une longue-vue plantée dans un épouvantail. | Feuilles de bananier, perroquet du décor, linge. |
| **3. Le Boucan** | Fumoir sous un toit de palmes : gril à boucaner, grosses marmites en fonte, mortiers, bocaux d'épices, four. | Braises, fumée, louche pendue. |
| **4. La Passe** | Le pont de l'épave servant de salle : mât et voile rapiécée, barre en guise de porte-assiettes, coucher de soleil, lanternes, le passe-plat dans la coque. | Voile, lanternes, soleil sur l'eau. |

## 2. Les 13 stages

| Poste | Stages (familles) |
|---|---|
| 1. La Criée | Morue · Poissons du récif · Lambi et coquillages · Ouassous et langouste |
| 2. Le Jardin | Racines pays · Bananes · Courges et légumes · Fruits |
| 3. Le Boucan | Épices · Boucané et boudin · Beignets et pâtes · Douceurs |
| 4. La Passe | **Le Commodore Court-Bouillon** |

PV de base par rôle comme les régions 1 et 2 (sbire 3, rapide 2, tireur 2, costaud 7,
soutien 4, caïd 14, boss 20 comme le Bol Sans Fond). L'ingrédient lâché porte le nom de
l'ennemi sauf indication. Types : P protéine, G glucide, L lipide, lég légume, fr fruit ;
les caïds donnent en plus des épices. Phases `burrow, summon, puddle, spin, volley, whip,
burn, shockwave, root, shrink` : déjà codées. `butin, abordage, canon, perroquet` :
nouvelles (section 3).

### Poste 1 — La Criée

**1-1. Morue — « Les Dessalés »** (la morue arrive salée et sèche : on la trempe, on
change l'eau, on l'effiloche)

| Rôle | Ennemi | Silhouette | Type |
|---|---|---|---|
| Sbire | Miette de morue (chiquetaille) | touffe effilochée, ébouriffée | P |
| Rapide | Filet sec | planchette blanche en losange qui glisse sur la tranche | P |
| Tireur | Salière de gros sel | cylindre à capuchon, lance des poignées | lég |
| Costaud | Morue entière | grand cerf-volant plat, queue fourchue | P |
| Soutien | Bassine de trempage | baquet large sur deux petites pattes, éclabousse et soigne | P |
| Caïd | **Le Grand Dessalé** | triangle immense et raide comme une voile, croûte de sel, deux jambes maigres | P/L |

Phase 2 `puddle` (l'eau de trempage déborde).
- Caïd : « Vingt-quatre heures de trempage et je suis toujours salé ! »
- Gaspard : « Moi aussi. Et personne ne change mon eau. »

**1-2. Poissons du récif — « Les Écumeurs »**

| Rôle | Ennemi | Silhouette | Type |
|---|---|---|---|
| Sbire | Sardine à bandana | fuseau debout sur la queue (`ingrédient` : hareng) | P |
| Rapide | Poisson volant | longues nageoires en ailes, plane | P |
| Tireur | Poisson-perroquet | tête ronde à bec, crache du sable | P |
| Costaud | Poisson-coffre | cube à coins arrondis, petite bouche | P |
| Soutien | Citron vert | boule à demi pressée dont le jus « ravive » les poissons | fr |
| Caïd | **Vivaneau Rouge-Gueule** | grand poisson rouge, mâchoire en avant, nageoire en crête, sabre-arête | P |

Phase 2 `abordage`.
- Caïd : « À l'abordage de l'assiette ! »
- Gaspard : « C'est toi qui es dedans. Réfléchis. »

**1-3. Lambi et coquillages — « La Conque »**

| Rôle | Ennemi | Silhouette | Type |
|---|---|---|---|
| Sbire | Chaubette (petite palourde des sables) | disque strié à pattes | P |
| Rapide | Bigorneau noir | petite toupie (`ingrédient` : burgau) | P |
| Tireur | Oursin blanc | boule hérissée, lance ses piquants | P |
| Costaud | Lambi | conque à lèvre rose, très large | P |
| Soutien | Corne de lambi | coquille percée qui sonne le ralliement (renforce) | P |
| Caïd | **Grand-Père Lambi** | conque géante en spirale pointue vers le ciel, moustache d'algues, longue-vue | P |

Phase 2 `shockwave` (il souffle dans sa conque).
- Caïd : « De mon temps, on tapait le lambi avant de le cuire ! »
- Gaspard : « De ton temps ? Parfait, on reprend les traditions. »

**1-4. Ouassous et langouste — « Les Longues Antennes »**

| Rôle | Ennemi | Silhouette | Type |
|---|---|---|---|
| Sbire | Crevette pays | virgule rose | P |
| Rapide | Crabe de terre | large et bas, marche de côté, une grosse pince | P |
| Tireur | Cirique (crabe nageur) | pattes en rames, projette de l'eau | P |
| Costaud | Ouassou | grande écrevisse bleutée à pinces fines très longues | P |
| Soutien | Matoutou (crabe au riz, dans sa cocotte) | petite cocotte à couvercle qui nourrit ses voisins | P/G |
| Caïd | **Madame la Langouste** | haute, sans pinces, deux antennes en fouets qui dépassent l'écran, éventail | P |

Phase 2 `whip` (antennes).
- Caïd : « Je suis au prix du marché, moi, monsieur ! »
- Gaspard : « Justement. Je n'ai pas les moyens de te laisser partir. »

### Poste 2 — Le Jardin

**2-1. Racines pays — « Les Déterrés »**

| Rôle | Ennemi | Silhouette | Type |
|---|---|---|---|
| Sbire | Patate douce | ovale violet, penché | G |
| Rapide | Curcuma | doigt orange tordu, sautille | lég |
| Tireur | Dachine (madère) | corme poilu coiffé d'une grande feuille, lance des galets de chair | G |
| Costaud | Igname | massue brune bosselée, énorme | G |
| Soutien | Feuille de siguine (herbe à calalou) | large feuille en bouclier | lég |
| Caïd | **Barbe-Manioc** | longue racine dressée, barbe de radicelles, chapeau de feuilles en étoile | G |

Phase 2 `burrow`.
- Caïd : « Cru, je suis redoutable ! »
- Gaspard : « Vrai. C'est pour ça qu'ici on râpe, on presse, et on cuit. »

*(Exact : le manioc amer est toxique cru ; on le râpe, on le presse et on le cuit.)*

**2-2. Bananes — « Le Régime »**

| Rôle | Ennemi | Silhouette | Type |
|---|---|---|---|
| Sbire | Ti-nain (banane verte cuite en légume) | petit croissant vert | G |
| Rapide | Figue-pomme (petite banane douce) | croissant jaune trapu qui roule | fr |
| Tireur | Banane pesée (plantain écrasé et frit) | disque doré lancé comme un palet | G/L |
| Costaud | Le régime entier | grappe de bananes à l’envers, plus large que haute | fr |
| Soutien | Feuille de bananier | grande voile verte qui couvre un allié | lég |
| Caïd | **Commandant Plantain** | immense croissant noir et jaune, pelure en manteau ouvert, bicorne | G/fr |

Phase 2 `shrink` (il se pèle : plus mince, plus vif).
- Caïd : « Tout le Régime est derrière moi ! »
- Gaspard : « Un régime. Le seul que je vais finir. »

**2-3. Courges et légumes — « Les Gourdes »**

| Rôle | Ennemi | Silhouette | Type |
|---|---|---|---|
| Sbire | Concombre pays | petit cylindre à picots mous | lég |
| Rapide | Pois d'Angole | trois billes dans une cosse ouverte | P/lég |
| Tireur | Gombo | fusée à côtes, tire ses graines | lég |
| Costaud | Christophine | poire vert pâle plissée d'une grande bouche boudeuse | lég |
| Soutien | Aubergine longue (bélangère) | grande massue violette souple, abrite | lég |
| Caïd | **Sire Giraumon** | courge très large et basse, côtes profondes, tige en couronne tordue | lég |

Phase 2 `root` (fils de giraumon : « Pris dans la giraumonade ! »).
- Caïd : « Personne ne m'a jamais fait le tour ! »
- Gaspard : « Je vais te faire en quartiers. C'est plus court. »

**2-4. Fruits — « La Bande à Maracudja »**

| Rôle | Ennemi | Silhouette | Type |
|---|---|---|---|
| Sbire | Goyave | boule verte à couronne | fr |
| Rapide | Quenette | grappe de billes vertes qui rebondit | fr |
| Tireur | Maracudja | œuf ridé, crache ses pépins | fr |
| Costaud | Corossol | gros cœur vert à picots | fr |
| Soutien | Pomme-cannelle | boule à écailles qui parfume (soigne) | fr |
| Caïd | **Quartier-Maître Coco** | sphère à bourre hirsute, trois trous pour visage, bras en palmes | L/fr |

Phase 2 `summon`.
- Caïd : « J'ai la tête dure ! »
- Gaspard : « Et de l'eau dedans. Ça explique les décisions. »

### Poste 3 — Le Boucan

**3-1. Épices — « Les Brûlants »**

| Rôle | Ennemi | Silhouette | Type |
|---|---|---|---|
| Sbire | Cive | botte fine à tignasse verte | lég |
| Rapide | Piment végétarien (parfumé, sans le feu) | petite lanterne claire, insolente | lég |
| Tireur | Graine de bois d'Inde | bille brune au bout d'une feuille-catapulte | lég |
| Costaud | Gingembre | main noueuse à plusieurs doigts | lég |
| Soutien | Pot de poudre à colombo | pot bombé à bouchon, nuage jaune | lég/G |
| Caïd | **Sieur Bondamanjak** | piment cabossé aussi large que haut, pédoncule en plumet, fumée | fr |

Phase 2 `burn`.
- Caïd : « Goûte-moi, si tu l'oses ! »
- Gaspard : « Non. J'ai goûté à vingt ans. J'ai encore chaud. »

**3-2. Boucané et boudin — « La Boucanière »** (le boucan : gril de bois où l'on fume)

| Rôle | Ennemi | Silhouette | Type |
|---|---|---|---|
| Sbire | Boudin créole | chapelet de petites boules sombres | L/P |
| Rapide | Queue salée | tire-bouchon rose qui bondit | L/P |
| Tireur | Aile boucanée | aile brune, lance des braises | P |
| Costaud | Travers boucané | radeau d'os et de viande, massif | P/L |
| Soutien | Marmite de colombo de cabri | marmite à anses, fumet jaune qui soigne | P |
| Caïd | **Boucan le Fumé** | poulet entier laqué par la fumée, debout, tricorne, grille en bouclier | P/L |

Phase 2 `spin` (toupie fumante).
- Caïd : « Six heures dans la fumée, et pas une ride ! »
- Gaspard : « Si. Toute la peau. »

**3-3. Beignets et pâtes — « Les Frits »**

| Rôle | Ennemi | Silhouette | Type |
|---|---|---|---|
| Sbire | Accra de morue | boule dorée bosselée | G/P |
| Rapide | Dombré | petite bille pâle très pressée | G |
| Tireur | Kassave | galette ronde et plate, lancée à plat | G |
| Costaud | Pain au beurre | brioche tressée en colosse | G/L |
| Soutien | Bassine à friture | bassine noire qui « redore » les blessés | L |
| Caïd | **Le Gros Bokit** | demi-lune de pain frit géante dont la fente garnie sert de bouche | G/L |

Phase 2 `volley` (il vide sa garniture).
- Caïd : « Je suis plein à craquer ! »
- Gaspard : « Sandwich qui avoue. On n'a même pas à l'interroger. »

**3-4. Douceurs — « Les Doux-Amers »**

| Rôle | Ennemi | Silhouette | Type |
|---|---|---|---|
| Sbire | Sucre à coco | rocher blanc et rose irrégulier | G/L |
| Rapide | Tronçon de canne | bâton à nœuds qui tournoie | G |
| Tireur | Sorbet coco (sorbetière) | seau à manivelle, lance des boules | L/G |
| Costaud | Blanc-manger coco | dôme blanc tremblant et lourd | L/G |
| Soutien | Confiture de goyave | bocal à coiffe de tissu, colle un pansement sucré | fr |
| Caïd | **La Veuve Tourment d'Amour** | tartelette large à haut dôme de génoise, voilette de sucre, mouchoir | G/fr |

Phase 2 `perroquet` (elle envoie le sien répéter ses plaintes sur ses alliés).
- Caïd : « Mon mari est parti en mer chercher du pain… »
- Gaspard : « Depuis quand ? Ah. Il a trouvé une boulangerie. »

*(Le tourment d'amour est une tartelette à la confiture et au coco des Saintes, liée dans la
tradition aux femmes de marins.)*

### 4. La Passe — boss de région

**Le Commodore Court-Bouillon.** Un immense canari (marmite en terre) monté comme une
coque : un vivaneau coiffé d'un bicorne en sort jusqu'à la taille, un mât de canne porte une
voile en feuille de bananier, il manie une louche-ancre. La Passe mélange les 12 familles.
P/G, trois phases :

| Seuil | Phase | Ce qu'il fait |
|---|---|---|
| 70 % | `butin` (La Criée) | Il renverse sa cale : trois parts de butin d'un coup. Il faut les prendre avant l'équipage, et la Grogne monte vite. |
| 45 % | `abordage` (Le Jardin) | Deux matelots arrivent à la corde. |
| 20 % | `canon` (Le Boucan) | Il vise lui-même, mèche longue (3 s) ; l'étourdir éteint la mèche. |

- Commodore : « Je suis seul maître à bord après le sel ! »
- Gaspard : « Tu baignes dans ton propre jus. Ça va pour l'autorité ? »

## 3. Nouvelles mécaniques

Règle générale conservée : tout est automatique, annoncé par un texte et une image, ne tue
jamais à lui seul, ne bloque jamais la partie et **ne recule personne**.

### Mécanique de région : le Butin et la Mutinerie

L'idée : un équipage obéit tant que le partage est juste. Il ne l'est jamais.

- **Butin** : un ennemi vaincu sur quatre laisse tomber une **part** (bourse de toile qui
  brille, « gling »). Elle reste 6 s au sol ; deux au plus.
- **Cupidité** : l'ennemi non caïd le plus proche quitte son poste (« ! » au-dessus de la
  tête, pointillé vers la bourse) et va la prendre : **+20 % de dégâts par part**, une plume
  dorée de plus au chapeau, trois au plus. Pendant le trajet, il ne frappe pas.
- **Gaspard la prend** en passant dessus, ou avec tout coup `balayage` ou `charge` dont la
  zone la couvre. Chaque part prise remplit une case du pavillon de **Grogne** (5 cases,
  conservées d'une vague à l'autre, remises à zéro au changement de stage).
- **Mutinerie** (pavillon plein, 6 s) : le matelot le plus chargé change de camp
  (serviette blanche, liseré bleu), frappe ses camarades à +50 %, attire la moitié de leurs
  coups ; les héros ne le visent pas. Contre un caïd : démoralisé, +15 % de dégâts subis. À
  la fin, le mutin se rend : KO compté, butin doublé. Sans candidat, la Grogne attend.
- **Lisibilité** : une seule sorte d'objet au sol, une seule jauge sous la vague, un grand
  « MUTINERIE ! ».
- **À un héros** : 5 cases ; Gaspard choisit entre finir une cible et ramasser (son choix
  passe par la chaîne : avoir un balayage ou une charge).
- **À deux héros** : 6 cases. Iris ne ramasse pas, mais ses sauces disputent la course :
  Sucrée ralentit le cupide, Grasse le fait tomber avant la bourse.
- **Ce que ça pousse à construire** : balayages et charges, ou au contraire tout miser sur
  les KO rapides et laisser les bourses (on encaisse alors des matelots à trois plumes).
  Condition « si… alors… » nouvelle : « une bourse est au sol ».
- **Passe et caïds** : le caïd ne ramasse jamais et ne change jamais de camp.

### Trois comportements

| Comportement | Qui | Lisibilité | Contre | Un héros | Deux héros |
|---|---|---|---|---|---|
| **Abordage** : il file à la corde et atterrit sur le flanc, derrière la ligne. | Certains rapides ; phase `abordage`. | Ombre ronde qui grossit 1,2 s, corde tendue. | Un coup `projection` ou `corps` à l'atterrissage : il s'étale, étourdi 1,5 s. Sinon il repasse devant de lui-même après une frappe. | Il frappe Gaspard de flanc. | Il vise Iris et interrompt sa chaîne 1 s ; une flaque Grasse le fait déraper à l'arrivée. |
| **Perroquet** : perché sur un allié, il lui fait **répéter** chaque coup à 50 % des dégâts. | Soutiens de certaines vagues ; phase `perroquet`. | Gros perroquet coloré sur l'épaule, « Encore ! » à chaque répétition. Un seul à la fois. | Un coup `lourd` sur le porteur le fait s'envoler 6 s ; il disparaît avec le dernier soutien. | Choisir : le porteur ou le soutien. | Sucrée lui colle le bec (plus de répétition tant que le porteur est collé). |
| **Canonnier** : il s'ancre, allume une mèche 2 s, tire une noix de coco à 3 fois les dégâts d'un tireur. | Certains tireurs ; phase `canon`. | Mèche qui raccourcit, ligne rouge au sol. | Tout étourdissement ou un coup `charge` éteint la mèche (« Pschit. »). | Ouvre une fenêtre pour le coup de pommeau et les charges. | La Mousse mouille la mèche. |

Pas d'attaque imparable : chaque comportement a au moins un contre accessible avec les coups
et sauces du bistrot, pour ne pas bloquer un joueur qui n'a encore rien cuisiné ici.

## 4. L'école du lélé (Gaspard) et les sauces d'Iris

### Le bois lélé

Une tige de bois terminée par quatre ou cinq branches en étoile, qu'on fait tourner entre les
paumes pour fouetter. On le connaît surtout pour les boissons ; son emploi ici comme ustensile de
cuisine est un choix de jeu. Gaspard en reçoit un de la taille d’un
bâton de marche, gagné sur le premier caïd. Étiquette de coups `lele`. Aucun recul.
Réglages à caler par simulation : ils partent des ordres de grandeur du sabre.

| Coup | Geste | Effet | Étiquettes | Fiche |
|---|---|---|---|---|
| **Tour de lélé** | rotation entre les paumes | 5 impacts, 1 cible ; +4 % par impact reçu (« monte ») | `rapide` | offert (Grand Dessalé) |
| **Chiquetaille** | effilocher la morue | 4 impacts, 3 cibles ; les entame : +10 % de dégâts subis 4 s | `rapide` | Grand Dessalé |
| **Lâcher à la cuillère** | déposer la pâte à accras dans l'huile | saut bref, frappe de haut en bas, 2 cibles, étourdit 0,8 s | `lourd`, `projection` | Gros Bokit |
| **Blaff !** | plonger le poisson d'un coup dans le bouillon (le nom imite le bruit) | un impact énorme sur 1 cible, ×1,5 si elle est étourdie | `lourd` | Vivaneau |
| **Roussir** | faire roussir les épices au fond de la marmite | frotte le sol, ligne de chaleur, brûlure 3 s | `feu`, `balayage` | Bondamanjak |
| **Coup de pilon** | piler le piment et l'ail | onde courte autour du pied, 4 cibles, étourdit | `corps`, `balayage` | Barbe-Manioc |
| **Ouvrir la coco** | trois coups secs sur la ligne de la noix | 3 impacts, le dernier critique garanti, +50 % contre costauds et caïds | `lourd`, `corps` | Coco |
| **Rouler le dombré** | rouler la pâte entre les mains | Gaspard roule en avant, traverse la ligne, ramasse le butin | `charge` | Plantain |
| **Lélé en moulinet** | fouetter à toute vitesse | tourne sur lui-même, toute la mêlée proche, ramasse le butin | `balayage`, `rapide` | Langouste |
| **La grande marmite** *(ultime de chaîne)* | tourner le court-bouillon | tourbillon sur tout l'écran, 4 impacts, remplit une case de Grogne | `ultimate` | Commodore |

Synergies nouvelles : « Monter la sauce » (`rapide` après `lele` rapide, ×1,35) et « Au
fond de la marmite » (`feu` après `balayage`, ×1,4). Les coups passent de 34 à 44 ; la
chaîne reste à 10.

### Trois sauces pour Iris (chaîne de 6 à 9)

| Sauce | Inspiration | Effet posé | Fort / faible | Fiche |
|---|---|---|---|---|
| **Chien** (vert-rouge) | oignon-pays, ail, persil, piment, citron vert, huile et eau chaude | **Mordant** : les 3 prochains coups de Gaspard sur la cible font +20 % | protéine ×1,3 / glucide ×0,9 | Grand Dessalé |
| **Coco givrée** (blanc nacré) | lait de coco, sorbetière | **Givré** : attaque 40 % moins vite, mèche et brûlure éteintes | fruit ×1,3 / lipide ×0,85 | Coco |
| **Boucanée** (brun ambré) | fumée de bois et de bagasse | **Enfumé** : l'ennemi ne voit plus la bourse ni les soins, frappe à côté une fois sur quatre | lipide ×1,2 / légume ×0,9 | Boucan le Fumé |

| Réaction (ordre plein ; inverse : moitié) | Effet |
|---|---|
| **Choc thermique** : Coco → Piquante | craquement, 2 × attaque d'Iris sur la cible et 2 voisins |
| **Boucanage** : Salée → Boucanée | plus aucun soin reçu et +10 % de dégâts subis, 5 s |
| **Bonne morsure** : Grasse → Chien | le Mordant saute sur 3 voisins |

Règles du moteur inchangées (deux couches, la dernière réagit, caïds à 60 %). Iris passe à 9
emplacements : trois prix d'emplacement à ajouter, et les tables de « Chaîne recommandée »
(`ALONE`, `NEXT`, `SKIP`, `TRIOS`) à recalculer en vérifiant le temps de calcul à 9.

## 5. Récompenses et identité

### Barre de vie : « La planche du bord »

Une passerelle de planches clouées qui dépasse d'une coque, une par tranche de vie ; les
planches tombent à l'eau à mesure, un aileron tourne dessous quand il n'en reste que trois.
Au bout, un nœud de cordage ; à gauche, un petit perroquet qui cache ses yeux sous 25 %.
Gagnée sur le Commodore, choisie dans le Vestiaire.

### Panoplies (une par jalon, comme ailleurs)

| Panoplie | Pièces | Condition | Légende |
|---|---|---|---|
| **Le Cambusier** | tablier en toile à voile, foulard noué, boucle en louche | région libérée | « Gardien des vivres. Enfin un poste où on me respecte. » |
| **La Vigie** | marinière, bonnet, longue-vue à la ceinture | Vivaneau Rouge-Gueule | « Je vois les ennuis arriver. De très loin. Ça ne les arrête pas. » |
| **Le Boucanier** | gilet de cuir fumé, chapeau de paille, grille dans le dos | Boucan le Fumé | « Je sens la fumée. Pour une fois ce n'est pas ma carrière. » |
| **Iris, gabière** | bandana de pont, ciré court par-dessus sa tenue couvrante, cartouchière de fioles en corde | région libérée | « Rouler des manches et des sauces. » |

Iris reste en tenue de travail couvrante, comme dans les autres régions.

### Attitudes

- **Victoire** : Gaspard plante le lélé comme un mât et regarde l'horizon, main en visière ;
  Iris fait monter un drapeau-torchon le long de sa louche.
- **Provocation** : il fait tourner le lélé, puis montre l'assiette ; elle secoue deux fioles
  comme des maracas et lit l'étiquette.
- **Repos** : il boit à une noix de coco sans quitter l'air las ; elle apprend un mot au
  perroquet (« pipette »).

### Objets (mêmes trois emplacements : couteau, bandana, tablier)

| Nouveau look | Description (voix de Gaspard) |
|---|---|
| Coutelas à coco | « Pour ouvrir les noix. Et les conversations. » |
| Couteau à écailler du cambusier | « Il a écaillé mille poissons. Aucun n'a porté plainte. » |
| Foulard de vigie | « Retient la sueur. Pas les mauvaises nouvelles. » |
| Bandeau d'hibiscus | « La fleur est fausse. Ma bonne humeur aussi. » |
| Tablier en toile à voile | « Cousu dans une grand-voile. Il claque quand je soupire. » |
| Tablier en sac de farine | « Rescapé du tonneau, comme le personnel. » |

L'équipement propre d'Iris (chantier en cours) reçoit les mêmes noms de région par ses
propres emplacements.

### Musique et bruitages (originaux, synthétisés dans `core/audio.ts`, aucun air existant)

- **Musique de la Cambuse** : 112 BPM, 8 mesures. Deux baguettes sur bambou tiennent le
  motif (le « ti-bois »), tambour grave à contretemps, basse ronde, mélodie de lames de
  métal douces et désaccordées d'un cheveu, accordéon de bord sur les mesures 5 à 8.
  L'intensité ajoute des secoueurs, puis le tambour aigu. Inspirée des timbres de la région,
  sans citer de morceau.
- **Passe** : même thème, plus lent (96), avec la coque qui craque et une cloche de bord.
- **Sons** : conque (début de caïd, Mutinerie) ; « gling » de bourse ; corde qui file et
  plancher (abordage) ; mèche puis « poum » creux de coco ; « clac clac » du lélé entre les
  paumes et « flouf » de mousse ; perroquet en deux notes nasillardes ; vague et mouettes en
  ambiance, discrètes.

## 6. Blagues prêtes à l'emploi

Les 26 répliques de caïds et leurs réponses (section 2) comptent en plus de celles-ci.

### Gaspard (ton sec)

1. « Des pirates en cuisine. Au moins, eux, ils assument de voler dans les caisses. »
2. « Le chef a un crochet. Pratique pour les casseroles. Moins pour la vaisselle. »
3. « Ils ont un trésor. C'est la recette des accras. Ils refusent de la donner. »
4. « “Tout le monde sur le pont”, qu'ils disent. Le pont, c'est la terrasse. »
5. « Le second m'appelle moussaillon. Je l'appelle la note. »
6. « Enterrer un trésor, d'accord. Enterrer les couverts propres, non. »
7. « Sur la carte, une croix rouge. J'ai creusé : c'était le bac à graisse. »
8. « Une bouteille à la mer. Dedans, une réclamation pour la cuisson. »
9. « La plage. Enfin des vacances. Ah non, un caïd. »
10. « Du sable dans la brunoise. Ça croustille. Ça ne devrait pas. »
11. « Il fait trente-quatre degrés et je porte une veste croisée. C'est ça, le professionnalisme. »
12. « Une mutinerie. Enfin des employés qui font quelque chose. »
13. « Partage du butin : une part pour toi, une part pour toi, et la vaisselle pour moi. »
14. « Ne ramasse rien par terre, disait ma mère. Elle n'avait pas vu les prix. »
15. « Un perroquet qui répète les ordres. Le seul commis qui m'ait écouté. »
16. « Ils tirent au canon avec des noix de coco. Au moins c'est de saison. »
17. « Recul stratégique. Chez les marins, on appelle ça virer de bord. C'est plus chic. » *(échec)*
18. « Coulé par un beignet. Ne l'écrivez pas dans le livre de bord. » *(échec)*
19. « Échoué. Comme le restaurant. » *(échec)*
20. « Terre en vue. C'est moi qui suis dessus, à plat ventre. » *(échec)*
21. « Cap sur le stage suivant. Je dis “cap”, maintenant. Au secours. »

### Iris

22. « Le sel conserve les marins, la morue et mes notes. Surtout la morue. »
23. « La sauce chien ne contient pas de chien. Je vérifie à chaque fois. »
24. « J'ai demandé du rhum pour une expérience. On m'a répondu : “en cuisine seulement”. C'est une cuisine ! »
25. « Le perroquet connaît déjà “capsaïcine”. Je suis si fière. »
26. « Fumée, sel, temps : la conservation sans frigo. Les pirates ont inventé ma paillasse. »
27. « Le manioc amer contient du cyanure. Personne ne lèche la râpe. »
28. « Une carte au trésor ? Moi j'ai une table de dosage. Elle rapporte plus. »
29. « Sorbetière à manivelle. Je tourne, tu protèges la manivelle. »

Dialogues (arrivée et caïds) :

30. Iris : « Tu as le mal de mer ? » — Gaspard : « On est à terre. J'ai le mal de service. »
31. Iris : « Je peux avoir un cache-œil ? » — Gaspard : « Tu as des lunettes. » — Iris : « Un cache-lunette, alors. »
32. Gaspard : « Ne touche pas au coffre. » — Iris : « C'est le bac à épluchures. » — Gaspard : « Alors touche-le. Vide-le. »
33. Iris : « “Sabord”, c'est le nom d'une fenêtre pour canon. » — Gaspard : « Ici c'est le passe-plat. Même danger. »
34. Iris : « Il faut combien de temps pour dessaler une morue ? » — Gaspard : « Une nuit. » — Iris : « Et un pirate ? » — Gaspard : « Essaie avec le savon. »

### Panneaux et ardoises du décor

35. « Pêche du jour. Si le jour le permet. »
36. « Ici, on rend la monnaie. En pièces d'époque. »
37. « Le pourboire s'enterre à gauche de l'assiette. »
38. « Sabres au vestiaire. Sauf pour le pain. »
39. « Perroquets non admis. — Perroquets non admis. — Perroquets non admis. »
40. « Menu du capitaine : ce qu'il reste. Menu de l'équipage : ce qu'il ne veut pas. »
41. « Mutinerie interdite pendant le service du midi. »
42. « Toute planche manquante sera retenue sur la paie. »
43. « Aujourd'hui : poisson. Demain : le même, en accras. »
44. « Sortie de secours : à la nage. »
45. « Carte au trésor offerte pour tout dessert. Sans le trésor. »

### Objets, fiches et descriptions

46. **Longue-vue de cuisine** : « Pour surveiller le lait depuis la terrasse. »
47. **Tonneau de farine** : « Contient de la farine et, parfois, le personnel. »
48. **Coffre à piments** : « Le seul trésor qu'on referme en pleurant. »
49. **Boussole de cambuse** : « Indique le frigo. Toujours. On n'a pas de frigo. »
50. **Fiche « Chiquetaille »** : « Effilocher à la main. La patience est un ingrédient, hélas. »
51. **Fiche « Blaff ! »** : « Le poisson dans le bouillon fait blaff. Moi, en tombant, je fais pareil. »
52. **Fiche « Roussir »** : « Jusqu'à ce que ça embaume. Pas jusqu'à ce que ça alerte. »
53. **Fiche « Rouler le dombré »** : « De la farine, de l'eau, du sel. Tout le reste, c'est de la paume. »
54. **Sauce Boucanée** : « Six heures de fumée dans une fiole. Iris sent le jambon depuis mardi. »
55. **Sauce Coco givrée** : « Calme n'importe qui. Sauf celui qui tourne la manivelle. »

### Cuisiniers pirates (têtes au passe-plat, rares)

56. « Capitaine ! Les accras ont pris la barre ! »
57. « J'ai navigué trente ans. Jamais vu une christophine aussi vexée. »
58. « Le plongeur a sauté. Pas à la mer. Il a démissionné. »
59. « Chef, on hisse le pavillon blanc ? — Non, c'est la nappe. Elle est propre. »

## 7. Place dans le jeu

- **Étapes et niveaux** : région d'index 2, stages 27 à 39 (`stageAt(2, 1, n)`), niveaux 27
  à 39 ; V2 aux niveaux 40 à 52. Libellés « Cambuse 1-1 » à « Cambuse Passe ».
- **Rien ne se décale** : le numéro de stage vaut `(version − 1) × 1000 + région × 13 +
  étape`, la place était libre. Les niveaux 27 à 39 sont aussi ceux du bistrot V3 et de
  l'izakaya V2 : c'est la règle existante (une version vaut 13 niveaux).
- **Ce qui doit changer quand même** :
  - `REGIONS` et le type `id` (`game/waves.ts`), plats et portraits de la carte, l'article
    (« la Cambuse ») dans `ui/worldmap.ts` ;
  - conditions de région écrites pour deux (`content/cosmetics.ts` : `region: 1 | 2`) ;
  - `sabreMul` donnerait à la région 3 la rampe de l'izakaya : il lui faut la sienne ;
  - `worldFreed` exigera trois régions pour la Grande Tournée (question 2).
- **Déblocage** : finir l'izakaya V1 (`openVersion` le fait déjà). Un joueur qui l'a finie la
  voit s'ouvrir à la mise à jour.
- **Difficulté** : la même courbe de niveau que les autres (au-delà de 26, PV × 1,33 et
  dégâts × 1,25 par niveau), une rampe propre calée par simulation à deux héros avec les
  chaînes 10 et 9. Visées : stage en 4 à 8 min, caïd en 40 à 90 s, boss en 2 à 3 min.
  Les coups et sauces d'ici s'obtiennent tôt (un tous les un à deux stages).
- **Budget** (≤ 90 appels, ≤ 90 000 triangles) : décor 45 appels et 30 000 triangles au
  plus (règle des thèmes) ; sbire, rapide, tireur, soutien ≤ 3 000, costaud ≤ 4 000, caïd
  ≤ 8 000. Bourses, plumes, cordes, mèches et lignes au sol : géométries partagées et
  instanciées, 6 appels au plus en tout. Perroquet : un seul à l'écran, ≤ 800 triangles,
  1 appel. Pire cas à mesurer dès le pilote : deux héros, 5 ennemis, Mutinerie, sauces.

### Lots parallèles

| Lot | Contenu | Fichiers surtout | Après |
|---|---|---|---|
| 0 | Ossature : région 3, types, 72 fiches provisoires, libellés | `game/waves.ts`, `content/caraibes.ts` | — |
| 1 | La Criée : 24 modèles | `content/caraibes-criee*.ts` | 0 |
| 2 | Le Jardin : 24 modèles | `content/caraibes-jardin*.ts` | 0 |
| 3 | Le Boucan : 24 modèles | `content/caraibes-boucan*.ts` | 0 |
| 4 | Commodore et 4 décors | `content/caraibes-boss.ts`, `render/themes-caraibes-*.ts` | 0 |
| 5 | Butin, Mutinerie, abordage, perroquet, canonnier | `game/butin.ts`, branchements dans `combat.ts` (un seul auteur) | 0 |
| 6 | École du lélé : coups, gestes, effets | `game/moves-lele.ts`, `render/moveAnims-lele.ts` | 0 |
| 7 | Sauces d'Iris, réactions, effets, chaîne 9 | `game/sauces.ts`, `reactions.ts`, `iris.ts`, `render/sauce-fx.ts` | chantier Iris fusionné |
| 8 | Barre, panoplies, attitudes, objets, carte, répliques | `ui/`, `content/cosmetics*.ts`, `content/lines-*.ts` | refonte téléphone fusionnée |
| 9 | Musique et bruitages | `core/audio.ts` ou `core/caraibes-sfx.ts` | 0 |
| 10 | Intégration, simulation, équilibrage, recette mobile | — | tous |

Pilote conseillé avant de tout lancer : la famille Morue, le décor de la Criée et le Butin
jouables ensemble.

## 8. Trois questions

1. **Le nom du restaurant** : La Cambuse Échouée, Le Perroquet Payeur ou L'Ancre et la
   Louche ? *Recommandé : La Cambuse Échouée.*
2. **La Grande Tournée doit-elle exiger les trois restaurants ?** *Recommandé : oui, comme
   « toute la planète libérée », mais un joueur qui y avait déjà droit à la mise à jour le
   garde une fois.*
3. **Trois sauces pour Iris (chaîne à 9) ou deux (chaîne à 8) ?** *Recommandé : trois, une
   par poste ; si la chaîne devient illisible sur téléphone, on retire la Boucanée.*

## Notes de fusion (K5, coups et sauces)
- `render/iris-tirs.ts` : `TIRS` et `IrisTir` passent de `SauceId` à `SauceGeste` ; `game/duo.ts` : `gesteDe(s.sauce)` pour `PAS`, `nomDuTir`, `mainDuTir` ;
  `render/sauce-fx.ts` : arc du jet indexé par `gesteDe(sauce)` ; `game/reactions.ts` : garder les deux séries d'ajouts.
- Gestes d'Iris à dessiner : chien (à genoux, secoue le bocal à deux mains puis le lance d'un coup de poignet bas) ; coco givrée (tourne une sorbetière à la hanche,
  tire bras tendu en détournant la tête) ; boucanée (souffle dans l'embout, balaie en reculant, chasse la fumée de l'autre main).
- À refaire après fusion : table de « Chaîne recommandée », prix des emplacements 7 à 9, talents propres aux trois sauces, `fillGrogne` par une méthode publique.
