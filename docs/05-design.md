# 05 — Design

> Statut : **direction artistique validée : l'encre**. Les détails (polices, maquettes) restent à définir.

## Direction artistique : l'encre

Le site est pensé comme une **feuille de papier sur laquelle l'encre vit** : elle coule, se diffuse, éclabousse, se rétracte. Le visiteur ne lit pas une page figée, il regarde l'encre se poser.

### Principes

1. **Noir et blanc avant tout.** L'encre et le papier. Les nuances viennent de la dilution (gris), pas de la couleur.
2. **Le mouvement est le langage.** Chaque apparition, transition ou interaction a une raison « encre » : diffusion, goutte, trait de pinceau, tache qui se forme.
3. **Organique, pas mécanique.** Courbes d'animation douces et irrégulières, bruit (noise), bords imparfaits. Éviter les animations trop lisses ou trop numériques.
4. **Contraste fort, beaucoup de vide.** Le blanc du papier est un élément de composition, pas un fond par défaut.
5. **La 3D sert la matière.** Elle rend l'encre (fluide, volume dans l'eau, relief du papier), elle n'est pas là pour faire « effet 3D ».

### Motifs visuels et interactions envisagés

| Motif | Où | Technique pressentie |
|-------|----|----------------------|
| **Fleur qui pousse** (validé, en place) | Hero d'accueil | Shader + carte de croissance, voir ci-dessous |
| **Montagne** (en place) | Section noire après la plongée (Depths) | Modèle GLB exporté de Blender + shader maison, flocons en shader, voir « La montagne » |
| **Descente en parapente** (en place) | Après le parcours des compétences (Depths) | Caméra sur une courbe au-dessus du relief, mer de nuages et flocons en shader, voir « La descente en parapente » |
| **Remontée sous les nuages** (en place) | Après la page « Projets » (Depths) | Même couche de nuages vue d'en dessous, couloir à l'envers, voir « La remontée, sous les nuages » |
| Encre qui se diffuse dans l'eau (volume 3D) | À placer | Shader de fluide ou de bruit volumétrique (Three.js / React Three Fiber) |
| **Curseur d'encre** (en place) | Global (niveau Complet, souris) | Rond + petite traînée, shaders maison, voir « Le curseur d'encre » |
| **Nom écrit à l'encre** (en place) | Accueil | Texte en texture + shader, voir « L'arrivée sur l'accueil » |
| **Encre dans l'eau** (en place) | Nom, fleurs et tous les textes (niveau Complet, souris) | Champ partagé en coordonnées d'écran + shaders maison, voir « L'encre dans l'eau » |
| Texte qui « boit » l'encre en apparaissant | Titres | GSAP SplitText + masque ou filtre SVG (`feTurbulence` + `feDisplacementMap`) |
| Transition de page en lavis d'encre | Changement de page | Overlay WebGL ou masque SVG animé, orchestré par GSAP |
| Images de projets révélées par une tache | Cartes et pages projets | Shader de révélation par bruit sur un plan texturé |
| Grain de papier | Global | Texture en overlay (CSS ou shader léger) |
| Défilement fluide | Global | Lenis + GSAP ScrollTrigger |

> Ces motifs sont des pistes : chacun sera validé en maquette ou en prototype avant d'être développé.

### La fleur du hero

Un dessin à l'encre de Louis (`assets/flower/source.webp`) se **dessine trait par trait** à l'arrivée sur la page, comme tracé au pinceau. **Toutes les branches d'abord** (tiges, feuilles, traits fins), depuis la base ; **les pétales seulement une fois les branches finies**, fleur par fleur. Chaque trait part de sa base (ou du cœur de la fleur) et s'allonge jusqu'à sa pointe ; rien n'apparaît « d'un coup ». Le dessin est **en deux exemplaires collés** au centre de l'accueil, l'original à gauche et son miroir à droite (fleurs tournées vers la droite, prop `mirrored`), tracés en même temps. Voir « L'arrivée sur l'accueil » ci-dessous pour la suite.

