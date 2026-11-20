# Le corpus passe à Tricky Quiz — conception

> **État : rien n'est implémenté.** Écrit le 20 novembre 2026 à partir d'une
> décision de Pierre. Ce qui est une décision de Pierre est marqué comme tel ;
> le reste est une proposition, marquée **[proposé]**.
>
> Prérequis de la conception des comptes
> (`2026-11-20-comptes-et-inscription-design.md`) : les joueurs de la V1
> joueront ce corpus.

## Pourquoi

Aujourd'hui, les questions appartiennent à Hyphe, l'application sœur.
Tricky Quiz les lit dans la base de contenu de Hyphe (`TURSO_DATABASE_URL`),
et n'y écrit que les retouches de Debug › Corpus et les statistiques de séance
de Pierre (AGENTS.md).

**Pierre inverse les rôles** (décision du 20 novembre 2026) : le corpus des
questions de culture générale passe à Tricky Quiz, qui en devient le
propriétaire, et **Hyphe n'y a plus accès**. La V1 ouvre l'inscription à
tous : c'est le jeu, et non une application de notes personnelles, qui doit
porter les questions que le public joue.

## Ce qu'on transfère, mesuré

Mesuré sur la sauvegarde de Hyphe du 10 novembre 2026 :

| | |
|---|---|
| Questions du corpus de Hyphe | 4 042 |
| **Culture générale (thèmes `cg-*`) — ce qui part** | **3 218**, toutes à choix multiple |
| Base de connaissance seule — ce qui reste dans Hyphe | 824 |
| Thèmes de culture générale | 18 |
| Questions avec une image | 56, toutes hébergées sur Wikimedia Commons |

**Ce qui part :** les 3 218 questions, avec tous leurs champs (énoncé,
propositions, réponse, réponses acceptées, notes par choix, explication,
astuce, niveau, variantes, vérification et sa note, image, date), leurs
thèmes, et le titre de leur fiche.

**Ce qui reste dans Hyphe :** les fiches elles-mêmes, leur contenu, et toute
la base de connaissance personnelle de Pierre. **[proposé]** — Tricky Quiz
n'affiche que le **titre** de la fiche, comme sujet de la question (dans
l'Historique, `components/historique/questions-rencontrees.tsx`, et dans le
debug), et n'y fait aucun lien. Il garde ce titre dans une colonne `sujet`,
et n'a plus besoin des fiches.

**Les images ne bougent pas :** ce sont des adresses Wikimedia Commons.

**Un cas à la frontière : 303 questions de culture générale** sont rattachées
à des fiches rangées **aussi** dans la base de connaissance. **[proposé]**
Elles partent avec les autres — elles sont de culture générale, et le jeu les
joue déjà. Hyphe les perd donc de sa base de connaissance.

**Des questions jouées qui ne sont pas de culture générale.** Tricky Quiz a pu
en jouer d'autres : `matchesTheme` (`lib/quiz/queries.ts:108`) accepte
l'agrégat `base-de-connaissance` et tout type hors `cg-*`, et une fiche a pu
perdre son type `cg-*` depuis la partie. Leurs identifiants restent dans la
base de jeu. Après la bascule, elles disparaîtraient **en silence** de
l'Historique, des Statistiques et de « Mes erreurs » : les lectures font une
jointure interne, et une question absente est simplement sautée.
**L'étape 1 les compte**, sur une sauvegarde fraîche de la base de jeu, avant
toute décision. Que faire d'elles est à trancher par Pierre (voir la fin) :
elles sont de la base de connaissance.

## Ce qui contraint

**Les identifiants des questions doivent rester les mêmes.** La base de jeu
les retient dans une dizaine de colonnes (`lib/db/schema.ts` : les
`question_id` des réponses, des signalements, des retouches, de l'album, et
les listes `question_ids` des parties et des séances). Un identifiant changé,
et l'historique perd ses questions.

**Tricky Quiz lit le corpus à onze endroits** qui ouvrent la base de contenu
(`getDb()`) : `lib/quiz/queries.ts`, `lib/duel/question-pool.ts`,
`lib/multi/themes-du-match.ts`, `lib/debug/questions.ts`,
`lib/debug/retouche.ts`, `lib/debug/stats.ts`, `lib/stats/envoi.ts`,
`scripts/exporter-questions.ts`, `scripts/semer-e2e.ts`, et le client
lui-même (`lib/db/client.ts`, `lib/duel/db.ts`). Le corpus est mis en cache
une minute en mémoire (`lib/quiz/cache-corpus.ts`).

