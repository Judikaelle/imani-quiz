<p align="center">
  <a href="https://imaniquiz.co"><img src="docs/readme/banner.png" alt="Imani Quiz — the multiplayer quiz where you bet on your confidence" width="100%"></a>
</p>

<p align="center">
  <a href="https://imaniquiz.co"><img src="https://img.shields.io/badge/%E2%96%B6%20Play%20now-imaniquiz.co-ffc63d?style=for-the-badge&labelColor=1a0e2e" alt="Play now at imaniquiz.co"></a>
  <img src="https://img.shields.io/badge/languages-FR%20%C2%B7%20EN-ff5fa8?style=for-the-badge&labelColor=1a0e2e" alt="Languages: French and English">
  <img src="https://img.shields.io/badge/Next.js-16-1fb8de?style=for-the-badge&labelColor=1a0e2e" alt="Next.js 16">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-a46bff?style=for-the-badge&labelColor=1a0e2e" alt="MIT license"></a>
</p>

# Imani Quiz

A real-time quiz for several players: everyone answers the same question on
their own screen, bets on how sure they are, and the game ends with a shared
"spotlight" that replays the questions one by one.

<table>
  <tr>
    <td width="50%"><img src="docs/readme/home.png" alt="The Imani Quiz home page: the three ways to play, and a question to try right away"></td>
    <td width="50%"><img src="docs/readme/question.png" alt="A question page: four answers and a button to reveal the right one"></td>
  </tr>
  <tr>
    <td align="center"><sub>Try a question right on the home page</sub></td>
    <td align="center"><sub>Every question has its own page</sub></td>
  </tr>
</table>

| | Mode | |
|---|---|---|
| 🎉 | **Multiplayer** | 2 to 8 around a table, bots included — a quick game, or Playoffs in BO3, BO5 or BO7 |
| 👑 | **Battle Royale** | Up to 50 at the same table; every mistake costs a life, the last one standing wins |
| 🎯 | **Practice** | Solo, at your own pace, to go back over the questions you missed |

Three doors on the menu: **Multiplayer** (up to eight, bots included, as a
quick game or as Playoffs played in rounds), **Battle Royale** (up to
fifty, one life lost per mistake) and **Practice**, played alone and corrected
as you go. The two-player **duel**, where the game started, was retired on
4 October 2026: two people now play together in Multiplayer, and duels already
played still count in the Statistics.