- **Carte de tracé** (`public/flower/growth.png`, 16 bits) : le moment où chaque pixel est tracé. Générée par `pnpm flower:map` (`scripts/flower/gen_growth_map.py`) :
  1. découpage du dessin en traits (watershed sur la distance à l'encre : grosses taches coupées en pétales, traits fins en tronçons) ;
  2. classement : un trait est une **branche** s'il est hors des fleurs, ou s'il est long (≥ 60 px) et fin ou très allongé ; sinon c'est un **pétale** (taches larges, points et étamines au cœur des fleurs) ;
  3. ordre : toutes les branches depuis la base des tiges, puis les pétales fleur par fleur (centre, puis en tournant). Le script vérifie qu'aucun pétale ne commence avant la fin des branches ;
  4. chaque trait est tracé à vitesse de pinceau constante (durée selon sa longueur), avec une courte pause entre deux traits ;
  5. les petites taches apparaissent quand le pinceau passe à côté.
  Réglages en tête du script (bases des tiges, cœurs et rayons des fleurs, ordre, découpage, vitesse, pauses). `scripts/flower/strokes-preview.png` montre les traits numérotés dans leur ordre (branches en bleu, pétales en rouge).
- **Shader** (`src/shaders/flower.ts`) : un « pinceau » avance sur la carte ; bord légèrement irrégulier ; l'encre juste tracée est plus diluée puis sèche.
- **Durée** : `durations.draw` dans `src/lib/tokens.ts` (2,5 s, vitesse constante ; environ 1/3 pour les branches, 2/3 pour les pétales). En développement, la touche **R** rejoue le dessin.
- **Miroir** : `mirrored` retourne les coordonnées dans le vertex shader (animé) ou l'image en CSS (`-scale-x-100`, Statique).
- **Niveaux** : Complet et Allégé jouent l'animation ; Statique et sans JavaScript affichent `public/flower/ink.png`.

### L'arrivée sur l'accueil

`src/components/sections/Hero.tsx`, orchestré via `src/lib/intro.ts` :

1. **Les deux fleurs collées se dessinent** (2,5 s). La marge transparente du dessin est compensée (`--glue`) pour qu'elles se touchent.
2. **Quand les deux ont fini** (événement `flower-drawn`), **elles s'écartent** (`durations.part`, 1,2 s) : GSAP anime la variable CSS `--parted` de 0 à 1, les fleurs ne bougent que par `translate`. L'écart est calculé sur la largeur réelle du nom (mesurée en JS, `--name-w`).
3. **« Louis Nourry » s'écrit à l'encre** entre elles (`durations.nameWrite`, 1,4 s) : de gauche à droite, front irrégulier. Le nom est en **noir plein** (couleur `ink`), jamais grisé : ni grain, ni encre fraîche diluée, ni éclaircie au passage du curseur.
4. **La mention « · création d'automatisations · »** s'écrit en même temps que le nom, centrée dessous : petite, graisse normale, entre deux points médians (choix de Louis). C'est du texte HTML (`site.title`) révélé par le masque `.ink-writing`, hors du flux pour que le nom reste centré. Elle se fend au curseur comme les autres textes, sauf pendant la plongée.
5. **Au passage du curseur** (niveau Complet, souris uniquement), les lettres se fendent comme de l'encre dans l'eau, puis se reforment (voir « L'encre dans l'eau »).

Technique :

- **Le nom est un vrai `<h1>`** (accessibilité, SEO). En Complet / Allégé, son texte est transparent et il est redessiné en WebGL (`components/canvas/name/`) : le texte est rendu dans un canvas 2D avec la police et la position du `<h1>`, puis passé au shader `src/shaders/name.ts`. Les mesures sont ramenées à la taille hors zoom : au retour par `/#projets` ou `/#contact`, l'accueil est déjà grossi par la plongée quand le nom est dessiné.
- **Police et mise en forme** (maquette Figma de Louis) : **SF Pro** Heavy (token `font-sf`), sur deux lignes alignées à gauche, « Nourry » collé sous « Louis » (interligne 0,68), lettres serrées jusqu'à se toucher (-0,08 em). Sa licence interdit de l'héberger sur le web : elle passe par la pile de polices système, donc SF Pro sur Mac / iPhone / iPad, et Segoe UI, Roboto… ailleurs. Le texte redessiné en WebGL reprend la police, la graisse et l'espacement calculés du `<h1>`, ligne par ligne (`[data-line]`), posé sur la ligne de base réelle de chaque ligne.
- **Niveaux** : Allégé = même séquence sans réaction au curseur ; Statique et sans JS = état final directement (fleurs écartées, nom en HTML). Une sécurité ouvre la séquence si une fleur ne signale jamais sa fin.
- **Scroll bloqué pendant l'arrivée** (Complet / Allégé) : on ne peut pas scroller tant que le nom n'est pas entièrement écrit, pour ne pas déclencher la plongée dans le « i » avant la fin de l'intro (voir `docs/10-scroll.md`).
- En développement, **R** rejoue toute l'arrivée.

**Le menu** (`SiteNav.tsx`), en haut à droite, s'écrit à l'encre **en même temps que le nom**, après les fleurs (choix de Louis). Avant, il n'est ni cliquable ni atteignable au clavier :

- De gauche à droite : « Mes compétences », « Mes projets » (texte noir sur papier, trait de pinceau au survol), puis « Me contacter » en **pilule noire**, l'élément mis en avant (choix de Louis). Sur petit écran, « Mes » est masqué à l'œil pour que tout tienne.
- **Sur l'accueil, à l'arrivée, sur la page « Projets » et le long d'« À propos »** (choix de Louis) : à l'arrivée, il s'efface au tout début de la plongée (`NAV_GONE`), puis n'est plus cliquable ni atteignable au clavier.
- **Saut immédiat** vers la première compétence ou la page « Projets » (`requestStep`, `src/lib/landing.ts`) : l'arrivée en cours se termine d'un coup, le scroll se débloque, et le focus passe sur le titre de l'étape. « Me contacter » ouvre `/contact`.
- **Page « Projets » du parcours** : même menu, qui s'écrit avec la liste et s'efface avec elle.
- **« À propos »** : même menu, qui s'écrit avec la première phrase et reste en place pendant que les phrases défilent.
- **Pages de projet et `/contact`** : même menu, au même endroit, visible tout de suite. Les liens rouvrent l'accueil directement à l'étape (`/#competences`, `/#projets`). Sur petit écran, le lien de retour passe sous le menu.
- **Statique et sans JS** : simples ancres `#competences` et `#projets`.

**L'invitation à scroller** « Scroll to explore » (en anglais, choix de Louis), petite et centrée en bas de l'écran : elle s'écrit à l'encre avec le nom, donc lisible quand le scroll se débloque, puis s'efface avec le menu. En Statique et sans JS, elle est simplement affichée.

### La plongée dans le « i »

Au scroll, on **entre dans le point du « i » de « Louis »** jusqu'à un écran noir (`Hero.tsx`, puis la section noire `Depths.tsx`) :

- La section d'accueil est **épinglée** pendant 2,06 hauteurs d'écran (`ZOOM_SCROLL`). Toute la scène (fleurs et nom) grossit autour du point du « i », qui glisse au centre de l'écran pendant la première moitié du scroll.
- **Zoom exponentiel** (vitesse perçue régulière) : à 96 % du scroll (`ZOOM_COVER`), le point couvre tout l'écran, coins compris (`ZOOM_OVERSHOOT`). Un calque noir verrouille ensuite un noir parfait (fini à 99 %, `ZOOM_BLACK`), raccord avec la section suivante. Ce verrouillage est court (8 % d'écran, contre 22 % avant) : demandé par Louis, il ne doit pas rester de scroll sans mouvement avant la montagne.
- **Pas d'écran vide entre l'accueil et la montagne** (demandé par Louis) : en Complet / Allégé, la section `Depths` remonte d'un écran sous l'accueil (`-mt-[100svh]`, l'accueil est au-dessus avec `z-[1]` et un fond papier opaque `bg-paper`, sans quoi le noir de la section se voit à travers pendant le zoom). Son épinglage commence donc dès la fin de la plongée, au lieu d'attendre qu'elle ait fini de remonter (1 écran de scroll où rien ne bougeait). L'accueil qui s'en va est noir, sous le canvas de la montagne : invisible.
- **Position du point** : la lettre est dessinée hors écran dans la police réellement utilisée (`src/lib/glyphDot.ts`), le point est le premier bloc d'encre en partant du haut. La lettre est isolée dans un `<span data-dot>` du `<h1>`.
- **Netteté** : dès que le zoom dépasse 3 % (`NAME_SWAP_SCALE`), le nom WebGL s'efface (`heroZoom.swapped` dans `src/lib/intro.ts`) et le `<h1>` HTML passe en noir. Avant ce seuil, c'est toujours le nom WebGL qui est affiché, pour garder sa coupure au curseur ; le texte HTML noir posé par-dessus la cacherait : le texte vectoriel reste net à tous les zooms, alors que la texture WebGL deviendrait floue.
- **La montagne dans le point** : à partir de 40 % de la plongée, la montagne apparaît toute petite et assombrie dans le point du « i », grandit avec lui, puis s'éclaire une fois l'écran noir (voir « Dans le noir : la montagne »).
- **Niveaux** : Complet et Allégé jouent la plongée ; Statique (et sans JS) n'a ni épinglage ni zoom, la section noire suit simplement l'accueil.

### L'encre dans l'eau

Le nom, **les fleurs et tous les textes du site** se comportent comme de l'encre dans l'eau (niveau Complet, souris) : **le curseur fend l'encre comme un doigt dans l'eau** — la lettre ou le pétale s'ouvre, les bords sont repoussés de part et d'autre du passage, avec un léger sillage dans le sens du geste — puis **l'encre se reforme en ~1 s**, la fente se refermant des bords vers le centre.

- **Selon la vitesse** : un passage lent (< 150 px/s) écarte à peine l'encre ; un geste rapide (≥ 1 400 px/s) coupe franchement. La fente reste **fine** : ~6 à ~20 px de large selon la vitesse.
- **Champ partagé** (`InkWater`, `src/shaders/water.ts`) : une texture en coordonnées d'écran (px CSS), en ping-pong en pleine résolution (pour garder la fente nette), pilotée par le curseur d'encre. Canaux : `rg` = déplacement de l'encre (px), `b` = coupure, `a` = coupure fine (35 % de la largeur) pour les petits textes. À chaque image : diffusion légère, résorption (coupure ~0,85 s, poussée ~0,6 s), puis tampon du segment parcouru par le curseur.
- **Lecture** : chaque shader d'encre inclut `waterSampling` et lit le champ sous son pixel (`gl_FragCoord`) : il va chercher l'encre à la position déplacée, masque la fente (bords bruités) et éclaircit l'encre au bord. Le branchement se fait avec `useInkWater(materialRef)` (`components/canvas/useInkWater.ts`). Une nouvelle scène d'encre réagit donc au curseur en deux lignes.
- **Petits textes** (choix de Louis) : la fente s'affine avec la taille du texte, pour que les paragraphes restent lisibles. Pleine à partir de 64 px, fine en dessous de 22 px, intermédiaire entre les deux (`waterFor` dans `water.ts`).
- **Compétences** : la page blanche plein écran (`SkillPage`) fend le texte et le dessin. Titre et dessin ont la fente large, numéro et paragraphe la fente fine (`boldZones` dans `pageTextures.ts`). Les traces laissées sur la neige ne réagissent pas.
- **Textes HTML** (« Projets », « À propos », page d'un projet) : ils restent du HTML, nets et cliquables. `InkTexts` (`components/canvas/text/`) ne redessine que l'encre dérangée : là où l'eau bouge, il recouvre le texte de papier et le repeint déplacé et fendu. Eau calme : rien n'est dessiné. Pour qu'un nouveau texte réagisse, il suffit de mettre `data-ink-water` sur son conteneur, **sur fond papier uni** (titres, paragraphes, listes ; sur le lien lui-même pour un lien isolé).
- Réglages : vitesses et durées en tête de `InkWater.ts` ; largeur de la fente, finesse (`FINE`) et poussée dans `water.ts` ; seuils de taille en tête de `InkTexts.ts`.

### Le curseur d'encre

En niveau Complet (desktop, souris), le curseur natif est remplacé par **un rond d'encre qui laisse une petite traînée** (`components/canvas/cursor/`, shaders `src/shaders/cursor.ts`) :

- Il pilote aussi le champ « encre dans l'eau » ci-dessus.
- **Trace** (`InkTrail`, ping-pong de textures demi-flottantes à mi-résolution) : à chaque image, la trace s'estompe (durée de vie ~0,12 s) et s'étale légèrement ; le curseur tamponne un segment arrondi entre sa position précédente et l'actuelle (pas de trou quand la souris va vite).
- **Affichage** : seuil bruité sur la trace → bords d'encre irréguliers, traînée qui s'amincit et pâlit en séchant ; le rond (7 px de rayon) est net, avec un liseré couleur papier pour rester visible sur l'encre noire.
- Le curseur natif est masqué (`html.ink-cursor`) seulement quand ce curseur est actif ; Allégé, Statique et clavier ne sont pas touchés.
- Pour passer au-dessus du contenu, **le canvas global est au-dessus de `<main>`** (`z-index: 20`, `pointer-events: none`) ; la vue du curseur est dessinée en dernier (`index` 10).

### La montagne

Une montagne 3D en noir et blanc, **sur fond noir** : silhouette inspirée de l'Everest (pyramide à trois arêtes) avec Lhotse au sud, la muraille du Nuptse à l'ouest et une couronne de sommets secondaires. Style minimaliste mais détaillé : arêtes, couloirs creusés dans le sens de la pente, érosion. Elle apparaît dans le point du « i » pendant la plongée et se tient dans la **section noire où l'on arrive ensuite** (voir « Dans le noir : la montagne » plus bas).

- **Rendu voulu** (aperçu : `public/mountain/mountain.webp`) :
  - **roche** gris anthracite, plus sombre dans les creux, plus claire sur les arêtes, avec des strates discrètes. Elle est volontairement plus claire que le fond pour que la montagne s'en détache. **De près**, on lit des fissures, des blocs et des bancs rocheux ;
  - **neige** couleur papier, grise à l'ombre et un peu plus grise dans les creux. Elle se loge dans les couloirs, sur les pentes douces et dans les creux de la roche, la roche reste sur les éperons. Ses bords s'effilochent sur la roche, jamais une découpe nette au polygone. De près, un grain fin, sans motif répété ;
  - **base** fondue dans le noir du fond : pas de bord de disque visible ;
  - **aucune facette visible**, même au ras du relief (descente en parapente) : l'éclairage vient d'une carte de relief, pas des triangles.
- **Haute définition** (`scripts/mountain/hd.py`, lancé dans Blender) : part de la forme d'origine (objet `Montagne` du `.blend`, grille 420 × 420, qu'il ne modifie pas), l'interpole en douceur sur 2048 × 2048 points (≈ 0,012 unité) et ajoute du relief fin : crêtes dentelées, nervures dans le sens de la pente, bancs rocheux interrompus et éboulis sur la roche raide ; surface calme sous la neige. Ce relief reste petit (±0,05 unité) : la forme, les patchs et le trajet du parapente ne bougent pas. Autour des 5 patchs (lus dans `src/lib/skillsTour.ts`), la neige est forcée sur 0,8 unité (fondue jusqu'à 1,3) : la plongée finit dans de la neige pleine.
- **Fichiers** : la source est `assets/mountain/mountain.blend` (Blender 5.3). Les exports sont dans `public/mountain/` :

  | Fichier | Niveau | Poids | Contenu |
  |---------|--------|-------|---------|
  | `mountain.glb` | Complet | ~930 Ko (~120 Ko compressé par le serveur) | grille régulière 410 × 410, ≈ 0,06 unité, ~104 000 sommets |
  | `mountain-lite.glb` | Allégé | ~235 Ko | grille 205 × 205, ~26 000 sommets |
  | `data.webp` / `data-lite.webp` | Complet / Allégé | ~780 / ~245 Ko | carte de données, 2048 / 1024 px |
  | `normal.webp` / `normal-lite.webp` | Complet / Allégé | ~690 / ~190 Ko | carte de relief, 2048 / 1024 px |
  | `rock-detail.webp` / `-lite` | Complet / Allégé | ~500 / ~170 Ko | matière de roche, 1024 / 512 px |
  | `snow-detail.webp` / `-lite` | Complet / Allégé | ~175 / ~45 Ko | matière de neige, 512 / 256 px |
  | `mountain.webp` | Statique et sans JS | ~80 Ko | rendu 1920 × 1080 de la vue caméra |

  Total : ~3,1 Mo en Complet, ~0,9 Mo en Allégé.
