# Battle Royale — refonte des écrans de jeu

**Date** : 2026-09-27 · **Décidé avec** : Pierre · **État** : conception validée, plan à écrire

**Maquettes** : canevas « Battle Royale — refonte », huit planches
(trois paliers de question, la révélation, deux grilles, deux écrans de
téléphone). Les planches sont la référence visuelle de ce devis.

## Ce qu'on fait, et pour qui

Le mode est jouable de bout en bout et ne se regarde pas. Trois choses
manquent, et elles tiennent ensemble :

1. **Les figures sont illisibles.** La tuile mesure 56 à 62 px pour une figure
   de 18 px et un nom de 8 px, et la sous-grille compte 2 ou 3 colonnes
   **fixes** quel que soit le monde restant. À six joueurs, six tuiles de 56 px
   flottent dans une colonne de 184 px.
2. **La bonne réponse n'est jamais montrée.** Le seul verdict est implicite —
   un cœur en moins. La royale est le seul mode dans ce cas : l'Entraînement
   corrige sur place, le Duel et le Multijoueur ont leur projecteur.
3. **Il n'y a pas d'écran d'entre-deux-questions.** Le balayage de la grille se
   joue *sous la question suivante* — carte vide, barre de chrono pleine,
   compteur déjà incrémenté. Le moment le plus fort du mode se déroule
   par-dessus autre chose, et jusqu'à 12,5 s à table pleine.

On refait donc les trois écrans de jeu, et on en ajoute un.

Le chantier est trop gros pour une tranche : le plan le découpera comme les
trois précédents du mode, et **la cadence bornée passe en premier, seule** —
c'est le seul morceau qui touche une formule que les deux côtés recalculent, et
on ne veut pas le débusquer au milieu d'une refonte d'écran. Ensuite les règles
pures qui restent (le palier, la forme `grille`), puis l'écran de grille, puis
la révélation, puis les correctifs d'accessibilité, d'écriture et de fin de
partie. Chaque tranche se pousse et se déploie seule.

### Ce qui n'en fait pas partie

- Le salon, la porte `/royale`, l'écran de fin et son classement : inchangés.
  Le classement garde ses deux correctifs de logique décrits plus bas, mais pas
  sa mise en page.
- Les sons. Le mode est muet là où il devrait claquer (un seul `playFx` dans
  tout le mode, au clic sur « Lancer »), c'est noté, et c'est un chantier à
  part : il demande de choisir des échantillons, pas de déplacer des pixels.
- Les statistiques vers Hyphe, que le mode n'envoie pas.
- La duplication du tableau final avec le Multijoueur, et les cinq
  implémentations de rangée de joueurs qui coexistent dans le dépôt. Un
  composant de figure partagé serait le bon geste ; il déborde de cette
  refonte, qui n'en touche qu'une.

## Décisions prises, et ce qu'elles écartent

**La grille devient un écran, pas une couche.** `EcranDeRoyale` gagne une
forme `grille`. Écarté : garder la grille sous la question suivante en la
rendant seulement plus jolie — c'est la cause du défaut, pas son symptôme.

**Le palier suit les survivants, pas le plafond.** Trois formes de tuile selon
le nombre en lice. Écarté : une tuile qui grandit continûment — trois formes
franches se dessinent et se testent, une interpolation ne se teste pas.

**Les rangs sont les vies.** La grille est un gradin de trois terrasses ; y
perdre une vie, c'est descendre d'un cran, et perdre la dernière, c'est quitter
le bord. Écarté après comparaison sur maquette : **le plateau qui se fissure**
(planche `GrilleB`), qui tient mieux la table pleine mais où la place d'une
figure ne dit plus rien de ses vies — il faut relire trois pastilles de six
pixels pour le savoir.

**La révélation est ancrée sur le client, la grille sur le serveur.** Deux
ancres, parce que les deux ne font pas le même travail : la révélation est une
information personnelle (ton choix, faux ou juste) et doit se jouer entière ;
la grille est un spectacle collectif et doit tomber au même instant sur tous
les écrans. Écarté : ancrer les deux sur le serveur — un non-meneur, qui
reçoit sa charge jusqu'à 2,7 s après l'échéance à cause de la gigue, verrait
la révélation déjà finie.

