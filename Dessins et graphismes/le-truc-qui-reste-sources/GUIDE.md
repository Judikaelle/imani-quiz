# GUIDE — writing questions and stippled drawings for "Le truc qui reste"

Read this whole file before writing anything. It is the reference: when your memory of how
things "usually" work disagrees with this file, this file wins.

## 1. What you are making

"Tricky Quiz" is a French real-time quiz game. After each question the game shows, in a white
speech bubble:

1. **the info** — one or two short sentences, shown ALONE first so the player can read it;
2. **a drawing made only of dots** (stippling, like the hand drawings of Tony, the designer) that
   appears element by element, each element with a small sound, then keeps moving gently;
3. **the trick** ("Le truc pour ne pas l'oublier") — a mnemonic, with a short key (`cle`) shown
   big, and one sentence where ONE part is highlighted.

This folder builds a mockup page, `../Le truc qui reste.html`, from lot files. A lot is one
file, `lots/lot-NN.js`, holding up to 25 questions with their drawings and animations.

Everything shown to players is in **French**. Code names stay French too (`dessin`, `vie`,
`etape`…). Only this guide is in English.

## 2. Files

| File | What it is | You may edit it? |
|---|---|---|
| `lots/lot-NN.js` | one lot: questions, drawings, animations | **only the lot you were given** |
| `lots/lot-01.js` … | finished lots: **your examples** | no |
| `pinceaux.js` | shared helpers (`Pinceaux`) and animation factories (`vies`) | no |
| `moteur.js` | the game's real drawing engine, bundled | no |
| `gabarit.html` | the page | no |
| `deja-prises.txt` | questions already used elsewhere: never reuse them | no |
| `verifier.js` | the checker — run it, never edit it | no |
| `construire.js` | builds the page | no |

Read `pinceaux.js` and the drawings `de`, `azote`, `eau`, `mercure`, `rugby`, `girafe` and
`mariannes` in `lots/lot-01.js` before you write your first drawing: they are the closest
to what you will write.

## 3. A question

```js
{ dessin: "volcan",                       // the drawing's name: unique, lowercase, no accents
  court: "Kilimandjaro",                  // thumbnail label, 14 characters max
  question: "Quel est le plus haut sommet d'Afrique ?",
  choix: ["Le mont Kenya", "Le Kilimandjaro", "Le Ruwenzori", "Le mont Cameroun"],
  bonne: "Le Kilimandjaro",               // must be EXACTLY one of `choix`
  info: "Il culmine à 5 895 m, et c'est un volcan isolé, pas le sommet d'une chaîne.",
  cle: ["5 895 m", "volcan seul"],        // 1 or 2 short pieces, 12 characters each at best
  phrase: "Il se dresse [seul au milieu de la plaine], sans montagne autour.",
  aVerifier: "5 895 m (mesure officielle)" },   // REQUIRED from lot 06: every claim you are not sure of, or "rien"
```

A question whose drawing counts things also gets `compte`, for example
`{ dessin: "guitare", compte: 6, … }` for 6 strings drawn one per step.

- `compte`: when the drawing counts something (8 holes, 14 phalanges, 12 stars), set
  `compte` to that number. The checker finds the series of steps that draw those elements
  (consecutive `goutte` or `tic` steps, the last one may be the `carillon`) and refuses the
  question if no series has exactly that many. Draw ONE element per step.

### The French text — rules the checker enforces

- `question`: ends with `?`. Not already in `deja-prises.txt` nor in another lot.
- `choix`: exactly 4, all different, all plausible. **A good wrong answer is a trap** a real
  player could pick: the famous city instead of the capital, the °F value, the "obvious"
  animal. Tricky Quiz is named for its traps.
- `info`: **2 sentences at most, 170 characters at most.** It adds something the question
  did not say. No `[ ]`, no `*`, no markdown.
- `phrase`: ONE sentence, with exactly ONE `[highlighted part]` — the part to remember.
- `cle`: what is shown big. `["HEXA", "6"]` is drawn as "HEXA = 6"; `["7 8 9"]` alone.

### The French text — rules the checker cannot see (Tony will)

- **Never invent a number, a date or an etymology.** If you are not sure, either choose
  another question or write the claim in `aVerifier`. A wrong fact in a quiz is the worst bug.
- **The trick must be TRUE and must actually help to remember.** Good kinds, all in lot-01:
  - etymology: "[OCTO] veut dire huit, comme les huit bras de l'octopus";
  - a pattern in the answer: "Dans [69, le 6 et le 9 font la culbute]";
  - simple arithmetic: "[Soixante fois soixante] : une rangée par minute";
  - a picture: "La molécule a [une tête de Mickey]";
  - naming the trap: "Le piège : [l'Australie est un continent], donc pas une île".
  A trick that only repeats the answer ("Le tigre est le plus grand") is not a trick.
