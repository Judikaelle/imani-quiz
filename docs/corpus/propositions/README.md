# Propositions pour le corpus

Ce dossier garde ce qu'on **propose** au corpus de questions, sans y toucher :
des brouillons de questions, et les audits du corpus qui les motivent. Rien
de ce qui s'y trouve n'est lu par le jeu.

## Le circuit

Les questions naissent dans Tricky Quiz depuis le 28 novembre 2026, plus dans
Hyphe (décision de Pierre ; voir « Les nouvelles questions » dans
[`AGENTS.md`](../../../AGENTS.md)).

1. Un brouillon s'écrit ici : énoncé, propositions, réponse, explication,
   avec un `id` de travail (`fiertes-01`…), un `niveau` et un `theme`
   proposés, une `source`, et `aVerifier` — ce que la vérification doit
   regarder **en premier**, jamais vide.
2. Chaque fait est vérifié contre **deux sources** ; le brouillon devient une
   question au format du corpus — la bonne réponse d'abord, une note par
   mauvaise, deux sources au bout de l'explication, une astuce, un niveau,
   une note de vérification — dans un lot de
   [`lib/corpus/nouvelles/`](../../../lib/corpus/nouvelles/), où elle reçoit
   son identifiant définitif. [`lib/corpus/nouvelles.ts`](../../../lib/corpus/nouvelles.ts)
   le vérifie.
3. Le dessin, quand il aide, se fait sur cet identifiant
   (`lib/dessins/lots/`).
4. `npm run questions:ajouter` écrit le lot dans la base de questions, à
   blanc d'abord, puis avec `--ecrire` après une sauvegarde.

**Un brouillon de ce dossier n'entre dans le jeu qu'une fois vérifié et
écrit.** D'ici là, il n'existe pour aucun joueur ni aucune joueuse.

## Les règles de ces lots

Celles de [`lib/corpus/ASTUCES.md`](../../../lib/corpus/ASTUCES.md) pour le
ton, l'astuce (cent caractères au plus, et seulement quand elle accroche la
réponse) et l'écriture épicène, plus :

- une personne trans se nomme uniquement par son nom, jamais par un ancien ;
- pas de question piège sur l'identité de quelqu'un, pas de stéréotype ;
- aucune réponse ne révèle l'orientation d'une personne vivante qui ne l'a pas
  rendue publique ;
- les mauvaises propositions sont plausibles, jamais moqueuses.

## Ce qu'il y a

| Fichier | Quoi |
|---|---|
| `2026-11-27-fiertes.json` | le brouillon de 20 questions d'histoire et de culture LGBTQ+ ; vérifiées, elles sont dans `lib/corpus/nouvelles/2026-11-28-fiertes.json` |
| `2026-11-27-audit-inclusif.md` | audit de l'export du 10 novembre 2026 : parité des réponses, noms et genres, stéréotypes, femmes présentées par leur conjoint |