- **Contenu des GLB** : `POSITION` seule, **aucun matériau**. La base sous y = 0,25 (exactement la couleur du fond) n'est pas exportée. Compression `EXT_meshopt_compression`, décodée par défaut par `useGLTF` de drei (sans CDN). Indices sur 32 bits. Y vers le haut, environ 22,5 × 22,5 unités au sol pour 9,4 de haut, base vers y = 0.
- **Cartes** (projection de dessus, `uv = ((x + 12) / 24, (12 − z) / 24)`, données en linéaire, sans conversion sRGB) :
  - `data` : `r` = masque de neige doux (le seuil se fait au pixel), `g` = creux (0) ou arêtes (1), 0,5 sur une pente neutre, `b` = strates ;
  - `normal` : normales du relief haute définition, repère de l'objet (Y vers le haut), encodées en `n × 0,5 + 0,5`.
- **Matières** (Poly Haven, CC0) : `rock-detail` vient de *Marble Cliff 03* (Amal Kumar), `snow-detail` de *Snow 02* (Rob Tuytel), importées en 1k avec le MCP Blender. Rangées en une image RGBA : `rg` = relief fin (repère tangent, convention OpenGL), `b` = gris, `a` = hauteur. Répétées (roche ×1,1 par unité, neige ×2) et projetées sur trois axes, pour ne pas s'étirer sur les falaises.
- **Shader du site** (`src/shaders/mountain.ts`), qui refait le matériau Blender `Montagne_HD`. Valeurs de référence, en sRGB :
  1. roche = dégradé sur `g` : `#191919` (0,25) → `#343434` (0,5) → `#525252` (0,78), multiplié par 0,8 à 1,2 selon `b`, puis par 0,62 à 1,38 selon le gris de la matière de roche ;
  2. neige = `r` + bruit (grande échelle ±0,15, fine ±0,08) + creux de la roche (`(0,5 − a) × 0,3`), puis `smoothstep(0.44, 0.56)` ;
  3. couleur de neige = dégradé sur `g` : `#cecbc7` (0,30) → `#f4f1ea` (0,62), nuancée par le gris de la matière de neige ;
  4. relief = carte `normal`, puis relief fin des matières ; la neige mélange deux échelles décalées (×1 et ×0,37) à faible intensité, sinon les petits creux de la matière dessinent des croix et des tirets répétés ;
  5. **proximité** : les matières apparaissent entre 22 et 6 unités de la caméra (et une 2ᵉ échelle de roche, plus fine, sous 4 unités, en Complet), pour garder une vue d'ensemble graphique ;
  6. éclairage diffus seul (pas de reflet) : soleil d'intensité 2,6, venant de 35° au-dessus de l'horizon, plus une lumière d'appoint d'intensité 0,7 à l'opposé, sans ombre. Calculé dans le repère de l'objet (les lumières y sont ramenées dans le vertex shader) ;
  7. fondu de la base : entre y = 0,4 et y = 3,4 (`smoothstep`), la surface passe de la couleur du fond (`ink`) au rendu éclairé.