**La sortie quitte l'écran par le bas** — décidé par Pierre. Les colonnes de
l'écran de question ne portent donc plus que celles en lice, et les sorties
passent dans une bande dédiée. Écarté : la gouttière grise sous les terrasses,
qui rangeait les sorties au lieu de les faire sortir.

**Ex aequo quand plusieurs perdent en même temps, et seulement là** — décidé
par Pierre, et ça change qui gagne certaines parties. Écarté : garder l'égalité
générale entre tous les debout, qui fait finir trois vies à hauteur d'une.

**L'or devient la couleur du mode.** Aujourd'hui c'est `--candy-lose` — le
jeton du *faux* — qui sert d'identité, jusqu'à peindre « Lancer la royale »
comme « Quitter ». Le rouge est rendu au dégât. Tension connue et acceptée :
l'or est aussi la couleur de l'anneau de focus ; l'identité du mode ne s'en
sert qu'en remplissage et en titre, jamais en anneau de 4 px.

## Où ça vit

| Quoi | Où |
| --- | --- |
| La forme `grille`, le palier, le découpage de la fenêtre | `lib/multi/royale-ecran.ts` (pur, testé) |
| La cadence bornée, la durée de révélation | `lib/multi/royale.ts` (pur, testé) |
| La datation de la question suivante | `lib/multi/jeu.ts` |
| Les trois écrans | `components/royale/royale-play.tsx`, `components/royale/colonnes-de-royale.tsx`, plus un nouveau fichier pour la grille |
| La révélation sur la carte de question | un nouveau composant, monté par `royale-play.tsx` |
| Les animations | `app/globals.css`, à la suite de `royale-blessure` et `royale-chute` |

## Le palier suit les survivants

Une fonction pure, et le reste en découle :

```ts
export type PalierDeRoyale = "portrait" | "carte" | "pastille";
export function palierDeRoyale(enLice: number): PalierDeRoyale;
```

- **jusqu'à 12** — `portrait`, une figure par rangée, 336 × 150, figure 72 px,
  nom 17 px, cœurs dessinés 20 px ;
- **13 à 28** — `carte`, trois par rangée, 104 × 112, figure 44 px, nom 11 px,
  cœurs 12 px ;
- **29 à 50** — `pastille`, quatre par rangée, 78 × 82, figure 36 px, pas de nom
  affiché (il reste dans `title` et `aria-label`, comme aujourd'hui sur la
  bande étroite), trois pastilles de vie.

La colonne passe de 8,5/11,5 rem à **336 px**, et ce qui la finance est le
panneau de question qui descend de `max-w-5xl` (1024 px) à 720 px.
`TourDeQuestion` est partagé avec le Duel et le Multijoueur : la largeur se
pose donc depuis la royale, en prop, sans toucher à sa valeur par défaut.

Le palier se calcule **au départ d'une question** et ne bouge pas pendant
qu'elle court. La promotion — les survivantes qui grandissent — se joue sur la
grille, entre deux questions. C'est ce qui fait du champ qui se vide une
récompense visible au lieu d'un décor.

## La grille devient un écran

`ecranDeRoyale` découpe la fenêtre entre deux questions en trois temps au lieu
d'un seul écoulé négatif :

1. **la révélation** — `DUREE_DE_REVELATION_MS`, ancrée sur l'arrivée de la
   charge chez ce client ;
2. **la grille** — `dureeDuBalayage(aBalayer, cadence)`, ancrée sur
   `revealStartedAt` servi par le serveur ;
3. **la lecture de l'énoncé suivant** — `lectureDe(enonce)`, comme aujourd'hui.

Le serveur date déjà la question suivante à
`nextWholeSecond(now + dureeDuBalayage + lectureDe)`. Il y ajoute
`DUREE_DE_REVELATION_MS`, faute de quoi la question partirait pendant que la
révélation joue — exactement le défaut corrigé en v0.49.0 pour le balayage.

