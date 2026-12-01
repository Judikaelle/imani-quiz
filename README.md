# Imani Quizz

Un quiz à plusieurs, en temps réel : chacun répond à la même question sur son
écran, mise sur sa propre certitude, et la partie se termine par un
« projecteur » commun qui rejoue les questions une à une.

Trois portes au menu : le **Multijoueur** (jusqu'à huit, bots compris, en
partie rapide ou en Playoffs par manches), le **Battle Royale** (jusqu'à
cinquante, une vie perdue par erreur) et l'**Entraînement**, seul et corrigé
au fil de l'eau. Le **duel** à deux, d'où le jeu est parti, a été retiré le
4 octobre 2026 : on joue à deux dans le Multijoueur, et les duels déjà joués
restent comptés dans les Statistiques.

Extrait de **Hyphe**, une application sœur. Les questions de culture générale
y sont nées ; depuis le 23 novembre 2026, elles appartiennent à Tricky Quiz,
dans une base à lui (voir [Trois bases](#trois-bases-un-propriétaire-chacune)).

Le contenu de [`IDEES-QUIZZ.MD`](IDEES-QUIZZ.MD) est la feuille de route de la
phase gameplay — rien de tout cela n'est implémenté.

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, React 19) |
| Base | SQLite / [Turso](https://turso.tech) via `@libsql/client` + Drizzle ORM |
| Style | Tailwind CSS 4 |
| Tests | `node:test` via `tsx` — logique pure, plus le moteur des parties sur une base SQLite jetable |
| Hébergement | Vercel |

Node 24, comme la production : `package.json` le déclare (`engines`), `.nvmrc`
le donne à nvm ou fnm. Vercel lit ce champ avant son propre réglage — le
changer change la version servie.

## Démarrage rapide

L'app tourne **entièrement en local**, sans accès à la base Turso partagée,
grâce au compte de démonstration et à son pool de questions embarqué.

```sh
npm install

# npm 11 bloque les postinstall par défaut ; sans ça les binaires esbuild
# manquent et `npm test` / `npm run db:migrate` échouent.
npm install-scripts approve esbuild unrs-resolver

cp .env.example .env.local
```

Générer une clé de session (un fichier `.env` ne fait pas de substitution de
commande : il faut coller le résultat) :

```sh
node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))'
```

Dans `.env.local` :

```sh
TURSO_DATABASE_URL=file:./data/tricky-quiz.db
TURSO_AUTH_TOKEN=
AUTH_SECRET=<la clé générée ci-dessus>
```

Créer un compte `demo` — le script demande le mot de passe à un prompt
invisible et n'affiche que le hash, à recopier dans `AUTH_USERS` :

```sh
npx tsx scripts/hash-password.ts demo
```

Puis :

```sh
mkdir -p data        # non versionné : sans le dossier, libsql refuse d'ouvrir
npm run db:migrate   # crée les tables de jeu dans le fichier SQLite local
npm run dev          # http://localhost:3000
```

`TURSO_DUEL_DATABASE_URL` restant vide, jeu et contenu partagent le fichier —
la migration retombe au même endroit que l'application.

Se connecter avec `demo` et le mot de passe choisi. La connexion demande un
prénom d'affichage : il sert à distinguer deux testeurs qui partagent le même
identifiant (voir [`lib/auth/demo.ts`](lib/auth/demo.ts)). Ouvrir la seconde
fenêtre en navigation privée pour jouer contre soi-même, ou asseoir des bots
à la table du Multijoueur.

Les questions viennent alors de [`lib/duel/demo-questions.ts`](lib/duel/demo-questions.ts),
écrites en dur — la table `quiz_question` vide n'a aucune importance.

## Variables d'environnement

Aucune n'a de valeur par défaut ; l'app lève une erreur explicite au premier
accès si elle manque. Voir [`.env.example`](.env.example) pour le détail.

| Variable | Rôle |
|---|---|
| `TURSO_DATABASE_URL` | Base de **questions** (questions, fiches, thèmes), à Tricky Quiz, migrée à la main. Il n'y écrit que les retouches de Debug › Corpus, consignées dans la base de jeu (`question_retouche`), et les nouvelles questions qu'il importe. |
| `TURSO_AUTH_TOKEN` | Jeton Turso des questions, en écriture. Vide pour un fichier local. |
| `TURSO_DUEL_DATABASE_URL` | Base de **jeu** (duel_*), écrite et migrée par Tricky Quiz. Vide = repli sur la base de contenu, si c'est un fichier local ; refusé sinon. |
| `TURSO_DUEL_AUTH_TOKEN` | Jeton Turso du jeu. À défaut, celui du contenu est réutilisé. |
| `AUTH_SECRET` | Clé HMAC signant le cookie de session. La changer déconnecte tout le monde. |
| `AUTH_USERS` | Roster fixe en JSON — il n'y a pas d'inscription. Retirer un compte coupe ses sessions ; monter son champ facultatif `version` les coupe aussi, et seulement les siennes. |

## Scripts

```sh
npm run dev          # serveur de développement
npm run build        # build de production
npm start            # sert le build
npm run lint         # eslint
npm test             # suite node:test (lib/ et app/)
npm run db:generate       # génère une migration de la base de jeu
npm run db:migrate        # applique les migrations de la base de jeu
npm run db:migrate:content # applique les migrations de la base de questions
npm run e2e          # parcours de bout en bout (Chromium et Firefox)
npm run sauvegarde   # exporte la base de jeu et la base de questions en SQL rejouable
npm run purger       # efface les salons et abandons de plus de 30 jours
```

### Lancer les parcours

Ils ne demandent aucun identifiant : comptes, secret et bases sont dans
[`e2e/env.ts`](e2e/env.ts), versionné et sans valeur réelle. Deux préparatifs,
une fois pour toutes :

```sh
npx playwright install chromium firefox
mkdir -p data && npm run e2e:migrer   # deux bases jetables dans data/
npm run e2e                            # ~5 min 30, les deux moteurs, 3 travailleurs
npm run e2e -- e2e/solo.spec.ts --project=chromium   # un seul parcours
```

**Une seule exécution à la fois.** Le port 3210 et les bases de parcours sont
partagés : deux `npm run e2e` lancés côte à côte mélangent leurs parties et
rapportent des échecs qui n'existent pas. À l'intérieur d'une exécution, en
revanche, trois travailleurs se partagent les fichiers — c'est prévu, et
mesuré.

### Sauvegarder les deux bases

Une base perdue, ce sont toutes les parties, toutes les statistiques et tout
le journal des erreurs — ou toutes les questions, qu'aucune sauvegarde de
Hyphe ne copie plus depuis qu'elles sont à Tricky Quiz. Rien n'est
automatique — la sauvegarde se lance à la main, et vaut ce que vaut la
dernière fois qu'on y a pensé.

```sh
npm run sauvegarde                      # → data/sauvegardes/
npm run sauvegarde -- --vers /ailleurs
```

**Les secrets ne s'exportent pas dans le shell.** `npm run sauvegarde` et
`npm run purger` lisent eux-mêmes `.env.secrets.local` : ils ne servent qu'à
la base hébergée. Les charger dans le shell (`set -a`, puis `.`), comme le
disait ce README, laissait les identifiants de production exportés pour toute
la session — or une variable du shell l'emporte sur un fichier, et la commande
« locale » suivante, une migration ou `npm run dev`, visait la production.

Le script annonce **LOCALE** ou **DISTANTE** avant de lire. Le fichier porte la
base lue et l'instant de la sauvegarde
(`duel-<base>-AAAA-MM-JJTHH-MM-SSZ.sql`, puis `questions-<base>-…` pour la
base de questions), et n'en remplace jamais un autre :
relancer la sauvegarde après une opération ratée garde la copie d'avant.

Toute la base se lit **d'un seul lot de lecture**, donc à un seul instant : une
partie jouée pendant la sauvegarde y est entière ou absente, jamais à moitié.
Elle se lisait table après table, et pouvait garder des réponses sans leur
partie.

Il contient les `CREATE` puis un `INSERT` par ligne : il se rejoue avec
`sqlite3 nouvelle.db < fichier.sql`, et se relit à l'œil. `data/` n'est pas
versionné — la sauvegarde contient de vraies parties.

La base de questions n'est sauvegardée que si `.env.secrets.local` vise
celle de Tricky Quiz : il visait la base de Hyphe jusqu'à la bascule, et la
commande échoue en le disant plutôt que de copier la mauvaise.

La purge, elle, n'efface que les salons jamais rejoints et les parties
quittées, de plus de trente jours. Les parties terminées ne sont **jamais**
touchées : c'est l'historique du jeu, les statistiques en dépendent. Sans
`--vraiment`, le script se contente d'annoncer ce qu'il ferait.

## Contribuer

Le dépôt tourne **sans aucun secret** : le démarrage rapide ci-dessus suffit
pour développer, jouer et lancer toute la suite. Les identifiants Turso ne
servent qu'aux bases hébergées, et personne n'en a besoin pour contribuer.

On pousse **directement sur `main`**, et **tout se vérifie avant** : le hook
`pre-push` ([`.githooks/pre-push`](.githooks/pre-push)) vérifie que l'arbre de
travail est commité, puis lance l'identité des commits, le lint, les tests
unitaires, la construction — qui fait aussi le typage — et enfin **les
parcours** sur deux moteurs, dont Playwright annonce le nombre en partant.
Une douzaine de minutes, dans cet ordre pour que le rouge tombe vite, et il
refuse la poussée au premier.

**Il faut avoir lancé `npm install` au moins une fois depuis ce dépôt** : c'est
son script `prepare` qui branche le hook, et ce branchement est local à chaque
clone. `npm test` échoue s'il manque, plutôt que de laisser passer des
poussées non vérifiées en silence.

Il n'y a **plus d'intégration continue**. Elle coûtait vingt-quatre minutes de
runner privé par poussée, dont vingt-deux pour les parcours joués une fois par
moteur, et le quota du compte a lâché le 2026-09-14, un soir de sept
livraisons : le travail qui déploie n'a pas démarré, et la production est
restée une version en arrière sans que rien ne le dise. Ce qu'elle vérifiait
se vérifie maintenant en local, gratuitement et plus tôt.

**Déployer suit la poussée** : `npm run deployer`, dès que le hook a laissé
passer. Le geste reste séparé — une poussée refusée ne déploie rien, et il
arrive qu'on pousse sans vouloir servir — mais il n'attend plus. Seul le
propriétaire du compte Vercel peut le lancer, pour la raison dite plus bas.

Les conventions du projet — un test avec chaque correctif, le journal des
nouveautés, les migrations manuelles — sont dans [`AGENTS.md`](AGENTS.md), que
les assistants de code lisent aussi.

## Architecture

```
app/
  (menu)/           menu principal et écrans de configuration
  multi/[id]/       la salle d'une partie à plusieurs
  multi/match/[id]/ des Playoffs : plusieurs parties enchaînées en manches
  royale/[id]/      une Battle Royale
  solo/[id]/        une séance d'Entraînement
  statistiques/, erreurs/   ce que les parties ont donné
  api/multi/…, api/royale/… l'état d'une partie, sondé par sa salle
  *//actions.ts     server actions — seule voie d'écriture
components/        l'interface de jeu — multi/, royale/, solo/, quiz/ (commun)
lib/multi/         parties à plusieurs et Battle Royale : salle, arbitre, barème
lib/duel/          le noyau commun, sous le nom du mode d'où il vient : tirage,
                   chrono, barème, figures — et les lecteurs de l'historique
                   des duels, retirés le 4 octobre 2026
lib/solo/          l'Entraînement
lib/quiz/          notation d'une réponse, échelle de certitude
lib/db/            schéma Drizzle et migrations
proxy.ts           garde d'authentification sur toutes les routes
```

**La logique pure vit dans `lib/`** et c'est elle qui porte l'essentiel des
tests : score, format des manches, règles de la Battle Royale, tolérance
orthographique. Les composants n'en font que l'affichage.

Ce qui ne peut pas être testé purement — l'arbitrage — l'est sur une base
SQLite temporaire montée par [`lib/test-support/db.ts`](lib/test-support/db.ts) :
même client libsql qu'en production, mêmes contraintes d'intégrité, migrations
comprises. C'est ce qui couvre la notation côté serveur, les gardes de
participation et l'enchaînement des manches d'un Playoffs.

### Le déroulé d'une partie

Il n'y a **pas de websocket**. Chaque client interroge `/api/multi/[id]` une
fois par seconde, et la route fait deux choses à la suite
(`etatDePartiePourLecteur`) : `arbitrerPartie` regarde si la question
courante est réglée — tout le monde a répondu et noté sa certitude, ou la
grâce a expiré — et fait avancer la partie si oui, puis `lireEtatDePartie`
rend l'état, sans rien écrire.

`doitArbitrerMulti` réserve l'arbitrage au meneur — l'hôte, ou le premier
humain resté —, les autres ne reprenant la main que si une question reste
ouverte au-delà de sa grâce : sans quoi huit sondages referaient chaque
seconde le même travail. Le statut suit `waiting → playing → finished`, plus
`abandoned`. La Battle Royale, elle, ne sonde pas : chaque client revient à
l'échéance de la question (`/api/royale/[id]`, voir `lib/multi/resolution.ts`).

L'horloge fait autorité côté serveur. Le client n'envoie que **ce qu'il a
répondu** ; `repondreMulti` corrige lui-même la réponse et mesure lui-même
le temps écoulé.

C'était, à deux joueurs près, le déroulé du duel, d'où viennent ces règles.

### Le score

Des entiers, et rien que des entiers : un joueur doit pouvoir suivre son
propre score de tête. Toute question rapporte une base ; une bonne réponse
ajoute autant ; le plus rapide gagne un point, à condition qu'au moins deux
joueurs aient juste ; la série en ajoute jusqu'à quatre. La certitude annoncée
ajoute ou retire, et la punition croît plus vite que la récompense — se
tromper les yeux fermés efface la base entière.

Le chrono, lui, **ne ferme plus la question** : il ouvre une saignée, qui
prélève sur le score acquis un tic toutes les trois secondes, de plus en plus
cher. Tout est dans [`lib/duel/scoring.ts`](lib/duel/scoring.ts), les barèmes
en constantes commentées en tête de fichier.

La saignée, chiffrée (`saigneePour`) — le tic vaut 1 point, puis 2 à partir du
quatrième, 3 à partir du septième :

| Retard sur le chrono | 3 s | 6 s | 9 s | 12 s | 18 s | 27 s | 36 s | 45 s |
|---|---|---|---|---|---|---|---|---|
| Coût cumulé | −1 | −2 | −3 | −5 | −9 | −18 | −30 | −45 |

- Elle court tant que la réponse **et** la certitude ne sont pas posées : c'est
  la certitude qui engage, et qui arrête le compteur.
- On peut encore choisir une réponse pendant qu'elle court, jusqu'à la fin de
  la grâce (`DUEL_STAKE_GRACE_SECONDS`, 45 s) — même règle en Multijoueur
  et à l'Entraînement (`propositionRecevable` dans
  [`lib/duel/chrono.ts`](lib/duel/chrono.ts)).
- Elle ne prend que ce qui existe : le score ne descend jamais sous zéro.
- La grâce écoulée, la question se ferme, comptée sans réponse : pas de base,
  série brisée, et la saignée des 45 s entières.
- La Battle Royale n'a ni certitude ni saignée : elle ferme au chrono — avec
  un dixième de seconde de tolérance pour le trajet de la réponse —, et une
  réponse manquée coûte une vie.

## Base de données

Deux schémas Drizzle, un par base de Tricky Quiz, et des migrations qui
s'appliquent **à la main** avant de déployer (voir AGENTS.md) :

| Base | Schéma | Générer | Appliquer |
|---|---|---|---|
| Jeu | [`lib/db/duel-schema.ts`](lib/db/duel-schema.ts) | `npm run db:generate` | `lib/db/migrate-duel.ts` |
| Questions | [`lib/db/schema.ts`](lib/db/schema.ts) | `npx drizzle-kit generate --config drizzle.contenu.config.ts` | `lib/db/migrate.ts` |

### Trois bases, un propriétaire chacune

| Base | Tables | Régime |
|---|---|---|
| Jeu | celles de [`lib/db/duel-schema.ts`](lib/db/duel-schema.ts) : `duel_*`, `partie*`, `solo_*`, `app_error`, `question_signalement`, `question_retouche`, `tentative`… | à Tricky Quiz seul ; personne d'autre ne la lit — elle portera les comptes des joueurs |
| Questions (`tricky-quiz-questions`) | `quiz_question`, `document`, `document_type`, `entity_type` | à Tricky Quiz depuis le 23 novembre 2026 ; Hyphe doit pouvoir la lire, en lecture seule |
| Hyphe | ses articles, ses cours, sa base de connaissance | à Hyphe ; Tricky Quiz n'y lit ni n'y écrit plus rien |

Les questions sont dans une base à part, et non dans la base de jeu, parce
qu'un jeton Turso vaut pour une base entière : un jeton de lecture donné à
Hyphe sur la base de jeu lui ouvrirait aussi les comptes des joueurs. Le
pourquoi et la bascule :
[`docs/superpowers/specs/2026-11-20-transfert-du-corpus-design.md`](docs/superpowers/specs/2026-11-20-transfert-du-corpus-design.md).

**Aucune jointure ne traverse deux bases**, et aucune clé étrangère : deux
connexions suffisent — voir `getDb()` et `getDuelDb()` dans
[`lib/db/client.ts`](lib/db/client.ts). Chaque base a sa propre table
`__drizzle_migrations` : quand les deux dépôts écrivaient dans la même, une
migration de Hyphe pouvait faire **sauter en silence** une migration de Tricky
Quiz, Drizzle n'appliquant que ce qui suit la dernière connue.

**Les nouvelles questions naissent dans Hyphe**, qui les vérifie et leur donne
leur niveau, et arrivent par une sauvegarde de Hyphe :
`scripts/importer-questions.ts --ajouter` n'écrit que celles qui manquent, et
ne touche jamais à une question déjà là — les retouches faites ici restent
prioritaires.

## Déploiement (Vercel)

Aucune configuration particulière : le projet se déploie tel quel. Renseigner
les quatre variables d'environnement dans les réglages du projet. Elles sont
lues au premier accès puis mémorisées pour la durée de vie de l'instance, donc
**les modifier demande un redéploiement** pour être prise en compte.

### Qui peut déclencher un déploiement

Vercel refuse de déployer un commit **dont l'auteur n'est pas membre de
l'équipe**, et l'offre gratuite n'admet aucun membre en dehors du
propriétaire. Une poussée de l'autre personne rend « Deployment was blocked »,
et la production reste sur le commit précédent — sans que git ni le jeu ne
signalent quoi que ce soit.

Un crochet de déploiement ne suffit pas : il crée bien un déploiement, mais
Vercel regarde ensuite l'auteur du commit en tête de branche et le bloque
pareil. Vérifié le 2026-09-11 : « Vercel a répondu 201 », puis deux secondes
plus tard « Deployment was blocked ».

**Le déploiement se demande donc à la main, par le propriétaire du compte :**

```bash
npm run deployer
```

C'est `vercel deploy --prod --yes` : la commande téléverse le dossier et
laisse Vercel construire. La première fois, `npx vercel login` ouvre la
session ; elle est ensuite gardée sur le poste, et rien ne circule dans le
dépôt.

**Le commit de tête compte quand même.** On l'a cru sans auteur à refuser, et
c'est faux : la commande joint les métadonnées git du dossier, et Vercel
bloque un auteur de tête qu'il ne relie pas au compte. Le 19 septembre, un
`git pull` qui ramenait un commit de Tony a laissé « Building… » tourner une
heure, sans une ligne d'erreur ailleurs que sur le tableau de bord.

**`npm run deployer` vérifie donc d'abord** (le script `predeployer`,
[`scripts/verifier-deploiement.ts`](scripts/verifier-deploiement.ts)) que le
dossier est exactement `origin/main` — rien de non commité, rien de non poussé,
rien de non tiré —, que le commit de tête est signé de Pierre, et que la base
de jeu de production a reçu toutes les migrations du dépôt (il charge
`.env.secrets.local` pour la lire, sans rien y écrire). Sinon il refuse avant
que Vercel ne reçoive quoi que ce soit, et dit quoi faire — le 4 octobre, la
0.53.1 tournait sans sa migration 0013, et toute page de partie tombait.
`npm run deployer --ignore-scripts` passe outre : c'est un choix qu'on assume
et qu'on dit.

