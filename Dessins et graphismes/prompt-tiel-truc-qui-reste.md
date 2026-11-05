# Prompt pour Tiel — « Le truc qui reste »

Pour que Tiel Coder écrive des questions dessinées **comme les miennes** : même format, même
pointillé, mêmes animations, mêmes règles de contenu.

Un prompt seul ne suffit pas : Tiel ne voit pas les dessins, et il a déjà dit « ça passe » sur
du code qui ne compilait pas. Le travail repose donc sur trois fichiers, dans
`le-truc-qui-reste-sources/` :

- **`GUIDE.md`** : toutes les règles, en anglais (Tiel ne gère que l'anglais et le chinois). On y
  trouve le format d'une question, l'écriture française épicène, le style du pointillé, les sons,
  les animations et la marche à suivre. Le prompt ci-dessous lui dit de le lire en entier.
- **`verifier.js`** : il fait jouer chaque dessin dans le vrai moteur du jeu, et contrôle ce que
  Tiel ne peut pas voir :
  - le contenu : 2 phrases au plus, 4 choix, pas de doublon ;
  - la forme : le carillon à la fin, 4,5 s au plus, 2 étiquettes au plus, le cadre, une
    animation qui bouge.

  `node verifier.js --decrire <nom>` lui donne un croquis du dessin en caractères, avec ses
  mesures : ce sont ses yeux.
- **`lots/lot-01.js` à `lot-04.js`** : mes 100 questions, ses exemples.

Le moteur est celui du jeu (`lib/dessins/planche.ts`, compilé dans `moteur.js`) : un dessin de
Tiel est donc portable tel quel dans le jeu.

## Lancer

Dans un terminal, d'abord ce qui montre la page (elle se recharge à la main) :

```bash
cd "/home/tonyz/tricky-quiz/Dessins et graphismes" && python3 -m http.server 8765
```

Puis Tiel, **ouvert dans le dossier des sources** :

```bash
tiel-start && cd "/home/tonyz/tricky-quiz/Dessins et graphismes/le-truc-qui-reste-sources" && ~/.opencode/bin/opencode -m tiel/tiel-coder-35b-a3b-ud-q3_k_xl
```

La page : http://localhost:8765/Le%20truc%20qui%20reste.html — après chaque `node construire.js`,
recharge-la.

## Le rythme

- **5 questions par conversation**, pas plus : au-delà, Tiel dérive et oublie le guide.
- **Un lot = un fichier = 25 questions** : 5 conversations par lot. Tiel commence au lot 05
  (les lots 01 à 04 sont les miens).
- Donne-lui des **thèmes** plutôt que des questions : il choisit mieux une question qui se
  dessine quand il cherche dans un thème.

## Le prompt (à coller, en remplaçant les deux lignes entre crochets)

```
Read GUIDE.md in this folder, entirely, before anything else. Then read pinceaux.js and, in
lots/lot-01.js, the drawings `de`, `azote`, `eau`, `mercure`, `rugby`, `girafe`, `mariannes`.

Your task: add 5 new questions to lots/lot-[05].js — create the file from the skeleton in
GUIDE.md section 6 if it does not exist yet; otherwise add to it and do not change the
questions already there.

Themes for these 5 questions: [la cuisine, les instruments de musique, le corps humain].

For each question, choose a fact that a stippled drawing makes obvious (an exact count of
dots, a comparison of sizes, a shape, a position), with a trap among the wrong answers, and
a TRUE trick to remember it. Never invent a number: when unsure, pick another question or
write the claim in `aVerifier`.

Follow the loop of GUIDE.md section 7 for each question: write it, run
`node verifier.js lots/lot-[05].js`, fix every ✖, read every !, then run
`node verifier.js --decrire <name>` and check the sketch against what you meant.

When the 5 pass, run `node construire.js`. Then report, for each question: the question, the
answer, the trick, what each step of the drawing shows, the animation, and `aVerifier`.
Paste the final output of `node verifier.js lots/lot-[05].js`. Never say a step passed
without pasting its output. Do not edit any other file, and do not touch git.
```

## Si le résultat ne va pas

Colle-lui, dans la même conversation :

```
Run `node verifier.js --decrire <name>` again and describe, step by step, what a player
sees appear. Compare it with the question's `phrase`: does the drawing show the same idea,
and is the answer the last thing to appear? If not, redraw it and run the loop again.
```

Pour une info ou un truc qui sonne faux en français, dis-le-lui en français, simplement :
il comprend le français, il l'écrit moins bien que l'anglais. Le vérificateur ne juge ni la
justesse des faits ni le goût du dessin : **c'est toi qui tries**, comme pour les miennes.
