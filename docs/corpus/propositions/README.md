# Propositions pour le corpus

Ce dossier garde ce qu'on **propose** au corpus de questions, sans y toucher :
des lots de questions écrites ici pour être soumises à Hyphe, et les audits
du corpus qui les motivent. Rien de ce qui s'y trouve n'est lu par le jeu.

## Pourquoi passer par Hyphe

Tricky Quiz possède la base de questions, mais **ne crée pas ses questions** :
elles naissent dans Hyphe, l'application sœur, dont la vérification
automatique contrôle les faits et donne leur niveau
([`docs/superpowers/specs/2026-11-20-transfert-du-corpus-design.md`](../../superpowers/specs/2026-11-20-transfert-du-corpus-design.md),
décision de Pierre). Un lot écrit ici est donc une **suggestion de sujets et
d'énoncés**, pas une livraison.

## Le circuit

1. Un lot est écrit ici, au format le plus proche de
   [`lib/dessins/questions-pour-hyphe.json`](../../../lib/dessins/questions-pour-hyphe.json)
   (`question`, `choices`, `answer`, `explanation`, `mnemonic`, `crochet`,
   `dessin`, `aVerifier`), avec en plus :
   - `id` : un repère du lot (`fiertes-01`…), pas l'identifiant de la base ;
   - `niveau` et `theme` : **proposés** — c'est Hyphe qui fixe le niveau ;
   - `source` : la page qui porte les faits (Wikipédia en français d'abord) ;
   - `aVerifier` : ce que la vérification doit regarder **en premier**.
     Il n'est jamais vide dans un lot de ce dossier.
2. Pierre porte le fichier dans Hyphe, qui vérifie chaque fait, corrige ou
   écarte, et donne le niveau.
3. Hyphe livre les questions retenues par une sauvegarde, que
   `scripts/importer-questions.ts --ajouter` ajoute à la base de questions :
   il n'écrit que ce qui manque et ne touche jamais à une question déjà là.

**Une question de ce dossier n'entre dans le jeu qu'après la vérification de
Hyphe et cet import.** D'ici là, elle n'existe pour aucun joueur ni aucune
joueuse.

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
| `2026-11-27-fiertes.json` | 20 questions d'histoire et de culture LGBTQ+, à soumettre à Hyphe |
| `2026-11-27-audit-inclusif.md` | audit de l'export du 10 novembre 2026 : parité des réponses, noms et genres, stéréotypes, femmes présentées par leur conjoint |