**Conséquence à connaître :** une poussée de l'autre personne ne part pas en
production toute seule. Elle attend que le propriétaire du compte déploie, et
rien ne le signale — ça se dit.

La recette documentée par Vercel — `pull`, `build`, `deploy --prebuilt` —
construit sur le poste, ce qui serait plus rapide, mais son `pull` lit les
réglages du projet et réclame un jeton portant sur l'équipe entière. On
téléverse donc les sources, ce qui ne demande rien de plus que le droit de
déployer.

Le déploiement automatique de Vercel est **coupé sur `main`**, par
[`vercel.json`](vercel.json) : sans cela chaque poussée déploierait tout de
suite, sans attendre quoi que ce soit. C'est par cette porte que du code rouge
est parti en production le 2026-09-07.

**Le jour où plus rien ne se déploie**, c'est le premier endroit à regarder :
remettre `true` dans ce fichier rend la main à Vercel le temps de comprendre.

Une ligne rouge restera de toute façon dans la liste des déploiements à chaque
poussée de qui n'est pas membre : Vercel tente, et refuse, avant même de lire
le dépôt. Elle est sans effet — seul le déploiement demandé à la main compte —
mais elle envoie un courriel, que ses réglages de notification permettent de
taire.

Deux points propres à Next 16, à ne pas confondre avec les versions
antérieures :

- Le middleware s'appelle [`proxy.ts`](proxy.ts) et exporte `proxy`, pas
  `middleware`. Il tourne déjà sur le runtime Node, ce qui permet à
  `verifySessionToken` d'utiliser `node:crypto` directement — y déclarer un
  `runtime` lèverait une erreur.
- Les fichiers de `public/audio/` sont lus au runtime par
  `/api/musique` (`readdir`). Le file tracing de Next les embarque bien
  dans la fonction serverless, mais ils en alourdissent le bundle à mesure
  que la playlist grandit.

## Limites connues

- **Sondage à 1 s.** Chaque joueur d'une partie à plusieurs envoie une
  requête par seconde pendant toute la partie, chacune déclenchant quelques
  lectures Turso. Tenable à huit, à revoir avant toute montée en charge ; la
  Battle Royale, elle, ne revient qu'à l'échéance de chaque question.
- **`collectQuestionIdsWithTypes` charge le pool entier en mémoire** à chaque
  création de partie, pour en tirer les questions. Il n'en lit plus que
  l'identifiant, le mode et les types — trois colonnes au lieu de treize — mais
  c'est toujours une ligne par question du corpus.
- **Pas d'inscription ni de récupération de mot de passe** : le roster est une
  variable d'environnement.