Spun off from **Hyphe**, a sister application. The general-knowledge questions
were born there; since 23 November 2026 they belong to Imani Quiz, in a
database of its own (see [Three databases](#three-databases-one-owner-each)).

Technical names in the repository (the npm package, the Vercel project, the
Turso databases, some hostnames) still say `tricky-quiz`, the game's former
name.

## 🧰 Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, React 19) |
| Database | SQLite / [Turso](https://turso.tech) via `@libsql/client` + Drizzle ORM |
| Styling | Tailwind CSS 4 |
| Tests | `node:test` via `tsx` — pure logic, plus the game engine on a throwaway SQLite database |
| Hosting | Vercel |

Node 24, like production: `package.json` declares it (`engines`), and `.nvmrc`
hands it to nvm or fnm. Vercel reads that field before its own setting —
changing it changes the version served.

## 🚀 Quick start

The app runs **entirely locally**, without access to the shared Turso
database, thanks to the demo account and its built-in question pool.

```sh
npm install

# npm 11 blocks postinstall scripts by default; without this the esbuild
# binaries are missing and `npm test` / `npm run db:migrate` fail.
npm install-scripts approve esbuild unrs-resolver

cp .env.example .env.local
```

Generate a session key (a `.env` file does no command substitution: you have
to paste the result):

```sh
node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))'
```

In `.env.local`:

```sh
TURSO_DATABASE_URL=file:./data/tricky-quiz.db
TURSO_AUTH_TOKEN=
AUTH_SECRET=<the key generated above>
```

Create a `demo` account — the script asks for the password at a hidden prompt
and prints only the hash, to be copied into `AUTH_USERS`:

```sh
npx tsx scripts/hash-password.ts demo
```

Then:

```sh
mkdir -p data        # not versioned: without the folder, libsql refuses to open
npm run db:migrate   # creates the game tables in the local SQLite file
npm run dev          # http://localhost:3000
```

With `TURSO_DUEL_DATABASE_URL` left empty, game and content share the file —
the migration lands in the same place as the application.

Sign in with `demo` and the chosen password. Signing in asks for a
nickname: it tells apart two testers who share the same login (see
[`lib/auth/demo.ts`](lib/auth/demo.ts)). Open the second window in a private
browsing session to play against yourself, or seat bots at the Multiplayer
table.

The questions then come from [`lib/duel/demo-questions.ts`](lib/duel/demo-questions.ts),
hard-coded — the empty `quiz_question` table doesn't matter.

## 🔑 Environment variables

None has a default value; the app throws an explicit error on first access if
one is missing. See [`.env.example`](.env.example) for details.

| Variable | Role |
|---|---|
| `TURSO_DATABASE_URL` | The **questions** database (questions, documents, themes), owned by Imani Quiz, migrated by hand. The game writes to it only the edits made in Debug › Corpus, logged in the game database (`question_retouche`), and the new questions it imports. |
| `TURSO_AUTH_TOKEN` | Turso token for the questions, with write access. Empty for a local file. |
| `TURSO_DUEL_DATABASE_URL` | The **game** database (duel_*), written and migrated by Imani Quiz. Empty = falls back to the content database if that is a local file; refused otherwise. |
| `TURSO_DUEL_AUTH_TOKEN` | Turso token for the game. If absent, the content token is reused. |
| `AUTH_SECRET` | HMAC key signing the session cookie. Changing it signs everyone out. |
| `AUTH_USERS` | Fixed roster as JSON — there is no sign-up. Removing an account cuts its sessions; bumping its optional `version` field cuts them too, and only that account's. |

## 📜 Scripts

```sh
npm run dev          # development server
npm run build        # production build
npm start            # serves the build
npm run lint         # eslint
npm test             # node:test suite (lib/ and app/)
npm run db:generate       # generates a migration for the game database
npm run db:migrate        # applies the game database migrations
npm run db:migrate:content # applies the questions database migrations
npm run e2e          # end-to-end tests (Chromium and Firefox)
npm run sauvegarde   # exports the game database and the questions database as replayable SQL
npm run purger       # deletes rooms and abandoned games older than 30 days
```

### Running the end-to-end tests

They need no credentials: accounts, secret and databases are in
[`e2e/env.ts`](e2e/env.ts), versioned and holding no real values. Two setup
steps, once and for all:

```sh
npx playwright install chromium firefox
mkdir -p data && npm run e2e:migrer   # two throwaway databases in data/
npm run e2e                            # ~5 min 30 s, both engines, 3 workers
npm run e2e -- e2e/solo.spec.ts --project=chromium   # a single test file
```

**One run at a time.** Port 3210 and the test databases are shared: two
`npm run e2e` started side by side mix up their games and report failures
that don't exist. Within a single run, on the other hand, three workers share
the files — that is intended, and measured.

### Backing up both databases

A lost database means every game, every statistic and the whole error log —
or every question, which no Hyphe backup copies anymore now that they belong
to Imani Quiz. Nothing is automatic — the backup is started by hand, and is
only as good as the last time someone thought of it.

```sh
npm run sauvegarde                      # → data/sauvegardes/
npm run sauvegarde -- --vers /ailleurs
```

**Secrets are not exported into the shell.** `npm run sauvegarde` and
`npm run purger` read `.env.secrets.local` themselves: they only serve the
hosted database. Loading them into the shell (`set -a`, then `.`), as this
README used to say, left the production credentials exported for the whole
session — and a shell variable wins over a file, so the next "local" command,
a migration or `npm run dev`, targeted production.

The script announces **LOCALE** (local) or **DISTANTE** (remote) before
reading. The file name carries the database read and the moment of the backup
(`duel-<base>-AAAA-MM-JJTHH-MM-SSZ.sql`, `AAAA-MM-JJ` being YYYY-MM-DD, then
`questions-<base>-…` for the questions database), and never replaces another
one: running the backup again after a failed operation keeps the earlier copy.

The whole database is read **in a single read batch**, so at a single instant:
a game played during the backup is in it whole or absent, never half. It used
to be read table by table, and could keep answers without their game.

The file contains the `CREATE` statements then one `INSERT` per row: it can
be replayed with `sqlite3 nouvelle.db < fichier.sql`, and read by eye. `data/`
is not versioned — the backup contains real games.

The questions database is only backed up if `.env.secrets.local` targets
Imani Quiz's own: it targeted Hyphe's database until the switchover, and the
command fails saying so rather than copying the wrong one.

The purge, for its part, only deletes rooms nobody ever joined and games that
were left, older than thirty days. Finished games are **never** touched: they
are the game's history, and the statistics depend on them. Without
`--vraiment` ("for real"), the script only announces what it would do.


## 🇫🇷 Reading the code

The code is written in French — identifiers, file names and comments — like
the two people who write it; framework names stay in English. The game itself
speaks French and English, and this README is in English. A few words go a
long way:

| French | English | Where you meet it |
|---|---|---|
| `partie` | game, match | everywhere |
| `manche` | round | Playoffs, `lib/multi/` |
| `question au projecteur` | spotlight question | the end-of-game replay, `lib/multi/arene.ts` |
| `mise`, `confiance`, `certitude` | bet, confidence | the confidence bet on each answer |
| `joueur`, `invité` | player, guest | `lib/auth/` |
| `pseudo` | nickname | the only thing a guest is asked for |
| `salon`, `table` | lobby, table | Multiplayer |
| `Entraînement` (`solo`) | Practice | `lib/solo/` |
| `figure` | avatar | `lib/figure/` |
| `autocollant` | sticker | `lib/stickers/`, the album |
| `corpus`, `lot` | question pool, batch | `lib/corpus/` |
| `astuce` | hint, mnemonic | shown with each answer |
| `signalement` | question report | `lib/signalements/` |
| `retour` | player feedback | `lib/retours/` |
| `journal` (`changelog`) | changelog | `lib/changelog.ts`, the What's new screen |
| `coulisses` | behind the scenes | changelog entries hidden from players |
| `parcours` | end-to-end test | `e2e/` |
| `dépôt`, `poussée`, `garde` | repository, push, guard | `lib/depot/`, the pre-push hook |
| `déployer`, `préproduction` | deploy, staging | `npm run deployer`, `npm run deployer:preprod` |
| `base de jeu`, `base de questions` | game database, questions database | `lib/db/` |

## 🤝 Contributing

The repository runs **without any secret**: the quick start above is enough
to develop, play and run the whole suite. The Turso credentials only serve the
hosted databases, and nobody needs them to contribute.

We push **directly to `main`**, and **everything is checked beforehand**: the
`pre-push` hook ([`.githooks/pre-push`](.githooks/pre-push)) checks that the
working tree is committed, then runs the commit identity check, the lint, the
unit tests, the build — which also does the type checking — and finally **the
end-to-end tests** on two engines, whose count Playwright announces as it
starts. About a dozen minutes, in that order so that red shows up fast, and it
refuses the push at the first failure.

**You must have run `npm install` at least once from this repository**: its
`prepare` script is what wires up the hook, and that wiring is local to each
clone. `npm test` fails if it is missing, rather than silently letting
unchecked pushes through.

There is **no continuous integration anymore**. It cost twenty-four minutes
of private runner per push, twenty-two of them for the end-to-end tests played
once per engine, and the account quota gave out on 2026-09-14, on an evening
of seven releases: the deploy job didn't start, and production stayed one
version behind without anything saying so. What it checked is now checked
locally, for free and earlier.

**Deploying follows the push**: `npm run deployer`, as soon as the hook has
let it through. The step stays separate — a refused push deploys nothing, and
sometimes we push without wanting to serve — but it no longer waits. Only the
owner of the Vercel account can run it, for the reason given further down.

The project's conventions — a test with every fix, the changelog, manual
migrations — are in [`AGENTS.md`](AGENTS.md), which coding assistants read
too.

## 🏗️ Architecture

```
app/
  (menu)/           main menu and setup screens
  multi/[id]/       the room of a multiplayer game
  multi/match/[id]/ Playoffs: several games chained in rounds
  royale/[id]/      a Battle Royale
  solo/[id]/        a Practice session
  statistiques/, erreurs/   what the games produced (statistics, mistakes)
  api/multi/…, api/royale/… the state of a game, polled by its room
  *//actions.ts     server actions — the only write path
components/        the game interface — multi/, royale/, solo/, quiz/ (shared)
lib/multi/         multiplayer games and Battle Royale: room, referee, scoring table
lib/duel/          the shared core, named after the mode it came from: draw,
                   timer, scoring table, figures — and the readers of the
                   history of duels, retired on 4 October 2026
lib/solo/          Practice
lib/quiz/          grading an answer, certainty scale
lib/db/            Drizzle schema and migrations
proxy.ts           authentication guard on every route
```

**Pure logic lives in `lib/`** and it carries most of the tests: scoring,
round format, Battle Royale rules, spelling tolerance. Components only display
it.

What can't be tested purely — refereeing — is tested on a temporary SQLite
database mounted by [`lib/test-support/db.ts`](lib/test-support/db.ts): same
libsql client as in production, same integrity constraints, migrations
included. That is what covers server-side grading, participation guards and
the chaining of rounds in a Playoffs.

### How a game unfolds

There is **no websocket**. Each client polls `/api/multi/[id]` once per
second, and the route does two things in a row (`etatDePartiePourLecteur`):
`arbitrerPartie` checks whether the current question is settled — everyone
has answered and stated their certainty, or the grace period has expired —
and moves the game forward if so, then `lireEtatDePartie` returns the state,
without writing anything.

`doitArbitrerMulti` reserves refereeing for the leader — the host, or the
first human still present —, the others taking over only if a question stays
open past its grace period: otherwise eight polls would redo the same work
every second. The status follows `waiting → playing → finished`, plus
`abandoned`. Battle Royale, for its part, doesn't poll: each client comes back
when the question is due (`/api/royale/[id]`, see `lib/multi/resolution.ts`).

The server-side clock is authoritative. The client only sends **what it
answered**; `repondreMulti` grades the answer itself and measures the elapsed
time itself.

This was, give or take the number of players, how the duel unfolded, which is
where these rules come from.

### Scoring

Integers, and nothing but integers: players must be able to follow their own
score in their head. Every question is worth a base; a correct answer adds as
much again; the fastest player gains a point, provided at least two players
got it right; a streak adds up to four. The stated certainty adds or
subtracts, and the penalty grows faster than the reward — being wrong while
fully sure wipes out the whole base.

The timer **no longer closes the question**: it opens a bleed, which takes one
tick from the score already earned every three seconds, increasingly
expensive. Everything is in [`lib/duel/scoring.ts`](lib/duel/scoring.ts), the
scoring tables as commented constants at the top of the file.

The bleed, in numbers (`saigneePour`) — a tick is worth 1 point, then 2 from
the fourth, 3 from the seventh:

| Time past the timer | 3 s | 6 s | 9 s | 12 s | 18 s | 27 s | 36 s | 45 s |
|---|---|---|---|---|---|---|---|---|
| Cumulative cost | −1 | −2 | −3 | −5 | −9 | −18 | −30 | −45 |

- It runs as long as the answer **and** the certainty are not both set: it is
  the certainty that commits, and that stops the counter.
- An answer can still be chosen while it runs, until the end of the grace
  period (`DUEL_STAKE_GRACE_SECONDS`, 45 s) — same rule in Multiplayer and in
  Practice (`propositionRecevable` in
  [`lib/duel/chrono.ts`](lib/duel/chrono.ts)).
- It only takes what exists: the score never goes below zero.
- Once the grace period is over, the question closes, counted as unanswered:
  no base, streak broken, and the bleed for the full 45 s.
- Battle Royale has neither certainty nor bleed: it closes on the timer — with
  a tenth of a second of tolerance for the answer's trip —, and a missed
  answer costs a life.

## 🗄️ Database

Two Drizzle schemas, one per Imani Quiz database, and migrations that are
applied **by hand** before deploying (see AGENTS.md):

| Database | Schema | Generate | Apply |
|---|---|---|---|
| Game | [`lib/db/duel-schema.ts`](lib/db/duel-schema.ts) | `npm run db:generate` | `lib/db/migrate-duel.ts` |
| Questions | [`lib/db/schema.ts`](lib/db/schema.ts) | `npx drizzle-kit generate --config drizzle.contenu.config.ts` | `lib/db/migrate.ts` |

### Three databases, one owner each

| Database | Tables | Arrangement |
|---|---|---|
| Game | those of [`lib/db/duel-schema.ts`](lib/db/duel-schema.ts): `duel_*`, `partie*`, `solo_*`, `app_error`, `question_signalement`, `question_retouche`, `tentative`… | Imani Quiz's alone; nobody else reads it — it will hold the players' accounts |
| Questions (`tricky-quiz-questions`) | `quiz_question`, `document`, `document_type`, `entity_type` | Imani Quiz's since 23 November 2026; Hyphe must be able to read it, read-only |
| Hyphe | its articles, its courses, its knowledge base | Hyphe's; Imani Quiz no longer reads or writes anything there |

The questions live in a separate database, not in the game database, because
a Turso token covers an entire database: a read token given to Hyphe on the
game database would also open up the players' accounts. The why and the
switchover are in the design note of 20 November 2026, "Le transfert du
corpus" (the corpus transfer), kept outside the repository.

**No join crosses two databases**, and no foreign key does either: two
connections are enough — see `getDb()` and `getDuelDb()` in
[`lib/db/client.ts`](lib/db/client.ts). Each database has its own
`__drizzle_migrations` table: when both repositories wrote to the same one, a
Hyphe migration could **silently skip** an Imani Quiz migration, since Drizzle
only applies what comes after the last one it knows.

**New questions are born in Imani Quiz** since 28 November 2026: batches in
`lib/corpus/nouvelles/`, checked by `lib/corpus/nouvelles.ts`, written with
`npm run questions:ajouter` (see AGENTS.md). Before that, they came from a
Hyphe backup: `scripts/importer-questions.ts --ajouter` only writes the
missing ones, and never touches a question already there — edits made here
take precedence.

## ☁️ Deployment (Vercel)

No special configuration: the project deploys as is. Fill in the
environment variables listed above in the project settings. They are read on first access
and then kept for the lifetime of the instance, so **changing them requires a
redeploy** to take effect.

### Who can trigger a deployment

Vercel refuses to deploy a commit **whose author is not a member of the
team**, and the free plan admits no member besides the owner. A push by the
other person yields "Deployment was blocked", and production stays on the
previous commit — without git or the game reporting anything at all.

A deploy hook is not enough: it does create a deployment, but Vercel then
looks at the author of the commit at the tip of the branch and blocks it just
the same. Checked on 2026-09-11: "Vercel a répondu 201" (Vercel answered 201),
then two seconds later "Deployment was blocked".

**So deploying is requested by hand, by the account owner:**

```bash
npm run deployer
```

That is `vercel deploy --prod --yes`: the command uploads the folder and lets
Vercel build. The first time, `npx vercel login` opens the session; it is then
kept on the machine, and nothing travels through the repository.

**The head commit still matters.** We thought it had no author to refuse, and
that's wrong: the command attaches the folder's git metadata, and Vercel
blocks a head author it can't link to the account. On 19 September, a
`git pull` that brought in a commit by Tony left "Building…" spinning for an
hour, without a single error line anywhere but on the dashboard.

**So `npm run deployer` checks first** (the `predeployer` script,
[`scripts/verifier-deploiement.ts`](scripts/verifier-deploiement.ts)) that the
folder is exactly `origin/main` — nothing uncommitted, nothing unpushed,
nothing unpulled —, that the head commit is signed by Pierre, and that the
production game database has received every migration in the repository (it
loads `.env.secrets.local` to read it, without writing anything there).
Otherwise it refuses before Vercel receives anything, and says what to do —
on 4 October, 0.53.1 was running without its migration 0013, and every game
page was failing. `npm run deployer --ignore-scripts` overrides it: that is a
choice you own and say out loud.

**A consequence to know about:** a push by the other person does not go to
production on its own. It waits for the account owner to deploy, and nothing
flags it — so say so.

The recipe documented by Vercel — `pull`, `build`, `deploy --prebuilt` —
builds on the machine, which would be faster, but its `pull` reads the project
settings and demands a token covering the entire team. So we upload the
sources, which needs nothing more than the right to deploy.

Vercel's automatic deployment is **turned off on `main`**, by
[`vercel.json`](vercel.json): without that, every push would deploy right
away, without waiting for anything. That is the door through which red code
went to production on 2026-09-07.

**The day nothing deploys anymore**, this is the first place to look: setting
`true` back in that file hands control back to Vercel while you figure it out.

A red line will show up in the deployment list anyway on every push by someone
who is not a member: Vercel tries, and refuses, before even reading the
repository. It has no effect — only the deployment requested by hand counts —
but it sends an email, which its notification settings can silence.

Two points specific to Next 16, not to be confused with earlier versions:

- The middleware is called [`proxy.ts`](proxy.ts) and exports `proxy`, not
  `middleware`. It already runs on the Node runtime, which lets
  `verifySessionToken` use `node:crypto` directly — declaring a `runtime`
  there would throw an error.
- The files in `public/audio/` are read at runtime by `/api/musique`
  (`readdir`). Next's file tracing does bundle them into the serverless
  function, but they weigh down the bundle as the playlist grows.

## ⚠️ Known limitations

- **Polling at 1 s.** Each player in a multiplayer game sends one request per
  second for the whole game, each one triggering a few Turso reads. Fine at
  eight, to be revisited before any scale-up; Battle Royale, for its part, only
  comes back when each question is due.
- **`collectQuestionIdsWithTypes` loads the whole pool into memory** each time
  a game is created, to draw the questions from it. It now reads only the
  identifier, the mode and the types — three columns instead of thirteen — but
  it is still one row per question in the corpus.
- **No sign-up or password recovery**: the roster is an environment variable.
