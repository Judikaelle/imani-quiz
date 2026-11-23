# Le corpus passe à Tricky Quiz — conception

> **État au 23 novembre 2026 : les étapes 1 à 4 sont faites.**
>
> - **1** (20 novembre) : le script d'import, essayé en local sur la
>   sauvegarde de Hyphe du 16 novembre.
> - **2** : la base `tricky-quiz-questions` créée et migrée par Pierre, sa
>   restauration essayée par Pierre.
> - **3, la bascule** (23 novembre) : importée depuis la sauvegarde de Hyphe
>   du 20 novembre — rien n'avait bougé depuis, confirmé par Pierre, et la
>   dernière retouche de Debug › Corpus datait du 13 octobre. 3 222 questions
>   (3 218 de culture générale, 4 de la base de connaissance déjà jouées),
>   relues identiques champ par champ ; les 1 741 que cite la base de jeu y
>   sont toutes. Sur Vercel, `TURSO_DATABASE_URL` et `TURSO_AUTH_TOKEN`
>   (un jeton neuf) pointent sur elle ; servie en 0.84.2, une partie jouée en
>   production par Pierre.
> - **4, le ménage** : `npm run sauvegarde` copie aussi la base de questions,
>   `npm run deployer` vérifie aussi ses migrations, et refusent tous deux une
>   base de questions qui n'est pas celle de Tricky Quiz ; AGENTS.md, le
>   README, les messages de `lib/db/cible.ts` et « À relire » (sans
>   « Hyphe ») suivent. L'envoi des statistiques était déjà retiré le
>   20 novembre.
>
> **L'étape 5, côté Hyphe, est tranchée et reportée** (Pierre, 23 novembre
> 2026 : « je n'utilise pas tellement Hyphe ») :
>
> - **Archive figée.** Les questions de culture générale restent dans la base
>   de Hyphe, sous leurs identifiants : les 1 615 tentatives de son quiz —
>   toutes sur elles, mesuré sur la sauvegarde du 20 novembre — y tiennent.
>   **Rien ne s'y efface.**
> - **À terme, le quiz de Hyphe posera la version de Tricky Quiz.** Lire la
>   base de Tricky Quiz en direct ferait de chaque lecture du quiz (tirage,
>   thèmes, vérification, calibration, bilan) une fusion de deux bases, la
>   base de connaissance restant chez Hyphe. Proposé : un script de Hyphe qui
>   lit la base de Tricky Quiz avec un jeton en lecture seule, et recopie sur
>   sa copie les questions qu'ils ont en commun — chaque nuit, ou à la main.
> - D'ici là, Hyphe joue sa copie du 20 novembre, sans les retouches faites
>   dans Tricky Quiz. Aucun jeton n'est encore émis pour lui.
>
> Écrit les 20 et 21 novembre 2026 à partir des décisions de Pierre. Ce qui est une décision de Pierre est marqué comme
> tel ; le reste est une proposition, marquée **[proposé]**.
>
> Prérequis de la conception des comptes
> (`2026-11-20-comptes-et-inscription-design.md`) : les joueurs de la V1
> joueront ce corpus.

## Pourquoi

Aujourd'hui, les questions appartiennent à Hyphe, l'application sœur de
Pierre. Tricky Quiz les lit dans la base de contenu de Hyphe
(`TURSO_DATABASE_URL`), et y écrit les retouches de Debug › Corpus et les
statistiques de séance de Pierre (AGENTS.md).

La V1 ouvre l'inscription à tous : c'est le jeu, et non l'application de
notes personnelles de Pierre, qui doit porter les questions que le public
joue. **Pierre a décidé** (20 et 21 novembre 2026) :

- **les questions de culture générale passent à Tricky Quiz**, qui en devient
  le seul propriétaire ;
- **Hyphe garde ses propres données** — articles, cours, base de
  connaissance — dans sa propre base ;
- **Hyphe peut lire les questions de Tricky Quiz**, en lecture seule ;
- **la base de jeu de Tricky Quiz n'est jamais partagée** : elle portera les
  comptes des joueurs ;