- **Modifier la montagne** : ouvrir `assets/mountain/mountain.blend` dans Blender, puis lancer `scripts/mountain/hd.py` (onglet Scripting, ou `blender assets/mountain/mountain.blend --python scripts/mountain/hd.py`) : il régénère cartes, maillages et GLB. Pour changer de matière : importer la texture Poly Haven en 1k (png), l'indiquer dans `DETAIL` en tête du script, puis appeler `pack_detail()`. Ensuite : `pnpm mountain:flight`, vérifier les 5 patchs (paysage et portrait), et refaire les rendus Statique (`mountain.webp` depuis la caméra de la scène, `summit.webp` avec `render-summit.py`).

#### Dans le noir : la montagne

`src/components/sections/Depths.tsx`, scène dans `components/canvas/mountain/` :

- **Rotation** : avant le parcours des compétences, la montagne fait **un tour complet sur elle-même en 2 min**, en continu (la caméra, les lumières et la neige ne tournent pas). Le tour n'avance que lorsqu'elle est visible : elle apparaît toujours de face. Pendant le parcours, c'est le scroll qui la fait tourner (voir « Le parcours des compétences »). Sa `<div>` repère est **fixe sur tout l'écran** : elle reste en place pendant qu'on scrolle dans la section.
- **Apparition dans le point du « i »** : à partir de 40 % de la plongée (fondu jusqu'à 50 %), la scène apparaît **toute petite dans le point**, **assombrie** (35 % de son éclairage). Elle est réduite à la largeur du point, centrée sur lui et découpée par son disque, puis **grandit avec lui** jusqu'à occuper tout l'écran. `Hero` publie la position et le rayon du point à l'écran (`heroZoom.dotX`, `dotY`, `dotRadius` dans `src/lib/intro.ts`) ; le cadre est appliqué dans les shaders (`src/shaders/frame.ts`).
- **Éclairage** : une fois **entré dans le noir** (99 % de la plongée, écran entièrement noir), elle **s'éclaire en ~2 s** (dans le temps, pas au scroll). Si l'on remonte, elle s'assombrit vite, puis disparaît sous 40 %. Dans la section Depths, elle est plein écran et éclairée. État partagé : `depthsScene` dans `src/lib/depths.ts`, recalculé à chaque image par `MountainView`.
- **Cadrage à fond perdu** : caméra de la scène Blender (position, cible), champ resserré (30° en horizontal au lieu de 39,6°) ; le champ vertical reste entre 19° et 27° pour garder le sommet dans l'image sur écran très large et faire déborder la montagne sur les côtés sur écran étroit.
- **Shader** (`src/shaders/mountain.ts`) : refait `Montagne_NB` (voir plus haut) en linéaire, sortie sRGB. Lumière Blender divisée par π (diffus), × 1,3 pour retrouver la neige de `mountain.webp`.
- **Flocons** (`src/shaders/snow.ts`, `Snow.tsx`) : très clairsemés (70 en Complet, 35 en Allégé), petits, peu opaques, couleur papier. **Tout le mouvement est dans le shader** : chaque flocon a une position de départ aléatoire fixe et tombe en boucle dans une boîte autour de la montagne, avec un balancement. Ils passent devant et derrière la montagne (test de profondeur), les plus proches sont plus gros et plus flous.
- **Vent du curseur** (Complet, souris) : les flocons à moins de ~220 px du curseur sont poussés dans le sens du geste, selon sa vitesse, puis reprennent leur chute quand le geste se calme.
- **Niveaux** : Complet = GLB complet, cartes 2048 px, deux échelles de roche, + 70 flocons + vent ; Allégé = `mountain-lite.glb`, cartes et matières `-lite`, une seule échelle de roche, + 35 flocons, sans vent (apparition dans le point et rotation dans les deux) ; Statique et sans JS = `mountain.webp` à fond perdu (`object-cover`), sans flocons.
#### Le parcours des compétences

Les compétences sont écrites **sur la neige de la montagne**. La section est épinglée (`SCROLL_PER_PATCH` = 180 % d'écran par compétence) et le scroll pilote tout, **sans cran** :

1. la caméra **plonge dans un patch de neige** jusqu'à ce que l'écran soit entièrement **blanc papier** (même mécanique que la plongée dans le « i ») ;
2. sur cette page blanche, **la compétence s'écrit à l'encre** (petit numéro, titre en SF Pro Heavy, paragraphe), dans l'ordre de lecture, en `durations.pageWrite` (1 s, dans le temps et non au scroll), pendant que **son dessin se peint** à côté ;
3. au scroll suivant, la caméra **ressort** : le texte rapetisse et **reste écrit sur la neige**, en petit (une trace d'encre) ;
4. la montagne **tourne vers une autre face** (toujours dans le même sens), puis la caméra replonge dans le patch suivant ;
5. après la 5ᵉ compétence, retour à la vue d'ensemble, puis la **descente en parapente** (voir plus bas), dans le même épinglage.

**Départ immédiat** (demandé par Louis) : le parcours commence directement à la rotation vers le 1er patch (`TOUR_START` = 0,1), sans le temps de « sortie du patch précédent », qui n'existe pas au premier. Avec le chevauchement de l'accueil, la caméra se pose sur la 1ʳᵉ page à 3,32 écrans de scroll depuis le haut (contre 4,64 avant).

**Coup de frein à chaque page** (demandé par Louis) : en descendant, à l'arrivée sur chaque page blanche, l'élan du scroll est coupé (`brakeScroll` dans `src/lib/scrollLock.ts`). Un gros coup de molette ou de trackpad s'arrête **pile sur la page**, même s'il l'aurait sautée d'un bond, et il faut scroller à nouveau pour repartir. Le scroll n'est bloqué que **0,15 s** (raccourci à la demande de Louis : jusqu'à 1,2 s avant, trop long). Ensuite, la **fin de l'élan du même geste** (l'inertie du trackpad, qui décroît sans pause) est ignorée, jusqu'à 1,5 s au plus (`swallowWheel`, branché sur l'option `virtualScroll` de Lenis) ; un **nouveau geste** (après 80 ms de silence, ou un coup plus fort que le précédent) repart aussitôt. Pas de frein en remontant, ni en niveau Statique.

