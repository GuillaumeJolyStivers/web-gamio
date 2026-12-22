# Charte graphique : « le niveau Gaspard »

L'utilisateur a validé le nouveau Gaspard et veut **tout le jeu à ce niveau et dans ce
style**. Référence : `render/hero-*.ts`. Tout reste généré en code, original, léger.

## Règles communes

1. **Volumes sculptés**, pas de primitives empilées : profils galbés, transitions douces,
   silhouette reconnaissable à 100 px. Outils : `hero-forme.ts` (nappes, anneaux, tubes effilés).
2. **Matières distinctes** par le lustre (alpha du sommet) : mat (tissu, terre, farine),
   satiné (peau de légume, viande), humide ou brillant (tomate, sauce, œil), métal.
3. **Modelé peint** : dégradés par sommet, ombre sous les formes et dans les creux, veines,
   fibres, taches, grillé. Jamais une couleur unie sur un grand volume, jamais de blanc cramé.
4. **Liseré froid** discret sur les bords pour détacher les silhouettes du décor.
5. **Regards vivants** : œil en amande, iris coloré, pupille, reflet, paupières épaisses,
   sourcils fuselés ; bouche dessinée. L'expression dit le rôle (hargneux, sournois, las…).
6. **Mains et pieds finis** : gants à pouce et doigts groupés, chaussures avec semelle, empeigne.
7. **Accessoires en vraie matière** : tissu plié, cuir cousu, métal poli ; posés, jamais flottants.
8. **Cartoon, pas réaliste** : les ennemis restent des aliments caricaturés, drôles et menaçants.

## Décors

Bords arrondis ou chanfreinés, ombre de contact, bois veiné, carrelage aux joints et reflets
discrets, lumière chaude à droite et froide à gauche, arrière-plan **moins contrasté et moins
saturé** que les personnages : on lit d'abord la mêlée.

## Interface et effets

Papier de ticket, ardoise, inox, rouge tomate. Icônes et portraits dans le trait du portrait de
la barre de vie. Morceaux coupés, jus et projectiles : mêmes matières que l'ennemi.

### Une barre de vie par monde (demande de l'utilisateur)

Chaque région livre **son habillage de barre de vie**, débloqué en battant son boss de région et
choisi dans le Vestiaire. Règle permanente : pas de nouvelle région sans sa barre.

| Monde | Barre | Idée | Déblocage |
|---|---|---|---|
| (départ) | La lame du chef | couteau | de base |
| Bistrot | L'ardoise du bistrot | nappe à carreaux, ardoise à la craie, baguette qui se grignote | Pot-au-feu Suprême |
| Izakaya | La planche à sushis | planche de bois, rangée de sushis qui disparaissent, baguettes, lanterne | Le Bol Sans Fond |
| Régions suivantes | à définir avec la région | | boss de région |

« Le ticket de commande » et « La casserole en cuivre » se gagnent autrement (paliers de KO, fermeture).

## Budgets (mobile)

Sbire, rapide, tireur, soutien ≤ 3 000 triangles ; costaud ≤ 4 000 ; caïd ≤ 8 000. Scène entière
≤ 90 appels de dessin et ≤ 90 000 triangles avec 5 ennemis ; niveau de détail réduit en mode
« bas » (`render/quality.ts`). Géométries partagées entre exemplaires, matériaux partagés.

## Ordre des travaux

1. **Pilote** : atelier commun des ennemis + les Racines ; lumière + décor du poste légumes.
2. **Déploiement** : bistrot (légumes, grill, pâtisserie, Passe), puis izakaya, en parallèle.
3. **Finitions** : morceaux, projectiles, effets, interface, écran titre, vignette du jeu.