Un client en retard sur sa gigue joue sa révélation en entier et rejoint donc
le balayage en cours de route. C'est déjà le comportement accepté aujourd'hui,
et le devis ne le change pas.

### La grille, dans le détail

Trois terrasses — 3 ♥ en haut au large, 2 ♥ entamée, 1 ♥ au bord avec sa
lisière rouge. **Et rien en dessous.**

**Qui perd sa dernière vie quitte l'écran par le bas** — décidé par Pierre le
2026-09-27. La figure encaisse là où elle est, se soulève d'un souffle, puis
tombe hors du cadre en tournant, et laisse sa place vide (un cercle pointillé).
Pas de rang « hors jeu » sous les terrasses : la grille ne porte que celles
encore en lice. Écarté : la gouttière grise en bas d'écran, qui rangeait les
sorties au lieu de les faire sortir.

Son état d'arrivée est donc l'**absence**, écrite en clair (`opacity: 0`) : sous
`prefers-reduced-motion`, la grille montre exactement les survivantes, et rien
n'est figé à mi-course.

Chaque figure est **dessinée sur la terrasse où elle finit**, et son animation
n'a qu'une image de départ : sa terrasse d'avant. C'est la règle de la maison
(voir `royale-chute` dans `app/globals.css`), et elle fait tout le travail sous
`prefers-reduced-motion` — sans mouvement, la grille est juste, pas figée à
mi-course. Le gris et l'opacité de la sortie vivent dans le style de la figure,
jamais dans la dernière image d'une animation.

- **juste** — un anneau vert éclot, la figure fait un bond sur place ;
- **heurtée** — éclair blanc, secousse latérale, le cœur perdu se brise, puis
  la descente d'un cran avec écrasement à l'atterrissage ;
- **dernière vie** — le même encaissement, puis elle se soulève d'un souffle et
  tombe hors du cadre par le bas, en tournant, jusqu'à disparaître.

### Ce que la sortie hors cadre oblige ailleurs, et le parcours à réécrire

Si la grille ne porte que celles en lice, les colonnes de l'écran de question
doivent faire de même — c'est la condition pour que le palier grandisse, sans
quoi cinquante tuiles restent à l'écran quand dix personnes jouent. Les sorties
descendent donc dans une **bande dédiée** au bas de l'écran de question : figure
à 19 px, grise, le nom dans `title` et `aria-label`. Voir la planche
« Question — 8 en lice » : huit grands portraits, quarante-deux sorties en bas.

**Un parcours garde aujourd'hui l'inverse, et il faut le savoir avant de
coder.** `e2e/royale.spec.ts:230` affirme : « La table est toujours entière à
l'écran — spectateurs compris : une grille bâtie sur les seuls entrants du tour
les aurait fait disparaître », et compte les figures de la colonne gauche à la
moitié de la table.

Cette assertion porte sur l'**écran de question**, pas sur la grille, donc les
deux tiennent ensemble : la promesse testée — personne ne disparaît de l'écran —
est conservée, seul l'endroit change. Mais son **mécanisme** de comptage devient
faux, et se réécrit : au lieu de « la moitié dans la colonne gauche », « la table
entière entre les colonnes et la bande ». C'est un test qu'on modifie
délibérément parce que la mise en page a changé, pas un test qu'on fait taire —
et il faut le dire dans le rapport de la tranche qui le touche (tranche 3).

## Le balayage borné

```ts
export const PLAFOND_DU_BALAYAGE_MS = 4_000;
export function cadenceDuBalayage(aBalayer: number): number;
```

`Math.max(1, Math.min(CADENCE_DU_BALAYAGE_MS, Math.floor(PLAFOND_DU_BALAYAGE_MS / aBalayer)))` :
250 ms inchangés jusqu'à seize figures, 181 ms à vingt-deux, 80 ms à cinquante.
Le balayage ne dépasse donc jamais 4 s, là où il demandait 12,5 s.

**L'arrondi est vers le bas, et ce n'est pas un détail** : au-dessus, le produit
`cadence × aBalayer` repasserait la borne qu'on vient de poser — à vingt-deux,
182 ms donneraient 4 004 ms. C'est cet arrondi qui rend vraie l'invariante
testée plus bas.