- **les nouvelles questions naissent dans Hyphe**, comme avant.

## Trois bases, un propriétaire chacune

| Base | Contenu | Propriétaire | Accès de Hyphe |
|---|---|---|---|
| **Questions** (nouvelle) | les questions de culture générale, leurs thèmes, leurs fiches | Tricky Quiz | **lecture seule** |
| **Jeu** (celle d'aujourd'hui) | parties, statistiques, signalements, et demain les comptes | Tricky Quiz | **aucun** |
| **Hyphe** (inchangée) | articles, cours, base de connaissance, son propre historique de quiz | Hyphe | — |

**Pourquoi une base de questions à part, et pas les questions dans la base de
jeu :** chez Turso, un jeton d'accès vaut pour une base entière, pas pour une
table. Un jeton en lecture seule sur la base de jeu laisserait Hyphe lire les
comptes des joueurs — et un jeton de Hyphe qui fuirait les exposerait. Une base
qui ne contient que des questions ne peut rien exposer d'autre.

**Et l'avantage qui en découle : Tricky Quiz change très peu.** Son code
travaille déjà avec deux bases — les questions d'un côté (`getDb()`), le jeu de
l'autre (`getDuelDb()`). La base de questions garde **la même structure de
tables** que la base de contenu d'aujourd'hui (`quiz_question`, `document`,
`entity_type`, `document_type`, `lib/db/schema.ts`) : il suffit de la créer,
de la remplir et de faire pointer `TURSO_DATABASE_URL` dessus. Les onze
endroits qui lisent le corpus ne changent pas.

## Ce qu'on transfère, mesuré