**Une page écrite le reste** : en remontant, les traces restent sur la neige et le texte n'est pas réécrit.

- **Contenu** : `src/data/skills.json` (titre + paragraphe + dessin, dans l'ordre du parcours).
- **Patchs et découpage** (`src/lib/skillsTour.ts`) : 5 patchs trouvés sur le GLB (grandes zones de neige peu courbées, dégagées, à des azimuts ~6°, 79°, 140°, 191° et 297°). Pour chacun : centre, direction de la caméra et distance (taille de la page sur la neige). Centre et distance sont réglés pour que, caméra posée, **la neige remplisse tout l'écran sans un pixel de roche**, en paysage comme en portrait (mesuré sur le rendu) : on plonge vraiment dans la neige. `tourState(s)` découpe chaque étape : sortie du patch précédent (0 → 0,3), rotation (0,1 → 0,5), plongée (0,3 → 0,8), page blanche (0,8 → 1, `arrivalOf(k)` donne l'arrivée sur le patch k).
- **Le texte est projeté** sur la montagne depuis la pose de caméra de son patch (projection de texture, `applyPage` dans `src/shaders/mountain.ts`). Vu depuis cette pose, il tombe exactement à sa place à l'écran ; vu de loin, il épouse le relief. Il ne s'applique qu'aux surfaces tournées vers le patch et proches de lui en profondeur (il ne traverse pas la montagne).
- **Papier** : aucune forme dessinée sur la neige (pas de rectangle ni de masque, qui se voyaient comme un carré blanc). La roche sort du cadre vers 85 % de la plongée ; de 82 à 98 %, toute la neige à l'écran blanchit d'un bloc jusqu'au papier (`uWhiten`). À l'arrivée, une page plein écran (`SkillPage.tsx`, `src/shaders/page.ts`) prend le relais au pixel près, pour un papier parfait même là où la montagne laisserait voir le fond.
- **Texture d'une page** (`pageTextures.ts`) : les `<article data-skill-page>` sont de vrais articles HTML, mis en page à la taille de l'écran, texte transparent (lecteurs d'écran, sélection). Chaque mot est redessiné dans un canvas 2D à sa place réelle ; l'alpha est l'encre, le rouge le moment du passage du pinceau (proportionnel à la longueur tracée). Taille max. 2048 px (Complet) ou 1280 px (Allégé), avec mipmaps pour la trace vue de loin.
- **Dessins** : un dessin à l'encre par compétence (engrenage, nœud, plume, mousqueton, pinceau), dans le style des fleurs. Sources dans `assets/skills/` (PNG 1080 px, générés par IA), versions du site dans `public/skills/` (WebP transparent, 15 à 20 Ko, même échelle pour tous), produites par `scripts/skills/drawings.py`. À droite du texte à partir de 36rem de large (34 % de la largeur), au-dessus en dessous (56 %). Décoratifs (`aria-hidden`). En Complet et Allégé, `pageTextures.ts` les ajoute à la texture de la page : le pinceau les balaie en diagonale, avec un front ondulé, et ils restent sur la neige avec le texte. En Statique et sans JS, ils sont affichés tels quels.
- **Flocons** : ils s'effacent pendant la plongée.
- **Niveaux** : Complet et Allégé jouent le parcours ; Statique et sans JS affichent les compétences à la suite de l'image de la montagne, chacune sur une page papier pleine hauteur.

#### La descente en parapente

Une fois toutes les compétences explorées, on **monte au sommet** puis on **dévale la montagne à la première personne**, comme en parapente, on rase une mer de nuages puis on pique dedans : en traversant sa surface, l'écran devient la page blanche. Même épinglage que le parcours, `FLIGHT_SCROLL` = 960 % d'écran de plus, piloté au scroll (remonter fait remonter la pente à reculons). Aucune voile à l'écran, aucun texte : la caméra seule. **La caméra ne tangue pas** (demandé par Louis) : ni roulis dans les virages, ni balancement, l'horizon reste droit ; seul le regard change de direction, en douceur.

1. **Montée** (0 → 46 % de la descente) : depuis la vue d'ensemble, sans coupure, la caméra file vers la montagne, freine et **longe la paroi au plus près** (demandé par Louis) : une spirale qui contourne le pic par le nord en montant, à ~2 unités du relief, puis se pose au-dessus du sommet. **Rotation régulière** (demandé par Louis, la rotation était « indigeste ») : l'allure de la montée est réglée sur un coût qui compte la distance parcourue **et la rotation du regard** (1 radian vaut 60 unités, `TURN_WEIGHT` dans `flightCamera.ts`), et ce coût avance à vitesse régulière au scroll (élan sur 12 %, freinage sur 22 %, `climbEase`). L'approche en ligne droite, où le regard ne tourne pas, est donc rapide ; la spirale, où il tourne de ~200°, prend la majeure partie de la montée. Le regard tourne au plus de ~65° par écran de scroll, à vitesse quasi constante (avant : pic à 140° par écran, concentré sur 1,5 écran). Le regard reste **centré sur le pic** pendant toute la spirale (écart ≤ ~10°), puis glisse du pic vers la vallée sur la fin (de 40 à 46 %, `TURN_FROM`) : arrivé au sommet, on regarde la vallée sans virage final. Enfin, la direction du regard est **lissée** (moyenne en cloche sur ±0,8 écran de scroll, `SMOOTH_SPAN`), pour qu'aucune rotation ne démarre ni ne s'arrête sèchement. Le champ passe du téléobjectif (~23°) à un champ de première personne (58°). La mer de nuages apparaît dans les vallées ;
2. **Arrêt au sommet** (46 → 49 %, ~0,3 écran ; avant 0,6 écran plus un long ralentissement, demandé par Louis : « le scroll est long ») : on avance à peine, le regard plonge de ~30° vers la vallée, au-dessus de la mer de nuages. Pas de texte ni de blocage du scroll (le message « Welcome to my world » a été retiré à la demande de Louis) ;
3. **Descente** (49 → 100 %) : on bascule dans le grand couloir de l'ouest, le regard porté à 6 unités devant soi (`LOOK_AHEAD`, 2,2 avant : le regard piquait à -60° au départ puis se relevait, et balançait de gauche à droite), de plus en plus vite, à distance moyenne du relief (jamais moins de ~0,5 unité) ; le champ s'élargit avec la vitesse (+12°). Le bas du couloir est sous la mer de nuages : on en rase le dessus (~0,1 à 0,3 unité au-dessus) ;
4. **Entrée dans le nuage** (~94 → 100 %) : en sortie de vallée, la caméra **pique** dans la mer de nuages (le regard plonge avec le trajet) ; on voit sa surface monter et remplir l'écran. **Au moment précis où la caméra passe sous la surface du nuage, à sa verticale, l'écran devient blanc d'un coup** (sur 0,04 unité de nuage traversée), vers 96-98 %. Si elle arrive par un trou, le blanc vient quand elle s'enfonce sous le milieu de la couche. Piloté au scroll : on ressort du nuage si l'on remonte. Puis **page blanche** jusqu'à la fin de la section. (Il n'y a plus de fondu en lavis depuis les bords, demandé par Louis : c'est le nuage qui fait le blanc.)

- **Trajet** (`src/lib/flight.ts`) : points de passage dans le repère de l'objet (montée, sommet, descente), courbe Catmull-Rom centripète partant de la vue d'ensemble. La montagne ne tourne plus pendant la descente (elle reste sur la face de la 5ᵉ compétence) : le trajet est passé une fois dans le monde (`flightCamera.ts`). `flightDistance(f)` règle la vitesse : montée à vitesse constante (son allure réelle est réglée par `warp` dans `flightCamera.ts`, voir « Montée »), nulle au sommet, puis accélération continue. La table longueur → paramètre de la courbe est fine (8 000 segments) : avec celle de three par défaut (200), la vitesse changeait par paliers et la caméra donnait des à-coups.
- **Couloir** : trouvé sur le GLB (carte des hauteurs lissée, plus grande pente depuis l'épaule ouest du sommet ; tous les départs proches finissent dans la même vallée). `pnpm mountain:flight` (`scripts/mountain/flight-path.mjs`) vérifie la marge sous la caméra et la distance au relief le long du trajet : à relancer après toute modification du trajet ou de la montagne.
- **Mer de nuages en volume** (`Clouds.tsx`, `src/shaders/clouds.ts`, choisie par Louis parmi trois pistes : lavis, volume, lignes d'encre) : une couche de dômes couleur papier sous `CLOUD_TOP` (2,6), épaisse de 0,9 unité, qui dérive lentement et s'efface au loin dans le noir ; la montagne la perce et elle cache le pied, déjà fondu dans le noir. Avant, c'était un plan plat : au ras des nuages, il devenait un sol gris lisse.
  - **Relief** : la hauteur des dômes (bruit fractal, grandes nappes trouées et moutonnement dessus) est calculée une fois par image dans une texture (`CloudsHeight`, 1 024 px de côté, demi-flottants) qui couvre la mer de nuages ; de près, un grain de relief plus fin s'y ajoute.
  - **Tranches** : une pile de plans horizontaux, en un seul appel de dessin (`InstancedMesh`, `gl_InstanceID` = hauteur de la tranche), du bas de la couche au dessus. Chaque tranche est opaque là où le dôme dépasse sa hauteur. Les tranches sont fondues entre elles (transition sur 2,5 tranches et tramage au pixel par bruit à gradient entrelacé), sinon on voit des anneaux de loin et des rayures de biais.
  - **Lumière** : haut des dômes clair, cœur plus sombre (vu par les trous et sur les flancs), et en Complet l'ombre des dômes voisins côté opposé au soleil (même soleil que la montagne). Les trous deviennent des creux sombres dans la couche.
- **Page blanche** (`Whiteout`, plan plein écran couleur papier) : son opacité vient de `cloudEntry()` (`src/lib/clouds.ts`), calculée à chaque image par MountainView depuis la position de la caméra. Ce module recalcule en un point, sur le processeur, le même relief que la carte des nuages calculée sur la carte graphique (même bruit, même dérive, même horloge) : le blanc tombe là où l'on voit la surface. Si l'on change le relief dans `src/shaders/clouds.ts`, le changer aussi dans `src/lib/clouds.ts`.
- **Flocons** : ceux de la vue d'ensemble s'effacent au début de la montée ; d'autres tombent dans une boîte de 6 unités qui **suit la caméra** (ramenés par modulo, fondus au bord), plus gros et plus nets. En Complet, ils s'étirent en **traînées** selon leur déplacement à l'écran depuis l'image précédente (pose de 1/30 s, 80 px max.), et pâlissent d'autant.
- **Fin** : l'écran reste papier jusqu'à la fin de la section. La page « Projets » s'y écrit (voir plus bas).
- **Niveaux** : Complet = GLB complet, 160 flocons avec traînées, nuages à 5 octaves en 40 tranches, relief en 1 024 px, avec ombres ; Allégé = `mountain-lite.glb`, 80 flocons sans traînée, nuages à 3 octaves en 16 tranches, relief en 512 px, sans ombres ; Statique et sans JS = une image de la **vue depuis le sommet** (`public/mountain/summit.webp`, ~60 Ko), pleine hauteur après les compétences. Elle est rendue par Blender avec la mer de nuages (`scripts/mountain/render-summit.py`, qui n'enregistre pas le `.blend`) ; ses nuages restent un plan plat, ce qui suffit vu du sommet.

#### La page « Projets », dans le nuage

Écrite sur la page blanche où finit la descente. Choix de Louis : **liste épurée** sur un seul écran, nom du projet en très gros, chiffre fort en gras à droite, filets d'encre entre les lignes, « À venir » en gris clair pour les projets 2 et 3, **papier uni**, aucun dessin.

- **Vrai HTML** (`Projects.tsx`), pas de redessin en WebGL, pour des liens cliquables et un texte net. À partir de `PAGE_AT` (98,5 % de la descente, où l'écran est blanc à coup sûr), `MountainView` cesse de dessiner la scène et découvre la page, **dans la même image**.
- **Écriture** : un masque au bord irrégulier (`public/ink/front.svg`, classe `ink-writing`) passe sur chaque élément `[data-ink-write]`, dans l'ordre de lecture, et les filets `[data-ink-line]` se tirent, en `durations.projectsWrite` (1,2 s). Une seule fois : la page reste écrite.
- **Coup de frein** à l'arrivée, comme pour les compétences. En continuant, on quitte la page vers la remontée.
- **Survol et clavier** : un trait de pinceau souligne le nom (`ink-underline`, `public/ink/stroke.svg`). Toute la ligne est cliquable et ouvre `/projets/<slug>`.
- **Retour** : `/#projets` (`src/lib/landing.ts`) saute l'arrivée et se place directement sur la page, déjà écrite. Le clic sur un projet inscrit cette adresse dans l'historique : le bouton « précédent » y ramène aussi.
- **Niveaux** : identique en Complet et Allégé ; en Statique et sans JS, une section à la suite de la vue depuis le sommet.

La **page d'un projet** est une page papier sans 3D : grand titre, résumé, chiffres, puis titres à gauche et textes à droite.

#### La remontée, sous les nuages

Après la page « Projets », on se retrouve **tout en bas de la montagne**, sous les nuages, et on **remonte par le couloir de la descente, en sens inverse** (demandé par Louis : pas de spirale autour du pic), jusqu'à entrer dans le nuage qui cache le sommet : **nouvelle page blanche**. Même épinglage, `ASCENT_SCROLL` = 400 % d'écran, piloté au scroll dans les deux sens. Progression `a` (`depthsScene.ascent`) :

1. **Départ** (0 → 10 %, `ASCENT_LEAVE`) : le texte « Projets » s'élève et s'efface, il ne reste que le papier. Pendant que l'écran est blanc, la couche de nuages passe de `CLOUD_TOP` (2,6) à `CEILING_TOP` (8,6), et la caméra au fond de la vallée, sans que cela se voie. À sa hauteur d'origine, la couche ne laisserait presque rien à remonter dessous ;
2. **La brume se dissipe** (10 → 36 %, `ASCENT_CLEAR`) : au ras du sol, avec du recul, la montagne entière se dresse devant nous, le sommet caché par les nuages. Le blanc s'efface en volutes (`uMist`, `Whiteout`) pendant que la caméra avance déjà vers la paroi ;
3. **Remontée** : le couloir à l'envers, à moins d'une unité de la paroi par endroits. Le regard vise toujours l'axe du pic et ne fait que se lever : ni virage, ni roulis ;
4. **Entrée dans le nuage** : le blanc monte sur la dernière demi-unité sous le plafond, et l'écran est blanc à coup sûr à 97 % (`ASCENT_PAGE_AT`), avec un coup de frein. La page « À propos » s'y écrit (voir plus bas).

- **La caméra ne descend jamais** (demandé par Louis : une première version sortait du nuage par le haut et plongeait avant de remonter) : la hauteur des points de `ASCENT` ne fait que croître.
- **Plafond** : c'est la même couche (`Clouds.tsx`, `uBelow`), retournée (les dômes pendent), sans trou (`CEILING_FILL`) et sombre comme un lavis d'encre. La matière du lavis est calculée une fois par image dans la carte de relief (canal `g`), pas dans chaque tranche : 28 → 60 images/s sur un M2. Le blanc suit `ceilingEntry()` (`src/lib/clouds.ts`), calé sur le même relief.
- **Pied de la montagne** : la mer de nuages ne le cache plus, son fondu dans le noir descend donc plus bas (`BASE_FADE_ASCENT`).
- **Trajet** : `ASCENT` dans `src/lib/flight.ts`, vérifié par `pnpm mountain:flight` (marge minimale ~0,7 unité).
- **Niveaux** : Complet et Allégé jouent la remontée (nuages et flocons allégés comme pour la descente) ; en Statique et sans JS, elle n'existe pas : « À propos » suit directement « Projets ».

#### La page « À propos », au sommet

Écrite sur la dernière page blanche, dans le nuage qui cache le sommet. Choix de Louis : **phrase par phrase, en défilement latéral**. Une seule phrase à l'écran, en énorme, qui part vers la gauche pendant que la suivante arrive par la droite. Une première version (grosse phrase, puis deux paragraphes sur un seul écran) a été abandonnée : elle ressemblait trop à « Projets ». La dernière phrase mène au contact.

- **Même principe que « Projets »** : vrai HTML (`About.tsx`, phrases dans `src/data/about.ts`), découvert par `MountainView` à `ASCENT_PAGE_AT`, quand l'écran est blanc à coup sûr, avec le coup de frein à l'arrivée.
- **Défilement** (`src/lib/aboutTrack.ts`) : même épinglage, `ABOUT_SCROLL` = 80 % d'écran par phrase suivante (400 % pour 6 phrases), piloté au scroll dans les deux sens. Le mouvement **ralentit sur chaque phrase** pour laisser le temps de la lire, sans jamais s'arrêter (`DWELL`).
- **Écriture à l'encre** : le titre et la première phrase à l'arrivée (`durations.aboutWrite`, 1,2 s), les suivantes quand elles sont à moitié entrées (`durations.phraseWrite`, 0,8 s). Une seule fois.
- **Taille** : plus la phrase est courte, plus elle est grosse (`phraseSize`). La chute, « Aujourd'hui, elle se fait sans moi. », est la plus grosse.
- **Dernière phrase** : « Une tâche vous prend trop de temps ? », avec le bouton « Me contacter », un coup de pinceau plein (`InkButton`, `public/ink/button.svg`) qui s'étire au survol.
- **Retour** : `/#contact` ramène directement sur cette phrase, déjà écrite, comme `/#projets` pour les projets. Au clavier, Tab y amène aussi.
- **Trait de pinceau** en bas : il s'allonge d'un cran par phrase et montre où l'on en est. Décoratif.
- **Formation** : masquée tant que `about.education` vaut `null` (`TODO(contenu)`) ; une fois remplie, elle devient la deuxième phrase.
- **Niveaux** : identique en Complet et Allégé ; en Statique et sans JS, une section `#a-propos` à la suite des projets, avec les phrases empilées de haut en bas.

#### La page de contact

`/contact`, encre sur papier, sans 3D, comme la page d'un projet : la phrase en grand et l'invitation à gauche, le formulaire à droite (dessous sur mobile). Champs sans cadre, posés sur un filet d'encre qui s'épaissit quand on écrit. Après l'envoi, le message de confirmation remplace le formulaire ; en cas d'échec ou de trop d'envois, le texte saisi est gardé. Envoi : [ADR 0005](decisions/0005-formulaire-de-contact.md).

### Alternance encre / papier

Pas de « mode sombre » classique. Les sections alternent **encre sur papier** (fond clair) et **papier sur encre** (fond noir), comme si l'encre recouvrait la page. Le passage de l'un à l'autre est lui-même une animation.

## Maquettes

- Lien Figma : _à ajouter_
- Prototypes d'animation : fleur du hero intégrée directement au site (voir ci-dessus)

## Design tokens

Toutes les valeurs visuelles passent par des variables CSS dans `src/app/globals.css` (bloc `@theme` de Tailwind 4). Aucune couleur, durée ou courbe d'animation « en dur » dans les composants.

```css
@theme {
  /* Encre et papier (valeurs de départ, à ajuster en maquette) */
  --color-paper: #f4f1ea;      /* blanc papier, légèrement chaud */
  --color-ink: #0b0b0c;        /* noir encre */
  --color-ink-90: #1e1e20;     /* encre très peu diluée */
  --color-ink-60: #5c5c60;     /* lavis moyen */
  --color-ink-45: #8a8985;     /* grands textes en retrait (3:1 sur papier) */
  --color-ink-30: #a9a8a4;     /* lavis léger */
  --color-ink-10: #dedbd3;     /* trace d'encre */

  /* Typographie : display et sans provisoires (polices à choisir) */
  --font-display: ui-serif, Georgia, "Times New Roman", serif;
  --font-sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  /* Nom : SF Pro via la police système (licence : pas d'hébergement web) */
  --font-sf: -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, "Segoe UI", Roboto, …;

  /* Animation */
  --ease-ink: cubic-bezier(0.22, 1, 0.36, 1);      /* diffusion : départ rapide, fin très lente */
  --ease-drop: cubic-bezier(0.55, 0, 0.1, 1);      /* goutte : chute puis impact */
  --duration-fast: 300ms;
  --duration-base: 700ms;
  --duration-slow: 1400ms;
}
```

Les mêmes valeurs sont exportées en TypeScript (`src/lib/tokens.ts`) pour être utilisées dans GSAP et dans les shaders (uniforms). `tokens.ts` ajoute les durées propres aux séquences : `draw` (fleur, 2,5 s), `part` (écartement, 1,2 s), `nameWrite` (nom, 1,4 s), `pageWrite` (page de compétence, 1 s), `projectsWrite` (page « Projets », 1,2 s).

## Points de rupture (responsive)

| Nom | Largeur min |
|-----|-------------|
| `sm` (Tailwind) | 640 px |
| `md` | 768 px |
| `lg` | 1024 px |
| `xl` | 1280 px |

Conception **mobile first**. Sur mobile, les effets les plus lourds sont simplifiés (voir ci-dessous).

## Niveaux d'effets

Le site doit rester beau et utilisable partout. Trois niveaux, choisis automatiquement :

| Niveau | Quand | Ce qui est affiché |
|--------|-------|--------------------|
| **Complet** | Desktop / GPU correct | Toute la 3D, fluides, traînée du curseur, transitions WebGL |
| **Allégé** | Mobile, GPU faible, ou FPS qui chutent | 3D simplifiée (moins de particules, résolution réduite), pas de traînée de curseur, transitions en SVG/CSS |
| **Statique** | `prefers-reduced-motion: reduce` ou WebGL indisponible | Images fixes d'encre (rendus exportés), apparitions en simple fondu, aucun mouvement continu |

## Accessibilité (obligatoire)

- Contraste texte ≥ 4.5:1 (AA) — vérifier aussi le texte posé sur les zones animées
- Navigation complète au clavier, focus visible (style encre, mais toujours net)
- Toutes les images informatives ont un `alt` ; décoratives : `alt=""`
- Les canvas 3D sont décoratifs : `aria-hidden="true"`, et le contenu ne dépend jamais d'eux
- `prefers-reduced-motion: reduce` → niveau **Statique**
- Rien ne clignote plus de 3 fois par seconde
- Le défilement fluide ne doit pas casser les ancres, la touche Tab ni le zoom navigateur
- Un seul `<h1>` par page, hiérarchie de titres respectée
- Lien « Aller au contenu » en début de page

## Questions ouvertes

- [ ] Une couleur d'accent ponctuelle (ex. rouge sceau) ou 100 % noir et blanc ?
- [ ] Typographies : serif expressive, calligraphique, grotesque brute… ? (nom : **SF Pro**, via la police système)
- [ ] Style des visuels de projets : traités en noir et blanc ou laissés en couleur ?
- [ ] Faut-il un écran de chargement (preloader) mis en scène, ou un affichage immédiat ?