**Ce n'est pas un changement serveur, et c'est l'endroit le plus piégeux du
chantier.** `resolution.cadenceMs` voyage bien dans la charge, mais il ne sert
qu'à `avatarsTombes` (`royale-play.tsx:129`) — savoir quelle figure est déjà
tombée. Le **décalage d'horloge**, lui, est calculé de part et d'autre par
`dureeDuBalayage(...)` appelée avec sa **cadence par défaut**, à six endroits
dont un sur le client : `resolution.ts:297`, `:421`, `:423`, `jeu.ts:348`,
`:370`, `salle.ts:372`, et `royale-ecran.ts:403`.

Et c'est délibéré : la docstring d'`ancreDeRoyale` dit que le client emploie la
constante « et non `resolution.cadenceMs` […] lire l'autre champ ici les ferait
diverger en silence le jour où ils ne coïncideraient plus ». Une cadence qui
dépend du nombre de figures est exactement ce jour-là.

**Donc la cadence ne se passe pas en argument — elle rentre dans la
fonction :**

```ts
export function dureeDuBalayage(aBalayer: number): number; // plus de paramètre cadenceMs
```

`dureeDuBalayage` appelle `cadenceDuBalayage(aBalayer)` elle-même. Les sept
appels existants prennent la borne sans qu'il y ait un site à oublier, et il
devient impossible d'en passer une autre. `resolution.ts:436` sert alors
`cadenceMs: cadenceDuBalayage(ordre.length)` pour qu'`avatarsTombes` reste au
pas. Retirer le paramètre plutôt que l'ajouter partout est ce qui rend la
divergence inexprimable, au lieu de seulement improbable.

**Un appel demande un examen à part** : `resolution.ts:297` fait
`dureeDuBalayage(plafondDe("royale"))`, c'est-à-dire le pire balayage possible,
pour borner un délai de sondage. Il passerait de 12 500 à 4 000 ms — un plafond
qui se resserre. C'est cohérent avec le balayage réel, mais ça touche une garde
de transport et non du décor : à vérifier par son test avant de le changer.

## La révélation de la réponse

`solution` et `parChoix` sont construits par `lib/multi/resolution.ts:432`,
sérialisés à chaque charnière par `app/api/royale/[id]/route.ts`, et **lus par
personne**. La révélation ne coûte donc pas un octet de plus : elle dépense ce
qui est déjà sur le fil.

Sur la carte de question, 1,1 s après l'arrivée de la charge :

| Temps | Ce qui se passe |
| --- | --- |
| 0 ms | les quatre tuiles s'éteignent — opacité `.52`, gris `.55` |
| 150 ms | le vert `--candy-win` inonde la bonne tuile de gauche à droite, elle monte à `scale(1.03)` |
| 300 ms | le choix faux de ce joueur tressaille et prend sa croix |
| 380 ms | la coche se trace (`stroke-dashoffset`, comme `duel-trace`) |
| 580 ms | les barres de `parChoix` poussent sous chaque tuile |
| 820 ms | « 23 sur 41 l'ont trouvée » paraît |

Entre le chrono et l'arrivée de la charge — 300 ms pour le meneur, jusqu'à
2,7 s pour les autres — l'écran ne montre plus rien du tout aujourd'hui. Il
portera un état d'attente explicite, propositions déjà fermées.

## Ce qu'on corrige au passage

Quinze défauts vérifiés par réfutation contradictoire (sur quarante-cinq
avancés). Ceux qui touchent ces écrans font partie du chantier ; les autres
sont listés pour être pris ou refusés en connaissance de cause.

### Dans le chantier

- **La bonne réponse n'est affichée nulle part** alors qu'elle est sur le fil.
  → la révélation, ci-dessus.
- **Perdre une vie ou sortir n'est annoncé à personne** : ni `aria-live`, ni
  `role="status"`, et les cœurs sont `aria-hidden`. Qui joue au lecteur d'écran
  ne peut pas connaître ses propres vies. → une doublure vivante `sr-only` sur
  le modèle de `components/quiz/time-announcer.tsx`.