Mesuré sur la sauvegarde de Hyphe du 10 novembre 2026, **espace `pierre`** —
celui que Tricky Quiz lit en production, confirmé par Pierre le 20 novembre
2026 (son adresse est masquée chez Vercel, et ne pouvait pas se vérifier
d'ici). L'import lit le même espace.

| | |
|---|---|
| Questions du corpus de Hyphe | 4 042 |
| **Culture générale (thèmes `cg-*`) — ce qui part** | **3 218**, toutes à choix multiple |
| Base de connaissance seule — ce qui reste dans Hyphe | 824 |
| Thèmes de culture générale | 18 |
| Fiches qui rangent ces questions | 18, une par thème |
| Questions avec une image | 56, toutes hébergées sur Wikimedia Commons |

**Ce qui part :** les 3 218 questions avec tous leurs champs, **sous leurs
identifiants actuels** ; les 18 thèmes `cg-*` ; les 18 fiches qui les
rangent, et leurs liaisons aux thèmes. Les fiches partent pour que la
structure reste identique — Tricky Quiz n'en affiche que le titre, comme sujet
de la question (dans l'Historique et le debug).

**Les images ne bougent pas :** ce sont des adresses Wikimedia Commons.

**Un cas à la frontière : 303 questions de culture générale** sont rattachées
à des fiches rangées **aussi** dans la base de connaissance. **[proposé]**
Elles partent avec les autres — elles sont de culture générale, et le jeu les
joue déjà. Dans la base de questions, leur fiche ne porte que ses thèmes
`cg-*`.

**Des questions jouées qui ne sont pas de culture générale.** Mesuré sur la
sauvegarde de la base de jeu du 29 septembre 2026 : **4 questions** sur 1 174
jouées, de quatre fiches de la base de connaissance (« Contrat social »,
« Albert Moukheiber »…) — jouées sans doute avant que l'écran ne se limite à
la culture générale. Sans elles, les parties qui les ont posées perdraient leur
question **en silence** : les lectures de l'Historique, des Statistiques et de
« Mes erreurs » font une jointure interne, et une question absente est
simplement sautée. **[proposé]** Elles sont copiées aussi, **retirées du
tirage** — jamais reposées, même sous « Toutes les matières », mais
l'historique de qui les a jouées reste entier. L'étape 1 recompte sur une
sauvegarde fraîche.

## Ce qui contraint

**Les identifiants des questions doivent rester les mêmes.** La base de jeu
les retient dans une dizaine de colonnes (les `question_id` des réponses, des
signalements, des retouches, de l'album ; les listes `question_ids` des
parties et des séances). Hyphe les retient aussi, dans ses propres tables.

**Les migrations sont manuelles** (AGENTS.md). La base de questions aura les
siennes, appliquées à la main avant de déployer, comme la base de jeu.

**Le garde-fou de `lib/db/cible.ts` changera de sens.** Il refuse aujourd'hui
toute migration ou tout semis sur une base de contenu distante, parce qu'elle
appartient à Hyphe (`exigerUneBaseLocale`). La base de questions distante
appartiendra à Tricky Quiz : sa migration doit être permise, avec l'annonce
LOCALE ou DISTANTE que fait déjà `migrate-duel.ts`.

## La conception

### Le transfert **[proposé]**

Un script d'import, lancé à la main, **qui lit une sauvegarde de Hyphe** — le
même dossier JSON que `npm run questions:export -- --sauvegarde` sait déjà
lire, sans aucun secret. Il :

1. annonce LOCALE ou DISTANTE avant d'écrire ;
2. écrit les questions, les thèmes, les fiches et leurs liaisons, **en gardant
   les identifiants** ;
3. a **deux modes**. Avant la mise en service, il remplace : relancé, une
   question déjà là est remplacée, pas doublée. **Après, il ajoute
   seulement** : il copie les questions que la base n'a pas encore, et ne
   touche **jamais** à celles qu'elle a déjà — les retouches faites dans
   Tricky Quiz restent prioritaires. Une marque posée à la bascule lui dit
   dans quel mode il est ;
4. vérifie après coup : le nombre de questions, de thèmes, de fiches et de
   liaisons, et qu'un échantillon de questions est identique, champ par champ,
   à la sauvegarde ;
5. ne touche **jamais** à la base de Hyphe.

### Comment naissent les nouvelles questions

**Comme avant, dans Hyphe** (décision de Pierre) : depuis ses articles et
depuis Wikidata, et sa vérification automatique leur donne leur niveau. Hyphe
ne peut pas écrire dans la base de questions : il les **livre** par une
sauvegarde, ou un export, que le script d'import ajoute dans son second mode,
quand Pierre le décide. Le niveau arrive avec elles : elles entrent dans les
premiers tours de la Battle Royale.

### Le jour de la bascule

**Un gel court.** Debug › Corpus écrit encore chez Hyphe jusqu'à la bascule,
et Hyphe retouche encore ses propres questions : une retouche faite entre la
sauvegarde lue par l'import et la mise en service serait perdue. **[proposé]**
L'ordre :

1. Plus aucune retouche de question, ni dans Debug › Corpus, ni dans Hyphe.
2. Une sauvegarde fraîche de Hyphe.
3. L'import dans la base de questions de production, puis sa vérification.
4. Sur Vercel, `TURSO_DATABASE_URL` et `TURSO_AUTH_TOKEN` passent à la base
   de questions ; puis le déploiement, et la version lue sur la page.
5. La fin du gel : les questions se retouchent dans Tricky Quiz seulement.

### Ce qui change dans Tricky Quiz

- **La base de contenu devient la base de questions**, à Tricky Quiz. Les
  lectures ne changent pas ; Debug › Corpus y écrit.
- **L'envoi des statistiques de séance à Hyphe s'arrête** (`lib/stats/envoi.ts`,
  `COMPTE_DE_HYPHE`). **[proposé]** Il demandait un accès en écriture à la
  base de Hyphe ; le couper sépare complètement les deux écritures.
- **Les 4 questions hors culture générale** ne doivent jamais être tirées.
  Le moyen est laissé à qui construit (une colonne ajoutée, par exemple, que
  Hyphe ignorera).
- **Les parcours** sèment une base de questions locale, comme ils sèment
  aujourd'hui une base de contenu locale (`scripts/semer-e2e.ts`).
- **AGENTS.md change de règle** : « la base de contenu appartient à Hyphe »
  devient « la base de questions appartient à Tricky Quiz, et Hyphe la lit ».
  Le README et `scripts/sauvegarde.ts` aussi, qui ne connaissent qu'une base
  à sauvegarder et la disent sur l'offre gratuite.

### Ce qui change dans Hyphe

Hors de ce dépôt, dans `knowledge-base` — c'est Pierre qui gère Hyphe.

- **Un jeton en lecture seule** sur la base de questions, que Turso sait
  émettre par base.
- **Ce qui ne lit que des questions marche tel quel**, à la nouvelle adresse :
  le tirage, le filtre par thème `cg-*` (`lib/quiz/queries.ts` de Hyphe), la
  recherche de doublons de la génération Wikidata
  (`lib/wikidata/candidats.ts`).
- **Ce qui croise les questions avec les tables de Hyphe est à reprendre**,
  parce qu'une jointure ne traverse pas deux bases : les tentatives de quiz
  (`quiz_attempt.question_id`), les cartes de révision tirées d'une question
  (`card.source_question_id`), la vérification qui joint les fiches
  (`lib/verification/queries.ts`). Il faut lire les questions d'un côté, le
  reste de l'autre, et les rapprocher dans le code.
- **Ne pas supprimer naïvement les questions de culture générale de Hyphe.**
  `quiz_attempt.question_id` les référence **avec suppression en cascade** :
  les effacer effacerait tout l'historique de quiz de Pierre dans Hyphe sur
  ces questions. **[proposé]** Les garder dans la base de Hyphe comme
  **archive figée** — jamais retouchées, jamais jouées, seulement là pour que
  l'historique de Hyphe tienne —, ou retirer la cascade avant de les
  supprimer. C'est à Pierre de choisir, pour Hyphe.

### Qui sauvegarde

La base de questions et la base de jeu sont sur l'offre Turso payante de
Pierre. **Avant la bascule, vérifier que la restauration à un instant donné y
est active pour les deux.** Aujourd'hui, la seule copie régulière des
questions est la sauvegarde quotidienne de Hyphe ; après, elle ne sauvegarde
plus les questions de Tricky Quiz.

### La vérification

La vérification automatique continue **chez Hyphe**, sur ce que Hyphe crée :
c'est elle qui donne leur niveau aux nouvelles questions avant leur livraison.
Dans Tricky Quiz, les questions se vérifient **à la main**, dans Debug ›
Corpus, comme aujourd'hui. **[proposé]** La vue « À relire (Hyphe) » de Debug ›
Signalements et son compteur `compterARelire` lisent désormais le statut de la
base de questions, et se renomment « À relire ».

### Les astuces des lots 1 à 4

Écrites pour entrer dans la base de Hyphe, elles entreront dans la base de
questions — **et Hyphe les verra**, puisqu'il la lit. **[proposé]** Pas pendant
l'import : le corpus est transféré tel qu'il est, puis chaque lot est appliqué
**après la relecture de Pierre**, par un script à part. Mêler les deux ferait
d'un transfert un changement de contenu, et une différence trouvée après coup
ne dirait plus d'où elle vient.

## Ce qui est laissé à qui construit

- Le découpage du code et la forme du script d'import.
- Le moyen d'écarter du tirage les 4 questions hors culture générale.
- Le moment où le code propre à la base de Hyphe est retiré.

## L'ordre de marche proposé

1. **La base de questions, en local** : ses migrations, le script d'import
   essayé sur une sauvegarde, le recomptage des questions hors culture
   générale. Tricky Quiz tourne dessus, les parcours passent.
2. **La base de questions en production** : créée sur Turso, restauration
   vérifiée, migrée à la main.
3. **La bascule**, avec le gel.
4. **Le ménage** dans Tricky Quiz : l'envoi des statistiques, le garde-fou de
   `cible.ts`, AGENTS.md, le README, la sauvegarde.
5. **Hyphe**, dans son dépôt : le jeton en lecture seule, ses lectures, et le
   sort de ses propres questions de culture générale.

## Ce qui reste à trancher

**Tranché le 23 novembre 2026 par Pierre :** archive figée — voir l'état en
tête. Hyphe n'efface rien.