**Les migrations sont manuelles** (AGENTS.md). Ajouter des tables est sans
danger.

**Hyphe joue aujourd'hui les mêmes questions**, et son propre outillage les
crée (depuis les fiches, et depuis Wikidata) et les vérifie (ses passes de
vérification automatiques). Tout cela cesse d'atteindre ces questions.

## La conception

### Où vont les questions **[proposé]**

**Dans la base de jeu de Tricky Quiz** — celle qui porte déjà les parties,
sur l'offre Turso payante de Pierre. Une seule base à sauvegarder, à migrer, à
surveiller ; et une base de contenu en moins à configurer.

Trois tables ajoutées :

- `quiz_question` — les champs d'aujourd'hui, **même nom et mêmes
  identifiants**, sans la clé vers `document` : à sa place, une colonne
  `sujet` (le titre de la fiche). Garder le nom limite la reprise du code aux
  seuls changements de base.
- `theme` — les 18 thèmes : identifiant (`cg-histoire`…), nom, couleur.
- `question_theme` — quelle question porte quel thème. Une table de liaison
  plutôt qu'une liste dans une colonne : le tirage filtre par thème
  (`pickDuelQuestions`), et une liaison s'interroge et s'indexe.

### Le transfert lui-même **[proposé]**

Un script d'import, lancé à la main, **qui lit une sauvegarde de Hyphe** — le
même dossier JSON que `npm run questions:export -- --sauvegarde` sait déjà
lire, sans aucun secret. Il :

1. annonce LOCALE ou DISTANTE avant d'écrire, comme `migrate-duel.ts` ;
2. écrit les 3 218 questions, leurs thèmes et leurs liaisons, **en gardant
   les identifiants** ;
3. peut être relancé sans dommage **avant la mise en service** : une question
   déjà là est remplacée, pas doublée. **Après, il refuse.** **[proposé]**
   Relancé sur une sauvegarde de Hyphe une fois le corpus en service, il
   écraserait les retouches faites depuis dans Debug › Corpus. Une marque
   d'import posée à la bascule le lui dit ;
4. vérifie après coup : le nombre de questions, de thèmes, de liaisons, et
   qu'un échantillon de questions est identique, champ par champ, à la
   sauvegarde ;
5. ne touche **jamais** à la base de Hyphe.

### Le jour de la bascule

**Il faut un gel.** Entre la sauvegarde lue par l'import et la mise en
service, une retouche faite dans Hyphe — ou dans Debug › Corpus, qui écrit
encore chez Hyphe — serait perdue. **[proposé]** L'ordre :

1. Plus aucune retouche, ni dans Hyphe ni dans Debug › Corpus.
2. Une sauvegarde fraîche de Hyphe.
3. L'import en production, puis sa vérification.
4. Le déploiement de Tricky Quiz qui lit et écrit sa propre base.
5. La fin du gel : les retouches reprennent, dans Tricky Quiz seulement.

### Ce qui change dans Tricky Quiz

- **Les onze lectures** passent de `getDb()` à la base de jeu.
- **Debug › Corpus** retouche les questions chez Tricky Quiz.
- **L'envoi des statistiques de séance à Hyphe s'arrête**
  (`lib/stats/envoi.ts`, `COMPTE_DE_HYPHE`) : Hyphe n'a plus ces questions.
- **La base de contenu disparaît** : `TURSO_DATABASE_URL`, `getDb()`, les
  migrations de contenu (`lib/db/migrate.ts`, `lib/db/migrations/`). Le
  démarrage rapide et les parcours n'ont plus qu'une base.
- **Les parcours sèment la base de jeu** (`scripts/semer-e2e.ts`), et non
  plus une base de contenu à part.
- **L'export des questions** lit la base de jeu.
- **AGENTS.md change de règle** : « La base de contenu appartient à Hyphe »
  devient faux. Le corpus appartient à Tricky Quiz.

### Qui sauvegarde le corpus

