# Lot 06 — the questions are given (Claude, 27 October 2026)

The facts below are checked. Copy each question object EXACTLY into `lots/lot-06.js`
(GUIDE.md, section 9, "When the questions are given to you"). Your job: the drawing and its
animation, following the idea and the gesture given for each one.

## 1. `guitare` — 6 strings

```js
{ dessin: "guitare", compte: 6, court: "6 cordes", question: "Combien de cordes a une guitare classique ?", choix: ["4", "6", "7", "12"], bonne: "6",
  info: "On les accorde mi, la, ré, sol, si, mi, de la plus grave à la plus aiguë.",
  cle: ["6", "mi … mi"], phrase: "Elle [commence et finit par un mi], deux octaves plus haut.", aVerifier: "rien" },
```

- Drawing: the body of a classical guitar seen from the front (two rounded bouts and a waist,
  sparse inside, dense at the edge), the round sound hole, the neck going up. Then the 6
  strings, ONE PER STEP, from the thickest (left, slightly bigger dots) to the thinnest.
  Last step (`carillon`): the label "6 cordes", or the last string.
- Gesture: the strings vibrate — a fast small `dx` that is zero at both ends of each string.

## 2. `flute8` — 8 holes

```js
{ dessin: "flute8", compte: 8, court: "8 trous", question: "Combien de trous compte une flûte à bec soprano ?", choix: ["6", "7", "8", "10"], bonne: "8",
  info: "Sept trous sur le devant, et un derrière, que bouche le pouce de la main gauche.",
  cle: ["7 + 1", "8"], phrase: "[Sept devant, un derrière] : un par doigt, sauf le pouce droit, qui tient la flûte, et le petit doigt gauche.", aVerifier: "rien" },
```

- Drawing: a recorder, vertical or slightly tilted, mouthpiece at the top. The 7 front holes
  one per step, top to bottom. Then the 8th, the thumb hole at the back: drawn as a dotted
  ring BESIDE the tube, at the height of the top holes, so it reads as "behind". It is the
  `carillon` step (the 8th element of the series).
- Gesture: a breath travels down the tube (`vies.vague` with `axe: "y"`), and the holes light
  up in turn (`vies.tour`).

## 3. `phalanges` — 14 phalanges

```js
{ dessin: "phalanges", compte: 14, court: "14 phalanges", question: "Combien de phalanges compte une main ?", choix: ["10", "12", "14", "15"], bonne: "14",
  info: "Trois par doigt, et deux seulement pour le pouce.",
  cle: ["3 × 4 + 2", "14"], phrase: "[Quatre doigts de trois, un pouce de deux] : 14 phalanges.", aVerifier: "rien" },
```

- Drawing: an open hand, palm facing us (background: its contour only, pale). Then the 14
  phalanges, ONE PER STEP: finger by finger, from the thumb (2) to the little finger (3 each),
  each phalanx a small elongated shape along its finger, from the base to the tip. The 14th
  is the `carillon`.
- Gesture: the fingers bend a little, one after the other (rotate each finger's points around
  its base, a few hundredths of a radian).

## 4. `safran` — 3 threads per flower

```js
{ dessin: "safran", compte: 3, court: "Safran", question: "Quelle est l'épice la plus chère au monde, au poids ?", choix: ["La vanille", "Le safran", "La cardamome", "Le poivre"], bonne: "Le safran",
  info: "Ce sont les filaments rouges d'une fleur de crocus, cueillis à la main, trois par fleur.",
  cle: ["3 filaments", "par fleur"], phrase: "Chaque fleur n'en donne que [trois filaments], d'où son prix.", aVerifier: "rien" },
```

- Drawing: a crocus flower: a short stem, 6 violet petals opening like a cup (background or
  one `souffle` step). Then the 3 red threads (stigmas) rising from the centre, ONE PER STEP;
  the third is the `carillon`.
- Gesture: the flower sways from its stem (`vies.balance`, pivot at the bottom of the stem).

## 5. `cacao` — pods on the trunk

```js
{ dessin: "cacao", court: "Cacao", question: "Où poussent les cabosses de cacao ?", choix: ["Au bout des branches", "Directement sur le tronc", "Sous la terre", "Sur des lianes"], bonne: "Directement sur le tronc",
  info: "Chaque cabosse contient une trentaine de fèves, entourées d'une pulpe blanche et sucrée.",
  cle: ["tronc"], phrase: "Le cacaoyer [porte ses fruits à même le tronc], comme s'ils y étaient collés.", aVerifier: "une trentaine à une cinquantaine de fèves par cabosse" },
```

- Drawing: a tree trunk (vertical, dense at the edges), two or three branches with leaves at
  the top. Then 4 pods (elongated ovals, ridged, orange/yellow) attached DIRECTLY on the
  trunk, one per step; the last one is the `carillon`. No label needed.
- Gesture: the pods hang and swing a little from their attachment point.
