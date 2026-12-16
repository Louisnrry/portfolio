# 10 — Expérience de scroll

> Statut : **direction validée** (scroll mixte vertical + horizontal). Le découpage exact des pages reste à définir (voir « Carte du scroll »).

Le scroll est **l'élément central de la navigation** : le visiteur ne fait pas défiler une page, il fait avancer l'encre. Le parcours alterne des passages **verticaux** et des passages **horizontaux**, reliés par des transitions d'encre.

## Principe de base

- Le visiteur scrolle **toujours de la même façon** (molette, trackpad, doigt, clavier). C'est le site qui transforme ce geste en mouvement vertical ou horizontal.
- Une section horizontale est **épinglée** (elle reste fixe à l'écran) pendant que le scroll vertical fait défiler son contenu de gauche à droite.
- Une fois la section terminée, le scroll vertical reprend normalement.
- Chaque changement d'axe est **mis en scène** (lavis d'encre, trait de pinceau, tache qui recouvre l'écran) pour que le visiteur comprenne ce qui se passe.

```
 ↓ vertical      Hero : plongée dans le point du « i », jusqu'au noir (en place, voir 05-design.md)
 ↓ vertical      Dans le noir : la montagne (apparue dans le point du « i »), qui tourne lentement, et ses flocons (en place, voir 05-design.md)
 ↓ épinglé       Compétences : plongées successives dans 5 patchs de neige, une page blanche écrite à l'encre par compétence (en place, 9,5 écrans de scroll, démarre dès la fin de la plongée, coup de frein à chaque page, voir 05-design.md « Le parcours des compétences »)
 ↓ épinglé       Descente en parapente : montée au sommet, puis on dévale le couloir à la première personne (caméra sans tangage) jusqu'à raser les nuages, et le papier se referme en page blanche (en place, 9,6 écrans de scroll, même épinglage, rotation de caméra régulière, voir 05-design.md « La descente en parapente »)
 ↓ épinglé       Dans le nuage : page « Projets » écrite sur la page blanche (en place, coup de frein, voir 05-design.md « La page « Projets », dans le nuage »)
 ↓ épinglé       Remontée : la brume se dissipe au pied de la montagne, puis on remonte le couloir de la descente jusqu'au plafond de nuages qui cache le sommet (en place, 4 écrans, même épinglage, voir 05-design.md « La remontée, sous les nuages »)
 → horizontal    Au sommet, dans le nuage : « À propos », une phrase par écran, de droite à gauche (en place, 4 écrans, même épinglage, coup de frein à l'arrivée, voir 05-design.md « La page « À propos », au sommet » ; la dernière phrase porte le bouton vers `/contact`, fin du parcours)
```

> Les textes de chaque étape sont dans [12-textes.md](12-textes.md).

## Motifs de scroll envisagés

| Motif | Description | Technique |
|-------|-------------|-----------|
| **Section horizontale épinglée** | Le scroll vertical fait glisser une bande de contenu horizontalement | GSAP ScrollTrigger : `pin` + `scrub` + animation de `x` |
| **Animations dans la section horizontale** | Les éléments s'animent quand ils entrent à l'écran *horizontalement* | ScrollTrigger avec `containerAnimation` |
| **Changement d'axe** | Transition visuelle entre vertical et horizontal | Timeline GSAP déclenchée à l'entrée/sortie de la section + masque SVG ou shader |
| **Empilement de sections** | Une section en recouvre une autre comme une feuille posée dessus | `pin` avec `pinSpacing: false` |
| **Parallaxe** | Couches (texte, encre, images) à des vitesses différentes | ScrollTrigger + `scrub`, transforms uniquement |
| **Caméra 3D pilotée par le scroll** | La progression du scroll déplace la caméra ou fait évoluer l'encre dans la scène | Progression ScrollTrigger transmise aux uniforms / à la caméra R3F |
| **Points d'arrêt (snap)** | Le scroll se cale doucement sur un projet dans la galerie horizontale | `snap` de ScrollTrigger (léger, jamais brutal) |
| **Indicateur de progression** | Un trait d'encre qui se dessine au fil de la page | ScrollTrigger + `stroke-dashoffset` SVG |
| **Vitesse / inertie** | Les éléments se déforment légèrement selon la vitesse du scroll (encre qui « traîne ») | Vélocité de Lenis transmise à un shader ou à un `skew` |

## Outils

- **Lenis** : défilement fluide et vélocité du scroll. Option `gestureOrientation: "both"` pour accepter aussi les gestes horizontaux du trackpad.
- **GSAP ScrollTrigger** : épinglage, sections horizontales, `containerAnimation`, snap, déclencheurs.
- **Synchronisation** : Lenis pilote le temps de GSAP (`gsap.ticker`) et appelle `ScrollTrigger.update` à chaque frame. Mise en place une seule fois dans `providers/SmoothScroll.tsx`.
- **`gsap.matchMedia()`** : définir des chorégraphies différentes selon la taille d'écran et `prefers-reduced-motion`.
- **Jamais d'élément épinglé à la racine d'une page** : GSAP l'enveloppe dans un élément à lui, et React plante en changeant de page s'il n'y a pas de parent stable (d'où la `<div>` de `(site)/page.tsx`). Au retour sur une page, appeler `lenis.resize()` avant `scrollTo`.
- **Pas d'élément `fixed` dans un élément épinglé** : hors de la plage d'épinglage, GSAP le décale par `transform`, et un `fixed` à l'intérieur suit alors son parent au lieu de l'écran. Les calques fixes (ex. la `<View>` de la montagne, qui doit être à l'écran dès la plongée dans le « i ») vivent hors de l'élément épinglé.

## Mobile

Le scroll horizontal épinglé est plus délicat au doigt. Règles :

- Sur mobile, **garder le scroll natif** (pas de lissage Lenis au toucher, `syncTouch: false`) pour garder l'inertie naturelle du téléphone.
- Sections horizontales **plus courtes** sur mobile. Si le rendu n'est pas bon en test, les remplacer par une bande glissable au doigt (`overflow-x` + `scroll-snap` CSS).
- Tester sur de vrais appareils (Safari iOS en particulier : barre d'adresse qui change la hauteur, `100svh` plutôt que `100vh`).

## Accessibilité

- **Ordre du DOM logique** : le contenu est écrit dans l'ordre de lecture, l'horizontal n'est qu'un effet visuel.
- **Clavier** : la touche Tab dans une section horizontale doit amener l'élément focus à l'écran (calculer la position de scroll correspondante et y aller avec `lenis.scrollTo`).
- **Ancres et menu** : toujours naviguer via `lenis.scrollTo`, qui tient compte des sections épinglées.
- **`prefers-reduced-motion`** : pas d'épinglage ni de scroll horizontal ; tout redevient une page verticale classique, sections empilées.
- Ne jamais changer brutalement la vitesse de scroll ni bloquer le scroll (pas de « scroll-jacking » qui empêche d'avancer).
  - **Exception, demandée par Louis** :
  - pendant l'arrivée sur l'accueil (Complet / Allégé), le scroll est bloqué jusqu'à ce que « Louis Nourry » soit entièrement écrit, ou jusqu'à un clic dans le menu (~5 s, une sécurité débloque si une fleur ne signale jamais sa fin). Le blocage est demandé via `src/lib/scrollLock.ts` et appliqué par `SmoothScroll` (`lenis.stop()`, avec retour en haut de page). Jamais en niveau Statique.
  - à l'arrivée sur chaque page blanche (compétences, projets et sommet), en avançant (Complet / Allégé), un **coup de frein** coupe l'élan : le scroll est calé sur la page et bloqué 0,15 s, puis la fin de l'élan du même geste (inertie du trackpad) est ignorée, 1,5 s au plus ; un nouveau geste (après 80 ms de silence, ou plus fort que le précédent) repart aussitôt. `brakeScroll(y)` et `swallowWheel` dans `src/lib/scrollLock.ts`, appliqués par `SmoothScroll` (`lenis.scrollTo(y)` puis `lenis.stop()`, et option `virtualScroll` de Lenis). Jamais en niveau Statique.
- Le zoom navigateur et le redimensionnement de la fenêtre doivent fonctionner : `ScrollTrigger.refresh()` après chargement des polices et des images.

## Performance

- Animer uniquement `transform` et `opacity` (jamais `top`, `left`, `width`…).
- `will-change: transform` seulement sur les éléments en mouvement, et le retirer ensuite.
- Images de la galerie horizontale chargées en avance juste avant d'entrer à l'écran.
- Tous les ScrollTrigger créés dans `useGSAP()` pour être nettoyés au changement de page.
- Après une transition de page : remettre le scroll à zéro, recréer les triggers, puis `ScrollTrigger.refresh()`.

## Carte du scroll (à faire)

Avant de développer, chaque page aura un **storyboard de scroll** dans les maquettes :

- [ ] Liste des sections dans l'ordre, avec leur axe (vertical / horizontal)
- [ ] Longueur de chaque section (en hauteur d'écran de scroll)
- [ ] Transition entre chaque section
- [ ] Ce qui se passe dans la 3D à chaque étape
- [ ] Variante mobile et variante `prefers-reduced-motion`
