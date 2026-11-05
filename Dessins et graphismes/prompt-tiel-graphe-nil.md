# Prompt pour Tiel Coder — premier graphe au pointillé (le Nil et l'Amazone)

Pour OpenCode avec Tiel Coder (`tiel-start`, puis OpenCode ouvert DANS le dossier de la branche des dessins) :

```bash
cd /home/tonyz/tricky-quiz/.claude/worktrees/nice-visvesvaraya-f83dcb && ~/.opencode/bin/opencode -m tiel/tiel-coder-35b-a3b-ud-q3_k_xl
```

Une tâche à la fois : un dessin par conversation. Pour VOIR ce que Tiel dessine, lance dans un autre
terminal, avant lui :

```bash
voir-dessins
```

Firefox s'ouvre sur la planche de tous les dessins (http://127.0.0.1:8095), peints par le vrai code
du jeu. Elle se recharge seule à chaque fichier que Tiel enregistre, encadre en rouge un texte qui sort
du cadre, et affiche l'erreur quand le code ne compile pas. Clique un dessin pour le voir en grand ;
« Rejouer » relance sa révélation, avec les sons. Le prompt est en anglais, parce que Tiel ne gère que l'anglais et
le chinois ; les étiquettes du dessin, elles, restent en français.

---

```
You are working in a Next.js + TypeScript repo for "Tricky Quiz", a French real-time quiz game.
The code and the UI are in French: keep French names for anything you add, and French text for
anything shown to players.

## Context

After each question, the game shows a short fact ("Le savais-tu ?") and sometimes a small
STIPPLED DRAWING that makes the fact easy to remember. Everything in a drawing is made of dots:
shading and gradients come from dot density and dot size, never from flat fills. Drawings are
revealed step by step, each important element with its own sound.

The drawing engine already exists. Read these files first, in this order, before writing anything:

1. lib/dessins/planche.ts       — the brush API (`Pinceau`): etape, point, ligne, trace, cercle,
                                   semer, disque, spirale, bille, texte. Canvas is 360 x 240 units.
                                   Colors: "encre" | "rose" | "bleu" | "jaune" | "vert" | "gris" |
                                   "pale" | "orange" | "rouge" | "indigo" | "violet".
2. lib/dessins/dessins.ts       — the 17 existing drawings. Study `canberra`, `foot` and `marches`:
                                   they are the closest to what you will write.
3. lib/dessins/par-question.ts  — the table that says which question shows which drawing.
4. lib/dessins/dessins.test.ts  — the rules every drawing must pass.
5. lib/duel/demo-questions.ts   — the questions. `q(id, question, choices, answer, info?, tip?)`.

Rules of the engine (from the existing code, do not break them):
- Everything drawn BEFORE the first `P.etape()` is the background: pale, discreet.
- Each `P.etape(son)` opens one important element. Sounds: "goutte" (an element), "tic" (counting
  fast), "souffle" (a mass appearing), "tonnerre", "faux" (something wrong), "carillon" (the LAST
  element: the answer or the key number).
- All dots must stay inside 0..360 x 0..240.
- The whole reveal must last 4.5 seconds at most (`dureeDuDessin`).
- Use `P.rng()` for randomness, never `Math.random()`: the drawing must be identical on every screen.

## Your task: ONE new drawing, named `nil`, for question "demo-11"

Question demo-11: "Quel est le plus long fleuve du monde ?" — answer: Nil.
Its fact already exists: "L'Amazone et le Nil se disputent le titre selon la méthode de mesure —
le Nil reste la réponse la plus communément admise."

The drawing must show ONE idea: two rivers of almost the same length, and the Amazon's end is
uncertain. It is a bar chart made of dots. Suggested layout (adjust if it looks better):

- Background (before the first etape): a faint vertical dotted line at x ≈ 40, from y ≈ 50 to
  y ≈ 190 — the common starting line. Color "gris".
- etape("souffle"): the Amazon, a horizontal band of dots at y ≈ 85, about 14 units tall, from
  x = 40 to x ≈ 285, color "vert", denser in the middle of the band than on its edges
  (use `semer` with a `proba` that decreases away from the band's center line).
  Label "Amazone" under or above it: `P.texte(..., { police: "sans", taille: 15, c: "encre" })`.
- etape("souffle"): the Nile, the same kind of band at y ≈ 155, from x = 40 to x ≈ 300, color
  "bleu", with a CRISP end. Label "Nil".
- etape("tic"): the Amazon's uncertain end: a scattered cloud of small dots continuing the green
  band from x ≈ 285 to x ≈ 320, getting sparser to the right — the measurement doubt.
- etape("carillon"): a `bille` at the Nile's end (x ≈ 300, y ≈ 155) in "bleu" — the answer.

At most TWO labels ("Amazone", "Nil"). No numbers, no legend, no scale, no sentence.

## Steps

1. Add `nil(P) { ... }` to the `DESSINS` object in lib/dessins/dessins.ts, after `echiquier`.
   Update the file's header comment: "dix-sept dessins" becomes "dix-huit dessins".
2. Add `"demo-11": "nil",` to `DESSIN_DE_LA_QUESTION` in lib/dessins/par-question.ts, in id order.
3. Run, and paste the output of each:
       npx tsx --test lib/dessins/dessins.test.ts
       npx tsc --noEmit
       npx eslint lib/dessins
4. Prove the frame test can catch you: temporarily move the bille to x = 380, run the tests,
   confirm "tiennent dans leur cadre" FAILS and names `nil`, then put it back and confirm green.
5. Print the drawing's numbers with:
       npx tsx -e 'import { plancheDe } from "./lib/dessins/par-question"; const p = plancheDe("nil"); console.log(p.points.length, "points,", p.etapes.length, "steps,", p.fin.toFixed(2), "s")'
6. Run `voir-dessins --verifier` and paste its output. It checks what the tests do not: a
   label that leaves the frame, a drawing that crashes, a reveal longer than 4.5 s. Every line
   must start with ✓; fix anything marked ✖ and run it again. (Tony watches the drawings live in
   Firefox with `voir-dessins`: every file you save shows up there by itself.)
7. Look at your drawing with `voir-dessins --decrire nil` and paste its output. Check it against
   the layout above, with its numbers: is the Nile's right end further right than the Amazon's
   cloud? Is each band's "hauteur utile" close to what you intended? Do the dot sizes vary? Fix
   what does not match, and run it again.

## Do NOT

- commit, push, or touch git in any way;
- edit lib/changelog.ts or package.json (done later, at commit time);
- edit any file other than lib/dessins/dessins.ts and lib/dessins/par-question.ts;
- run the e2e tests (Playwright) or start a dev server;
- invent numbers: the drawing shows lengths visually, it does not write them.

When done, give a short summary: what you drew, the test results, the step count and the duration.
Do not say a step passed without pasting its output.
```

---

## Les suivants (un par conversation, même gabarit)

Ces questions n'ont ni dessin ni info : il faut d'abord écrire l'info, et **Tony vérifie les chiffres sur une
source** avant qu'ils entrent dans le jeu.

- **demo-20, l'Everest — « les sommets »** : les cinq plus hauts sommets en silhouettes de points, de gauche à
  droite, presque à la même hauteur (Everest 8 849 m, K2 8 611, Kangchenjunga 8 586, Lhotse 8 516, Makalu 8 485 —
  à vérifier) ; l'Everest arrive en dernier, au carillon. Le piège : K2 n'est que 238 m plus bas.
- **demo-29, la lumière du Soleil — « la frise »** : une frise de temps, la Lune à ~1,3 s (un point tout près du
  départ), le Soleil à ~8 min 20 s (une bille loin à droite, carillon). À vérifier.
- **demo-24, l'année** : 365 points en spirale, un par jour, le dernier au carillon.