Aujourd'hui, la seule copie régulière des questions est la sauvegarde
quotidienne de Hyphe. Quand Hyphe les retire (étape 5), elles ne vivent plus
que dans la base de jeu. Pierre a une offre Turso payante ; **avant l'étape
5, vérifier que la base de jeu est bien sur cette offre, et que la
restauration à un instant donné y est active.** AGENTS.md, le README (ligne
142) et `scripts/sauvegarde.ts` disent encore « offre gratuite, aucun
historique », et le commentaire de `sauvegarde.ts` dit que le contenu n'est
pas dans la base de jeu : tout cela est à corriger au ménage.

### Ce que la vérification de Hyphe faisait, et qui cesse

Le niveau des questions (`difficulty`) et le statut `flagged` viennent de la
passe de vérification **automatique** de Hyphe. Ce statut alimente la vue
« À relire (Hyphe) » de Debug › Signalements et le compteur `compterARelire`.
Après le transfert, la vérification se fait **à la main** seulement, dans
Debug › Corpus — comme aujourd'hui pour Pierre et Tony. **[proposé]** La vue
« À relire (Hyphe) » est retirée au ménage. Le niveau compte : la Battle
Royale ne pose que des questions faciles à ses premiers tours, et une
question sans niveau en est exclue — voir la première question à trancher.

### Ce qui change dans Hyphe

Hors de ce dépôt, dans `knowledge-base`, et à faire par Pierre ou par une
session qui y travaille : Hyphe cesse de jouer les questions de culture
générale, et son outillage de création et de vérification cesse de les
viser. **[proposé]** Hyphe les retire de sa base après la bascule, une fois
l'import vérifié — pas avant.

### Les astuces des lots 1 à 4

Écrites pour entrer dans la base de Hyphe, elles entreront dans celle de
Tricky Quiz. **[proposé]** Pas pendant l'import : le corpus est transféré tel
qu'il est, puis chaque lot est appliqué **après la relecture de Pierre**, par
un script à part. Mêler les deux ferait d'un transfert un changement de
contenu, et une différence trouvée après coup ne dirait plus d'où elle vient.

## Ce qui est laissé à qui construit

- Le découpage du code, et l'ordre exact des reprises de `getDb()`.
- La forme du script d'import et de sa vérification.
- Le moment où le code de la base de contenu est retiré, une fois la bascule
  faite.

## L'ordre de marche proposé

1. **Les tables** dans la base de jeu (migration ajoutée), et **le script
   d'import**, essayé en local sur une sauvegarde.
2. **Les lectures et les écritures** passent à la base de jeu, en local, avec
   le corpus importé. Les parcours passent.
3. **La bascule en production**, avec le gel.
4. **Le ménage** : la base de contenu, l'envoi des statistiques, AGENTS.md.
5. **Hyphe**, dans son dépôt.

## Ce qui reste à trancher

1. **Comment naissent les nouvelles questions, après le transfert ?**
   Aujourd'hui, elles naissent dans Hyphe — depuis les fiches, et depuis
   Wikidata — et reçoivent leur niveau de sa vérification automatique. Après,
   Hyphe n'y a plus accès. Faut-il un formulaire de création dans Debug ›
   Corpus, un import de fichiers (sur le modèle des lots d'astuces), ou les
   deux ? Et le niveau se donne-t-il à la main ? Sans réponse, le corpus est
   figé à 3 218 questions — et une question créée sans niveau n'entre jamais
   dans les premiers tours de la Battle Royale.
2. **Les questions jouées qui ne sont pas de culture générale** (voir « Ce
   qu'on transfère ») : les laisser disparaître de l'historique, ou les importer
   aussi, **retirées du tirage** — elles resteraient visibles dans l'historique
   de qui les a jouées, c'est-à-dire de Pierre et de Tony. **[proposé]** Les
   importer retirées du tirage : l'historique ne perd rien. Mais c'est du
   texte de la base de connaissance qui entre dans Tricky Quiz, et c'est à
   Pierre d'en décider. L'étape 1 dira combien il y en a.
3. **Qui fait la partie Hyphe, et quand ?** Le gel de la bascule en dépend :
   Hyphe doit cesser de retoucher ces questions le jour où Tricky Quiz les
   prend.
