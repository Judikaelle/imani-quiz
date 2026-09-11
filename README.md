# Tricky Quiz

Un quiz en duel, à deux joueurs, en temps réel : chacun répond à la même
question sur son écran, mise sur sa propre certitude, et la manche se termine
par un « projecteur » commun qui rejoue les questions une à une.

Extrait de **Hyphe**, une application sœur avec laquelle il partage encore sa
base de données et son schéma (voir [Couplage à Hyphe](#couplage-à-hyphe)).

Le contenu de [`IDEES-QUIZZ.MD`](IDEES-QUIZZ.MD) est la feuille de route de la
phase gameplay — rien de tout cela n'est implémenté.

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, React 19) |
| Base | SQLite / [Turso](https://turso.tech) via `@libsql/client` + Drizzle ORM |
| Style | Tailwind CSS 4 |
| Tests | `node:test` via `tsx` — logique pure, plus le moteur de duel sur une base SQLite jetable |
| Hébergement | Vercel |

Node ≥ 20.9 requis par Next 16.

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
fenêtre en navigation privée pour jouer contre soi-même, ou choisir
l'adversaire « bot ».

Les questions viennent alors de [`lib/duel/demo-questions.ts`](lib/duel/demo-questions.ts),
écrites en dur — la table `quiz_question` vide n'a aucune importance.

## Variables d'environnement

Aucune n'a de valeur par défaut ; l'app lève une erreur explicite au premier
accès si elle manque. Voir [`.env.example`](.env.example) pour le détail.

| Variable | Rôle |
|---|---|
| `TURSO_DATABASE_URL` | Base de **contenu** (questions, documents) — lue seulement. |
| `TURSO_AUTH_TOKEN` | Jeton Turso du contenu. Vide pour un fichier local. |
| `TURSO_DUEL_DATABASE_URL` | Base de **jeu** (duel_*), écrite et migrée par Tricky Quiz. Vide = repli sur la base de contenu. |
| `TURSO_DUEL_AUTH_TOKEN` | Jeton Turso du jeu. À défaut, celui du contenu est réutilisé. |
| `AUTH_SECRET` | Clé HMAC signant le cookie de session. La changer déconnecte tout le monde. |
| `AUTH_USERS` | Roster fixe en JSON — il n'y a pas d'inscription. |

## Scripts

```sh
npm run dev          # serveur de développement
npm run build        # build de production
npm start            # sert le build
npm run lint         # eslint
npm test             # suite node:test (lib/ et app/)
npm run db:generate       # génère une migration de la base de jeu
npm run db:migrate        # applique les migrations de la base de jeu
npm run db:migrate:content # bootstrap d'une base de contenu locale seulement
npm run e2e          # parcours de bout en bout (Chromium et Firefox)
npm run sauvegarde   # exporte la base de jeu en SQL rejouable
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
partagés : deux `npm run e2e` lancés côte à côte mélangent leurs duels et
rapportent des échecs qui n'existent pas. À l'intérieur d'une exécution, en
revanche, trois travailleurs se partagent les fichiers — c'est prévu, et
mesuré.

### Sauvegarder la base de jeu

Turso ne garde pas d'historique sur l'offre gratuite : une base perdue, ce sont
toutes les parties, toutes les statistiques et tout le journal des erreurs.
Rien n'est automatique — la sauvegarde se lance à la main, et vaut ce que vaut
la dernière fois qu'on y a pensé.

```sh
set -a; . ./.env.secrets.local; set +a
npm run sauvegarde              # → data/sauvegardes/duel-AAAA-MM-JJ.sql
npm run sauvegarde -- --vers /ailleurs
```

Le fichier contient les `CREATE` puis un `INSERT` par ligne : il se rejoue avec
`sqlite3 nouvelle.db < fichier.sql`, et se relit à l'œil. `data/` n'est pas
versionné — la sauvegarde contient de vraies parties.

La purge, elle, n'efface que les salons jamais rejoints et les parties
quittées, de plus de trente jours. Les parties terminées ne sont **jamais**
touchées : c'est l'historique du jeu, les statistiques en dépendent. Sans
`--vraiment`, le script se contente d'annoncer ce qu'il ferait.

## Contribuer

Le dépôt tourne **sans aucun secret** : le démarrage rapide ci-dessus suffit
pour développer, jouer et lancer toute la suite. Les identifiants Turso ne
servent qu'aux bases hébergées, et personne n'en a besoin pour contribuer.

On pousse **directement sur `main`**, et Vercel déploie en production dans la
foulée — sans attendre l'intégration continue. Le garde-fou est donc avant la
poussée : un hook `pre-push` ([`.githooks/pre-push`](.githooks/pre-push)) lance
le lint, les tests unitaires et la construction, et refuse la poussée au
premier rouge. Une dizaine de secondes.

**Il faut avoir lancé `npm install` au moins une fois depuis ce dépôt** : c'est
son script `prepare` qui branche le hook, et ce branchement est local à chaque
clone. `npm test` échoue s'il manque, plutôt que de laisser passer des
poussées non vérifiées en silence.

Les **36 parcours** de bout en bout n'y sont pas : cinq minutes et demie et
deux navigateurs, trop pour être payées à chaque poussée. Ils tournent en
intégration continue après la poussée
([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) — donc un défaut de
jeu se voit un quart d'heure plus tard, alors qu'il est déjà déployé.
**Inutile de les rejouer avant de pousser** : c'est la CI qui les joue, et elle
seule décide de ce qui part en production. Ils servent ici de moyen de mise au
point pendant qu'on travaille — un fichier, un moteur, pas la suite entière.

Les conventions du projet — un test avec chaque correctif, le journal des
nouveautés, les migrations manuelles — sont dans [`AGENTS.md`](AGENTS.md), que
les assistants de code lisent aussi.

## Architecture

```
app/
  (menu)/          menu principal et écrans de configuration
  duel/[id]/       la salle de duel
  duel/match/[id]/ un Best of 3/5/7 (plusieurs duels enchaînés)
  api/duel/…       état du duel, interrogé une fois par seconde
  *//actions.ts    server actions — seule voie d'écriture
components/quiz/   l'interface de jeu, dont reveal/ pour le projecteur final
lib/duel/          moteur : tirage, arbitrage, score, script du reveal
lib/quiz/          notation d'une réponse, échelle de certitude
lib/db/            schéma Drizzle et migrations
proxy.ts           garde d'authentification sur toutes les routes
```

**La logique pure vit dans `lib/`** et c'est elle qui porte l'essentiel des
428 tests : score, format des manches, script du reveal, tolérance
orthographique. Les composants n'en font que l'affichage.

Ce qui ne peut pas être testé purement — l'arbitrage — l'est sur une base
SQLite temporaire montée par [`lib/test-support/db.ts`](lib/test-support/db.ts) :
même client libsql qu'en production, mêmes contraintes d'intégrité, migrations
comprises. C'est ce qui couvre la notation côté serveur, les gardes de
participation et l'enchaînement des manches d'un Playoffs.

### Le déroulé d'un duel

Il n'y a **pas de websocket**. Chaque client interroge `/api/duel/[id]` une
fois par seconde, et c'est cette lecture qui fait aussi office d'arbitre :
`getDuelState` vérifie au passage si la question courante est réglée — les
deux joueurs ont répondu et misé, ou le chrono a expiré — et fait avancer la
partie si oui. Le statut suit `waiting → playing → finished`, plus
`abandoned`.

L'horloge fait autorité côté serveur. Le client n'envoie que **ce qu'il a
répondu** ; `submitDuelAnswer` corrige lui-même la réponse et mesure lui-même
le temps écoulé.

### Le score

Une bonne réponse vaut une base fixe, plus un bonus proportionnel au temps
restant, le tout multiplié par la série en cours et par la certitude
annoncée. Une mauvaise réponse fait redescendre la série d'un cran ; deux
d'affilée la brisent. Tout est dans [`lib/duel/scoring.ts`](lib/duel/scoring.ts),
les barèmes en constantes commentées en tête de fichier.

## Base de données

Le schéma est piloté par Drizzle depuis [`lib/db/schema.ts`](lib/db/schema.ts) :
modifier le schéma, `npm run db:generate`, committer la migration produite,
`npm run db:migrate`.

### Deux bases, séparées par le droit d'écriture

Le partage ne suit pas l'emplacement des données mais **qui a le droit
d'écrire** :

| Base | Tables | Régime |
|---|---|---|
| Jeu | `duel_session`, `duel_answer`, `duel_match` | écrite et migrée par Tricky Quiz seul |
| Contenu | `quiz_question`, `document`, `document_type`, `entity_type` | appartient à Hyphe — lue seulement, jamais migrée d'ici |

Ce découpage est possible parce qu'**aucune jointure ne traverse les deux
domaines** (les trois du code partent toutes de `quiz_question`) et qu'aucune
clé étrangère n'en sort : `duel_session → duel_match`, `duel_answer →
duel_session`, rien d'autre. Deux connexions suffisent donc, sans réécrire une
requête — voir `getDb()` et `getDuelDb()` dans
[`lib/db/client.ts`](lib/db/client.ts).

Il règle au passage un piège : les deux dépôts écrivaient dans la même table
`__drizzle_migrations`, et Drizzle n'applique que les migrations postérieures
à la dernière connue. Une migration de Hyphe pouvait donc faire **sauter en
silence** une migration de Tricky Quiz. Chacun a désormais la sienne.

Les questions restent partagées, avec une source de vérité unique : Hyphe, là
où elles sont rédigées. Le couplage qui subsiste est celui de la forme de
`quiz_question`, atténué par le fait que Tricky Quiz n'en sélectionne que les
colonnes dont il a besoin.

`lib/db/schema.ts` décrit encore les deux domaines ;
[`lib/db/duel-schema.ts`](lib/db/duel-schema.ts) en isole ce que Tricky Quiz
possède, et c'est lui seul que drizzle-kit lit pour produire les migrations de
la base de jeu.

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

La CI construit donc elle-même et téléverse le résultat avec un jeton (travail
`deployer` dans [`ci.yml`](.github/workflows/ci.yml)). Il n'y a alors plus de
commit à attribuer, donc plus d'auteur à refuser — et le déploiement attend le
lint, les tests et les parcours, ce que l'intégration Git ne faisait pas.

Un seul geste, par le propriétaire du compte : créer un jeton dans Vercel
(Account Settings → Tokens, ou <https://vercel.com/account/tokens> — la page
est celle du **compte personnel**, pas celle de l'équipe ni du projet) et le
coller dans un secret GitHub nommé **`VERCEL_TOKEN`** (Settings → Secrets and
variables → Actions). Les identifiants du projet, eux, sont écrits en clair
dans le workflow : ils ne désignent qu'un projet et ne servent à rien sans le
jeton.

**Portée du jeton : ce projet, et lui seul.** Une CI n'a aucune raison de
pouvoir toucher aux autres projets du compte. C'est ce qui écarte la recette
documentée par Vercel — `pull`, `build`, `deploy --prebuilt`, qui construit
sur le runner mais dont le `pull` lit les réglages du projet et réclame un
jeton portant sur l'équipe entière. Le workflow téléverse donc les sources et
laisse Vercel construire, ce qui ne demande rien de plus que le droit de
déployer.

Sans ce secret le travail ne fait rien et l'annonce dans le journal de la CI —
mieux vaut un déploiement manquant et visible qu'une intégration rouge pour un
réglage.

Le déploiement automatique de Vercel est **coupé sur `main`**, par
[`vercel.json`](vercel.json) : sans cela chaque poussée déploierait deux fois,
dont une immédiatement, sans attendre les tests. C'est par cette porte que du
code rouge est parti en production le 2026-09-07.

**Le jour où plus rien ne se déploie**, c'est le premier endroit à regarder :
remettre `true` dans ce fichier rend la main à Vercel le temps de comprendre.

Une ligne rouge restera de toute façon dans la liste des déploiements à chaque
poussée de qui n'est pas membre : Vercel tente, et refuse, avant même de lire
le dépôt. Elle est sans effet — seul le déploiement de la CI compte — mais
elle envoie un courriel, que ses réglages de notification permettent de taire.

## Architecture

```
app/
  (menu)/          menu principal et écrans de configuration
  duel/[id]/       la salle de duel
  duel/match/[id]/ un Best of 3/5/7 (plusieurs duels enchaînés)
  api/duel/…       état du duel, interrogé une fois par seconde
  *//actions.ts    server actions — seule voie d'écriture
components/quiz/   l'interface de jeu, dont reveal/ pour le projecteur final
lib/duel/          moteur : tirage, arbitrage, score, script du reveal
lib/quiz/          notation d'une réponse, échelle de certitude
lib/db/            schéma Drizzle et migrations
proxy.ts           garde d'authentification sur toutes les routes
```

**La logique pure vit dans `lib/`** et c'est elle qui porte l'essentiel des
428 tests : score, format des manches, script du reveal, tolérance
orthographique. Les composants n'en font que l'affichage.

Ce qui ne peut pas être testé purement — l'arbitrage — l'est sur une base
SQLite temporaire montée par [`lib/test-support/db.ts`](lib/test-support/db.ts) :
même client libsql qu'en production, mêmes contraintes d'intégrité, migrations
comprises. C'est ce qui couvre la notation côté serveur, les gardes de
participation et l'enchaînement des manches d'un Playoffs.

### Le déroulé d'un duel

Il n'y a **pas de websocket**. Chaque client interroge `/api/duel/[id]` une
fois par seconde, et c'est cette lecture qui fait aussi office d'arbitre :
`getDuelState` vérifie au passage si la question courante est réglée — les
deux joueurs ont répondu et misé, ou le chrono a expiré — et fait avancer la
partie si oui. Le statut suit `waiting → playing → finished`, plus
`abandoned`.

L'horloge fait autorité côté serveur. Le client n'envoie que **ce qu'il a
répondu** ; `submitDuelAnswer` corrige lui-même la réponse et mesure lui-même
le temps écoulé.

### Le score

Une bonne réponse vaut une base fixe, plus un bonus proportionnel au temps
restant, le tout multiplié par la série en cours et par la certitude
annoncée. Une mauvaise réponse fait redescendre la série d'un cran ; deux
d'affilée la brisent. Tout est dans [`lib/duel/scoring.ts`](lib/duel/scoring.ts),
les barèmes en constantes commentées en tête de fichier.

## Base de données

Le schéma est piloté par Drizzle depuis [`lib/db/schema.ts`](lib/db/schema.ts) :
modifier le schéma, `npm run db:generate`, committer la migration produite,
`npm run db:migrate`.

### Deux bases, séparées par le droit d'écriture

Le partage ne suit pas l'emplacement des données mais **qui a le droit
d'écrire** :

| Base | Tables | Régime |
|---|---|---|
| Jeu | `duel_session`, `duel_answer`, `duel_match` | écrite et migrée par Tricky Quiz seul |
| Contenu | `quiz_question`, `document`, `document_type`, `entity_type` | appartient à Hyphe — lue seulement, jamais migrée d'ici |

Ce découpage est possible parce qu'**aucune jointure ne traverse les deux
domaines** (les trois du code partent toutes de `quiz_question`) et qu'aucune
clé étrangère n'en sort : `duel_session → duel_match`, `duel_answer →
duel_session`, rien d'autre. Deux connexions suffisent donc, sans réécrire une
requête — voir `getDb()` et `getDuelDb()` dans
[`lib/db/client.ts`](lib/db/client.ts).

Il règle au passage un piège : les deux dépôts écrivaient dans la même table
`__drizzle_migrations`, et Drizzle n'applique que les migrations postérieures
à la dernière connue. Une migration de Hyphe pouvait donc faire **sauter en
silence** une migration de Tricky Quiz. Chacun a désormais la sienne.

Les questions restent partagées, avec une source de vérité unique : Hyphe, là
où elles sont rédigées. Le couplage qui subsiste est celui de la forme de
`quiz_question`, atténué par le fait que Tricky Quiz n'en sélectionne que les
colonnes dont il a besoin.

`lib/db/schema.ts` décrit encore les deux domaines ;
[`lib/db/duel-schema.ts`](lib/db/duel-schema.ts) en isole ce que Tricky Quiz
possède, et c'est lui seul que drizzle-kit lit pour produire les migrations de
la base de jeu.

## Déploiement (Vercel)

Aucune configuration particulière : le projet se déploie tel quel. Renseigner
les quatre variables d'environnement dans les réglages du projet. Elles sont
lues au premier accès puis mémorisées pour la durée de vie de l'instance, donc
**les modifier demande un redéploiement** pour être prise en compte.

### Qui peut déclencher un déploiement

Vercel déploie sur poussée, mais **seulement pour le propriétaire du compte**.
Une poussée de l'autre personne du dépôt est refusée — « Deployment was
blocked » — et la production reste sur le commit précédent sans que git n'ait
rien signalé. Son travail ne part alors qu'à la poussée suivante, faite par
quelqu'un d'autre.

Le contournement est un **crochet de déploiement**, appelé par l'intégration
continue une fois tout vert (travail `deployer` dans
[`ci.yml`](.github/workflows/ci.yml)). Il n'a pas d'auteur : il déclenche sous
le compte qui l'a créé, quelle que soit la personne qui pousse — et il attend
les tests, ce que le déploiement automatique de Vercel ne fait pas.

Deux gestes, une fois pour toutes, par le propriétaire du compte :

1. Vercel → le projet → Settings → Git → **Deploy Hooks** : en créer un sur la
   branche `main`, et copier l'URL.
2. GitHub → le dépôt → Settings → Secrets and variables → Actions : la coller
   dans un secret nommé **`VERCEL_DEPLOY_HOOK`**.

Sans ce secret le travail ne fait rien et l'annonce dans le journal de la CI —
mieux vaut un déploiement manquant et visible qu'une intégration rouge pour un
réglage.

Le déploiement automatique de Vercel est **coupé sur `main`**, par
[`vercel.json`](vercel.json) : sans cela chaque poussée déploierait deux fois,
dont une immédiatement, sans attendre les tests. C'est par cette porte que du
code rouge est parti en production le 2026-09-07. Les crochets, eux, ne
dépendent pas de l'intégration Git et continuent de fonctionner.

**Le jour où plus rien ne se déploie**, c'est le premier endroit à regarder :
remettre `true` dans ce fichier rend la main à Vercel le temps de comprendre.

Deux points propres à Next 16, à ne pas confondre avec les versions
antérieures :

- Le middleware s'appelle [`proxy.ts`](proxy.ts) et exporte `proxy`, pas
  `middleware`. Il tourne déjà sur le runtime Node, ce qui permet à
  `verifySessionToken` d'utiliser `node:crypto` directement — y déclarer un
  `runtime` lèverait une erreur.
- Les fichiers de `public/audio/` sont lus au runtime par
  `/api/duel/tracks` (`readdir`). Le file tracing de Next les embarque bien
  dans la fonction serverless, mais ils en alourdissent le bundle à mesure
  que la playlist grandit.

## Limites connues

- **Sondage à 1 s.** Deux joueurs consomment ~2 requêtes/s pendant toute la
  partie, chacune déclenchant plusieurs lectures Turso. Tenable à deux, à
  revoir avant toute montée en charge.
- **`collectQuestionsWithTypes` charge le pool entier en mémoire** à chaque
  création de duel, pour en tirer les questions.
- **Pas d'inscription ni de récupération de mot de passe** : le roster est une
  variable d'environnement.
