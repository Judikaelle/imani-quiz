# Lot 07 — the questions are given (Claude, 27 October 2026)

The facts below are checked. Copy each question object EXACTLY into `lots/lot-07.js`
(GUIDE.md, sections 9 and 10). Your job: the drawing and its animation. This time the
SHAPE matters most: a vision model will look at a photo of each drawing and must recognize
its `sujet` at first glance (GUIDE.md, section 10).

## 1. `fourmi` — 6 legs

```js
{ dessin: "fourmi", sujet: "une fourmi vue de dessus", compte: 6, court: "6 pattes", question: "Combien de pattes a un insecte ?", choix: ["4", "6", "8", "10"], bonne: "6",
  info: "Leur corps a trois parties : la tête, le thorax, où s'accrochent les pattes, et l'abdomen.",
  cle: ["3 × 2", "6"], phrase: "[Une paire de pattes par segment du thorax], et il en a trois.", aVerifier: "rien" },
```

- Drawing: an ant seen from above, head at the top. Its body first, in one `souffle` step and
  DENSE: three blobs in a line (small round head with two antennae, a smaller thorax, a big
  oval abdomen), joined by thin waists. Then the 6 legs ONE PER STEP, all attached to the
  thorax, three on each side, bent at a knee, pointing forward, sideways, backward.
- Gesture: the legs paddle in turn (left front, right middle, left back together, then the
  other three), a small rotation of each leg around its attachment point.

## 2. `flocon` — 6 branches

```js
{ dessin: "flocon", sujet: "un flocon de neige", compte: 6, court: "6 branches", question: "Combien de branches a un flocon de neige ?", choix: ["4", "5", "6", "8"], bonne: "6",
  info: "En gelant, les molécules d'eau se rangent en hexagones, et chaque flocon en garde la forme.",
  cle: ["6", "hexagone"], phrase: "[Six branches, comme l'hexagone] des molécules d'eau gelées.", aVerifier: "rien" },
```

- Drawing: a snowflake, centre at (180, 120), in `bleu`. A small hexagon at the centre (the
  background, or a first `souffle`). Then the 6 branches ONE PER STEP, every 60°, each a line
  of dots with two or three pairs of small side twigs in a V.
- Gesture: the whole flake turns very slowly (`vies.tourne`) and its tips glint in turn.

## 3. `trefle` — 4 leaves

```js
{ dessin: "trefle", sujet: "un trèfle à quatre feuilles", compte: 4, court: "4 feuilles", question: "Combien de feuilles a le trèfle porte-bonheur ?", choix: ["3", "4", "5", "7"], bonne: "4",
  info: "Le trèfle ordinaire n'en a que trois : celui à quatre feuilles est une rareté.",
  cle: ["3 + 1", "4"], phrase: "Le trèfle ordinaire en a trois : [la quatrième, c'est la chance].", aVerifier: "rien" },
```

- Drawing: a four-leaf clover, seen from above, in `vert`. A curved stem first (background).
  Then the 4 leaves ONE PER STEP, each a heart shape whose point touches the centre, at
  45°, 135°, 225°, 315°. Each leaf dense at its edge, with a paler vein down its middle.
- Gesture: the clover sways from the bottom of its stem (`vies.balance`).

## 4. `patron` — 21 pips

```js
{ dessin: "patron", sujet: "un dé déplié en croix, avec ses points", compte: 21, court: "21 points", question: "Combien de points compte un dé, toutes faces comprises ?", choix: ["18", "21", "24", "36"], bonne: "21",
  info: "1 + 2 + 3 + 4 + 5 + 6 = 21.",
  cle: ["3 × 7", "21"], phrase: "[Les faces opposées font toujours 7], et il y en a trois paires : 3 × 7 = 21.", aVerifier: "rien" },
```

- Drawing: the net of a die, unfolded in a cross (4 squares in a column, one square on each
  side of the second one), squares with rounded corners, outlined in `encre` (background, or
  one `souffle` step). Then the 21 pips ONE PER STEP (`tic`), face by face from 1 to 6, at the
  real positions of a die. The 21st is the `carillon`.
- Gesture: the pips light up in turn (`vies.tour`).

## 5. `alveoles` — hexagons

```js
{ dessin: "alveoles", sujet: "des alvéoles de ruche, en nid d'abeille", compte: 7, court: "Hexagones", question: "Quelle forme ont les alvéoles d'une ruche ?", choix: ["Des carrés", "Des ronds", "Des hexagones", "Des triangles"], bonne: "Des hexagones",
  info: "C'est la forme qui remplit tout l'espace avec le moins de cire.",
  cle: ["6 côtés", "sans vide"], phrase: "[Six côtés, aucun vide] : la meilleure façon de ranger sans perdre de place.", aVerifier: "rien" },
```

- Drawing: a honeycomb: 7 hexagonal cells, one in the centre and 6 around it, touching each
  other with no gap, outlined in `orange`, filled with sparse `jaune` honey. The 7 cells ONE
  PER STEP, the centre one last as `carillon`.
- Gesture: honey shimmers inside the cells, one cell after the other (`vies.tour`).