- **Inclusive writing (épicène).** Never agree an adjective or participle with the player
  ("tu es sûr", "prêt", "le joueur"). Use "on", "tu" + verb, or nouns: "une personne",
  "les gens". Never "(e)" or "·e". The game has a test that rejects masculine agreements.
- Write like a friend explaining, not like a textbook: short sentences, concrete images.

## 4. The drawing

A drawing is a function that receives the brush `P` (the game's `Pinceau`) and draws on a
**360 × 240** canvas (x to the right, y DOWN). Everything is dots.

```js
D.volcan = (P) => {
  // BACKGROUND: whatever comes before the first P.etape() — pale, discreet, sown at once.
  P.ligne(20, 200, 340, 200, { pas: 3.4, r: 0.6, c: "pale" });
  // ONE IMPORTANT ELEMENT per step, each with its sound.
  P.etape("souffle");
  aplat(P, [[110, 200], [180, 60], [250, 200]], "gris");
  P.etape("goutte");
  P.disque(180, 66, 10, { d: 1.4, r: 0.65, c: "pale" });     // the snow
  // THE LAST STEP rings "carillon": it is the answer, or the key number.
  P.etape("carillon");
  P.texte(180, 224, "5 895 m", { police: "sans", gras: true, taille: 16, c: "rose" });
};
```

### Rules the checker enforces

- At least 2 steps; **the last step's sound is `"carillon"`** (it reveals the answer).
- Sounds: `"goutte"` (one element), `"tic"` (counting fast, many small steps), `"souffle"`
  (a mass appears), `"tonnerre"`, `"faux"` (something wrong), `"carillon"` (the answer).
- The whole reveal takes **4.5 s at most** (many steps share 3.2 s; few steps get 0.42 s each).
- Between 150 and 9 000 dots. Dots and texts stay inside 360 × 240.
- **At most 2 labels** (texts longer than 2 characters). One idea per drawing. No legend,
  no sentence, no title.
- Randomness only through `P.rng()`. **`Math.random` is forbidden**: the drawing must be
  the same on every screen.

### Style — what makes it look like Tony's drawings

- **Dense at the edge, sparse inside.** A shape is read by its contour. `aplat` and `forme`
  do it for you. A flat, uniform fill looks like a cheap filter.
- **Vary the dot size** (`r`) to shade: bigger and denser in the shadow, smaller and sparser
  in the light (light comes from the top left). `sphere` does it for balls and planets.
- **Show quantities with exact counts when you can**: 100 dots for 100 %, 12 stars, 88 keys.
  That is the strongest idea of this whole project: the drawing IS the fact.
- Compare with something known: a bus for a whale, a door for skin, France for Greenland.
- Colors (by name only): `encre` (dark ink, the default), `rose` (accent, the answer),
  `bleu` (water, cold), `jaune` / `orange` (sun, heat), `vert` (nature), `rouge` (danger,
  red things), `indigo` / `violet` (night, space), `gris` and `pale` (background, scale,
  secondary). Use 2 or 3 colors per drawing, not the whole palette.
- Leave air: keep the subject inside roughly x 20–340, y 15–225.

### The brush `P` (from the game's engine)

| Call | What it draws |
|---|---|
| `P.etape(son)` | opens the next important element |
| `P.point(x, y, r, c, dt)` | one dot (`dt`: its delay inside its step, in seconds) |
| `P.ligne(x1, y1, x2, y2, { pas, r, c, t0, t1 })` | a dotted line, dots every `pas` |
| `P.trace(pts, { ferme, pas, r, c, t0, t1 })` | a dotted polyline (closed if `ferme`) |
| `P.cercle(cx, cy, R, { pas, r, c })` | a dotted circle |
| `P.semer(dedans, [x0, y0, x1, y1], { d, r, c, proba, t, t0, t1 })` | sow dots in a shape: `dedans(x, y)` says if a point is inside; `d` = minimum gap; `r`, `c` may be functions of (x, y); `proba(x, y)` thins out; `t(x, y)` times each dot |
| `P.disque(cx, cy, R, { …same as semer })` | sow a disc |
| `P.spirale(cx, cy, n, { ecart, r, c, t0, t1 })` | n dots in a sunflower spiral |
| `P.bille(cx, cy, R, c, t)` | a small shaded ball with a crisp edge |
| `P.texte(x, y, s, { taille, c, police, aligne, gras })` | a label; `police`: `"sans"`, `"titre"` (big round display font, for numbers), `"mono"`; `aligne`: `"center"`, `"left"`, `"right"` |
| `P.rng()` | a reproducible random number in [0, 1) |

### Shared helpers (`Pinceaux`, see `pinceaux.js`)

Shapes: `aplat(P, pts, c, o)` (polygon), `forme(P, dedans, boite, c, o)` (any shape, by its
contour), `sphere(P, cx, cy, R, clair, sombre)`, `anneau(P, cx, cy, rx, ry, epaisseur, c)`,
`etoile(P, cx, cy, R, c)`, `bords(P, pts, c, son)` (one side per step), `nuage(P, [x, y], c, R)`,
`barre(P, x, bas, haut, largeur, c)`. Geometry: `poly(n, cx, cy, R, rot)`, `rect(x0, y0, x1, y1)`,
`boite(pts)`, `dansPoly`, `distBord`, `distSeg`, `dist`, `borne`.

## 5. The animation (`VIES`)

**Every drawing keeps moving once it is posed**, with a motion that comes from its subject:
coins spin, a jaw bites, mercury breathes, a light runs around a polygon, a whale undulates.
The page already adds a faint shiver to every dot; you add the meaningful motion.

```js
V.volcan = (p, i, t) => [dx, dy, scale, opacity];   // p: {x, y, r, c, e}, i: its rank, t: seconds
```

- Keep it small and smooth: a few units, periodic in `t`, never hiding the answer.
- Points of one object must move together: decide by position or color, not by `i` alone
  (otherwise an object breaks into noise).
- Ready-made factories in `Pinceaux.vies`: `lueur(cx, cy)`, `respire(cx, cy)`, `flotte()`,
  `vague({ axe })`, `balance(px, py)`, `tourne(cx, cy)`, `tour(centres)`, and
  `selon([filtre, vie], [filtre, vie], …)` to give different parts different motions. Each
  takes `{ filtre, ampl, v }` options. Example:
  `V.volcan = vies.selon([(p) => p.c === "pale", vies.flotte({ ampl: 1.5 })], [() => true, vies.respire(180, 200, { ampl: 0.01 })]);`
- Texts can move too: `VT.nom = (tx, t) => [dx, dy, scaleX, scaleY, rotation]` (see `lune1969`).

## 6. The lot file

```js
/* Lot NN — what this lot is about, the date. */
LOTS.push((() => {
  const { dist, borne, poly, rect, boite, aplat, forme, sphere, anneau, etoile, bords, nuage, barre, proche, tourne, vies, dansPoly, distBord } = Pinceaux;
  const D = {}, V = {}, VT = {};

  D.volcan = (P) => { /* … */ };
  V.volcan = vies.respire(180, 200, { ampl: 0.01 });

  const QUESTIONS = [
    { dessin: "volcan", /* … */ },
  ];
  return { nom: "lot-NN", DESSINS: D, VIES: V, VIES_TEXTE: VT, QUESTIONS };
})());
```

`nom` must match the file name. Drawing names must be unique across ALL lots.

## 7. How to work — the loop

For each question, in this order. **Do not skip a step, and paste every output you rely on.**

1. Write the question object (section 3), then the drawing and its `V.` animation.
2. Run `node verifier.js lots/lot-NN.js`. Every line about your questions must start with
   `✓` or `!`. Fix every `✖`, run again. Read every `!` and fix it unless you can say why not.
3. Run `node verifier.js --decrire <name>` and read the sketch. Check it against what you
   meant, with numbers: is the answer drawn last? Is the thing you count really there N
   times? Do two elements overlap? Is a label on top of the dots? Fix, run again.
   Read the `série :` lines: they list the CENTRE of every counted element. Check that the
   centres line up where they should (the 4 tines of a fork share the same y; a tine at
   y = 190 while the others are at y = 60 is a bug, even if the count is right).
4. When all questions of your batch pass: `node construire.js`, and say so.

At the end, give a short report: for each question, the question, the answer, the trick, what
the drawing shows step by step, and its `aVerifier`. Then paste the last `node verifier.js`
output. **Never say something passed without pasting the output that shows it.**

## 8. Never

- edit any file but your lot (not `pinceaux.js`, not another lot, not `verifier.js`);
- touch git (no commit, no push, no checkout);
- use `Math.random`, `Date`, or anything that changes between two screens;
- reuse a question from `deja-prises.txt` or another lot, or a drawing name already taken;
- write English text for players;
- invent a fact to make a trick work.

## 9. Lessons from lot 05 — real mistakes, and what to do instead

Lot 05 passed the checker and was still mostly unusable. These are its real mistakes. Read
each one: they are the most likely mistakes you will make again.

| Mistake in lot 05 | Why it is wrong | Do instead |
|---|---|---|
| "Combien de trous a une flûte à bec ?" → **6** | False: a recorder has **8** holes (7 in front, 1 for the thumb). The drawing repeated the error. | If you are not sure of a number, do not use the question. Never guess a count. |
| "Le couteau le plus long **de la collection**, c'est lequel ?" | There is no collection: it is not a fact, it cannot be checked. | One question = one fact that is true outside the drawing. |
| Info: "deux larges et deux étroites entre les deux" (fork tines) | Invented detail, to fill the sentence. | An info adds a TRUE thing, or stays short. One true sentence beats two. |
| Trick: "quatre dents, comme les quatre coins d'un carré" | A square has nothing to do with a fork: it does not help to remember. | The trick must link the answer to something that explains it: a word root, a pattern, a picture of the real thing. |
| The 4th tine drawn at the bottom of the handle | The count was right, the position wrong. The report said "all sketches correct". | Read the `série :` centres in `--decrire` (section 7, step 3). |
| 13 phalanges drawn, 14 announced | The drawing contradicts the info. | Set `compte: 14`: the checker will catch it. |
| Grey dots sown at random over the whole frame | Noise, not a background. The checker now flags it ("neige"). | A background is a SHAPE: a floor line, a table edge, a staff, a contour. Or nothing. |
| Every drawing just floats (`vies.flotte` on everything) | A generic motion says nothing about the subject. | Pick the gesture from the table below. |

### Animations: one gesture from the subject

| Subject | Gesture |
|---|---|
| a string instrument | the strings vibrate (fast small `dx`, zero at both ends) |
| a wind instrument | a breath travels along the tube (`vies.vague`), the holes light up one by one (`vies.tour`) |
| a trombone | the slide moves in and out (`dx` on the slide only) |
| a hand, fingers | the fingers bend a little, one after the other (`vies.balance` per finger, pivot at its base) |
| a heart, lungs | they beat or breathe (`vies.respire` with a sharp pulse) |
| food, a fruit | steam rises, a drop falls, seeds turn (`vies.tourne`) |
| a flower, a plant | it sways from its stem (`vies.balance`, pivot at the base) |
| a count of things | the counted elements light up in turn (`vies.tour`) |
| a planet, an orbit | it turns (`vies.tourne`) |

### When the questions are given to you

Sometimes the facts come from Claude, already checked, in a `fiches/lot-NN.md` file. Then:
copy each question object EXACTLY (same words, same `compte`, same `aVerifier`), and your
job is only the drawing and its animation. Do not "improve" the French text, do not change
a number. If something in a given question looks wrong to you, say it in your report.

## 10. Lessons from lot 06 — the counts were right, the rest was not yet

Lot 06 counted everything right. What still went wrong, and the new rules:

| Mistake in lot 06 | Why it is wrong | Rule now |
|---|---|---|
| Guitar strings vibrate along their whole length, ends included: the amplitude was computed from `x` while the strings run along `y` | A string is held at both ends: zero motion there, most in the middle. | Compute a profile along the element's own length. Check it in your head at both ends. |
| Flute: `vies.selon([f1, v1, f2, v2, f3, v3])` — one list | Only the first pair worked; the holes never lit. | `vies.selon([f1, v1], [f2, v2])` — one list PER pair. A wrong call now throws, and the checker says "ne se charge pas". |
| Cacao: half of each pod stays still while the other half turns (the filter `Math.abs(p.x - 180) < 30` cut the pods in two) | An element tears apart. | The checker now refuses an animation where neighbouring points of the same step move apart ("disperse"). Filter by step, colour or element, never by a line that crosses an element. |
| The hand: a pale contour, then 14 dark bars | Nobody sees a hand: a pale contour disappears next to dense dots. | The shape that says WHAT it is must be drawn first and clearly: dense edge, in `encre` or a strong colour. The counted details come on top. |
| The cacao tree: a trunk, no branch, no leaf | The fiche asked for them. | Draw everything the fiche lists. If you skip something, say so in the report. |

### The subject (`sujet`) and the eye

From lot 07, every question has a `sujet`: what the drawing shows, in a few French words
("une main ouverte, avec ses doigts"). After you finish, a vision model looks at a photo of
each drawing and says whether it recognizes that subject. It cannot count; it sees shapes.
So: make the SHAPE of the subject obvious at first glance, as if the dots were a silhouette.
You can take the photo yourself: `node photo.js <name>` writes `photos/<name>.png` (you
cannot see it, but Claude and the vision model can).