- **Le focus retombe sur `<body>` à chaque question** :
  `components/royale/royale-play.tsx:179` échange deux composants distincts, et
  `RouteAnnouncer` ne réagit qu'au chemin, identique des deux côtés. → nommer
  l'écran dans une région vivante à chaque bascule de `ecran.quoi`.
- **Sous 1024 px, le bloc de question recouvre la bande de figures** :
  le `-mt-[max(5vh,4.5rem)]` de `components/royale/colonnes-de-royale.tsx:72`
  s'applique en flux normal, et un clic destiné à une figure part au bloc du
  milieu. → au téléphone la bande devient une rangée à part entière, ta figure
  épinglée à gauche (planche `Telephone`), et la marge négative disparaît.
- **« Éliminé »** (`royale-play.tsx:530`) et **« sortis »** (`:574`) sont des
  participes accordés au masculin, et **« Tu finis 1ᵉ sur 50 »** (`:575`) donne
  au vainqueur un ordinal faux. → reformuler en épicène, « Hors jeu » et « Tu
  restes en tête sur 50 ».
- **`lib/a11y/inclusive.test.ts` ne peut pas voir ces trois-là** : sa liste
  `TOURNURES` ne couvre que *prêt*, *sûr de*, *non connecté*, *deux joueurs*,
  *veinard*. La garde a un trou, et la royale est passée par là. → étendre la
  liste aux participes affichés, et la faire échouer sur l'état actuel avant de
  corriger les textes.
- **L'horloge de 100 ms tourne encore après la fin de la partie** :
  `use-horloge-partagee.ts` ne nettoie son intervalle qu'au démontage. → un
  argument « actif », piloté par un prédicat pur testable rendant faux sur
  `fin` et `sortie`.
- **`--candy-lose` sert d'identité au mode.** → l'or, comme dit plus haut.

### Deux défauts de logique, dans le chantier parce qu'ils touchent la fin

- **Une fin par épuisement du vivier déclare tous les debout ex aequo**, sans
  départager par vies : trois cœurs finissent à égalité avec un. Et ce n'est pas
  un cas limite — c'est la forme de **toute** fin par épuisement, puisqu'une fin
  par élimination laisse au plus un survivant par construction.

  **La règle, décidée par Pierre le 2026-09-27 : ex aequo quand plusieurs
  perdent en même temps, et seulement là.** Le groupe `elimine` l'applique déjà
  — sa clé d'ex aequo est `elimine:<tour>`, donc deux personnes tombées à la
  même question partagent leur rang, et c'est juste. Le groupe `debout`, lui,
  n'a aucun critère : sa clé vaut `debout:` pour tout le monde.

  Des vies égales, c'est avoir perdu autant de fois — la règle s'étend donc
  d'elle-même :

  - `classementRoyale` trie le groupe `debout` par `vies` décroissantes, et sa
    clé d'ex aequo y devient `debout:<vies>` ; l'ordre d'arrivée reste le
    départage stable à vies égales, comme aujourd'hui ;
  - `vainqueursRoyale` ne couronne, parmi les debout, que celles et ceux au
    maximum de vies.

  Le cas ordinaire — une dernière personne debout — ne bouge pas : seule, elle
  est trivialement au maximum. Seule la fin par épuisement change. Le test qui
  vérifie que le rang 1 de `classementRoyale` et `vainqueursRoyale` s'accordent
  (`royale.test.ts:297`) doit continuer de passer, et c'est lui qui prouve que
  les deux lectures du critère n'ont pas dérivé.
- **Le dernier debout n'est pas couronné quand quelqu'un quitte** :
  `lib/multi/salle.ts:342` compte les `restants` avec `joueursActifs`, qui ne
  filtre que `abandonne` — un éliminé de royale reste donc compté, la garde de
  fin n'est jamais évaluée, et la partie reste `playing`. → en royale, dériver
  la fin d'un départ de `survivants(...)`, hors de la porte du classique.

### Hors chantier, à trancher séparément

