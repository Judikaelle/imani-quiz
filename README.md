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
npm run db:migrate   # applique les 33 migrations au fichier SQLite local
npm run dev          # http://localhost:3000
```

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
| `TURSO_DATABASE_URL` | Base unique, arbitre de tous les duels. `file:./...` en local. |
| `TURSO_AUTH_TOKEN` | Jeton Turso. Vide pour un fichier local. |
| `AUTH_SECRET` | Clé HMAC signant le cookie de session. La changer déconnecte tout le monde. |
| `AUTH_USERS` | Roster fixe en JSON — il n'y a pas d'inscription. |

## Scripts

```sh
npm run dev          # serveur de développement
npm run build        # build de production
npm start            # sert le build
npm run lint         # eslint
npm test             # suite node:test (lib/ et app/)
npm run db:generate  # génère une migration depuis lib/db/schema.ts
npm run db:migrate   # applique les migrations en attente
```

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
134 tests : score, format des manches, script du reveal, tolérance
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

### Couplage à Hyphe

`lib/db/schema.ts` est une copie mot pour mot de celui de Hyphe, tenue à jour
à la main, et la base de production est **la même que celle de Hyphe**. Les
tables `duel_*` sont propres à ce dépôt ; `quiz_question` et `document`
appartiennent à Hyphe et fournissent le pool de questions réel. La plupart des
33 migrations ne concernent pas ce projet.

C'est la dette structurelle principale du dépôt.

## Déploiement (Vercel)

Aucune configuration particulière : le projet se déploie tel quel. Renseigner
les quatre variables d'environnement dans les réglages du projet. Elles sont
lues au premier accès puis mémorisées pour la durée de vie de l'instance, donc
les modifier demande un redéploiement pour être prise en compte.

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