- `[data-adjusting="true"]` garde une pulsation infinie que
  `prefers-reduced-motion` ne coupe pas (`app/globals.css:67`). Défaut
  d'accessibilité réel, hors royale.
- `.dark` rend `--candy-ink` de `:root` injoignable : `app/layout.tsx:49` pose
  `dark` en dur, donc la valeur `#2b0f52` est morte.
- Le halo du couloir du Duel ne prend pas la teinte du joueur.
- La docstring de `app/(menu)/royale/page.tsx:9-17` affirme que la royale n'a
  pas de tuile au menu, alors qu'elle en a une en deuxième position. Celle
  d'`avatarsTombes` dit un écoulé négatif non borné, que `resolution.ts:117`
  contredit — il est borné à la seconde d'arrondi.
- L'indentation de la prop `sortie` dans `royale-play.tsx:278-280`.

## Les tests

Tout ce qui décide vit dans une fonction pure, et c'est là que ça se teste :

- `palierDeRoyale` aux bornes — 12/13, 28/29 — et à 0, 1, 50 ;
- `cadenceDuBalayage` à 0, 1, 16, 17, 22, 50, et le produit
  `cadence × aBalayer ≤ 4 000` pour tout `aBalayer` de 1 à 50 ;
- `ecranDeRoyale` rendant `grille` dans sa fenêtre et `question` de part et
  d'autre, aux instants de bascule exacts ;
- `classementRoyale` et `vainqueursRoyale` sur une fin par épuisement à vies
  inégales ;
- la fin par départ à trois joueurs dont un éliminé ;
- `lib/a11y/inclusive.test.ts` étendu, **vu rouge sur l'état actuel** avant que
  les textes ne bougent ;
- le prédicat d'horloge active, faux sur `fin` et `sortie`.

Chaque correctif part avec son test, et **le test ne compte que si on l'a vu
échouer sans le correctif**.

Ce qui ne se teste pas — l'état transitoire d'une animation — se regarde, et
se dit dans le rapport de la tranche plutôt que couvert en apparence. Les
parcours de `e2e/royale.spec.ts` lisent `data-figure`, `data-etat`,
`data-colonne`, `data-en-lice`, `data-mes-vies`, `data-joueur`,
`data-classement` : **la refonte les garde tous**, et la grille en ajoute
plutôt qu'elle n'en renomme. Un parcours gagnera la révélation et la forme
`grille`, que rien ne couvre aujourd'hui.

## Risques connus

- **Les petites tables ralentissent, les grandes accélèrent beaucoup.** Hors
  lecture de l'énoncé, qui ne change pas : à deux joueurs on passe de 0,5 s à
  1,6 s — plus lent qu'avant, en échange de savoir enfin si on avait bon ; à
  cinquante, de 12,5 s à 5,1 s. Le point d'équilibre est **autour de vingt
  figures** : en dessous, la révélation coûte plus que le balayage ne gagne, et
  c'est assumé.
- **Un client en retard sur sa gigue empiète sur le balayage.** Comportement
  déjà existant, rendu un peu plus visible par la révélation qui le précède.
- **La cadence bornée est le morceau risqué, pas la grille.** Elle entre dans
  une formule que les deux côtés recalculent séparément, terme pour terme, et
  dont la docstring dit qu'une divergence « ferait partir le chrono pendant que
  les figures tombent encore ». La parade est de retirer le paramètre
  `cadenceMs` de `dureeDuBalayage` au lieu de le renseigner partout : on ne
  corrige pas sept appels, on rend l'erreur inexprimable. Cette tranche passe en
  premier, seule, et se déploie seule.
- **Le palier qui change au milieu d'une partie fait bouger la mise en page.**
  C'est voulu, et c'est cantonné à la grille — jamais pendant qu'une question
  court.
- **`TourDeQuestion` est partagé** avec le Duel et le Multijoueur. Toute
  largeur ou tout état d'attente se pose en prop, avec la valeur par défaut
  inchangée ; un parcours de chacun des deux autres modes le vérifie.
- **Rien à migrer.** Aucun changement de schéma : `solution`, `parChoix`,
  `cadenceMs` et `revealStartedAt` existent déjà en base et sur le fil.
