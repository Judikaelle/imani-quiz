<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Les usages de ce dépôt

Écrits pour qui arrive — humain ou assistant. Ils tiennent à ce que le jeu
vise une sortie Steam : les régressions s'y voient tard, en pleine partie et
non au build.

## Un correctif ne part jamais seul

Chaque bug corrigé s'accompagne d'un test, et **le test ne compte que si on
l'a vu échouer sans le correctif** — retirer la correction, relancer, voir le
rouge, remettre. Cinq tests de ce dépôt ne pouvaient structurellement pas
échouer ; aucun n'a été démasqué autrement. Un test qui ne peut pas échouer
est pire que pas de test : il occupe la place et rassure.

Ce qui n'est pas testable — un état transitoire d'animation, par exemple — se
vérifie à l'œil, et **se dit** plutôt que de laisser croire à une couverture.

## Le journal des nouveautés

Tout changement visible en jouant s'écrit dans
[`lib/changelog.ts`](lib/changelog.ts) : c'est ce que les joueurs lisent dans
le jeu. `npm run journal` donne la date du jour et le numéro à ouvrir — le
dernier chiffre pour une journée de corrections, le deuxième pour un écran ou
une mécanique. Reporter la même version dans `package.json`.

**Tout y figure, outillage compris** — un garde du hook d'avant poussée, un
script de déploiement, une requête allégée —, parce que nous le lisons à deux,
à deux fuseaux d'écart, pour savoir ce que l'autre a fait.

**Mais les joueurs n'en voient que ce qui les regarde** (décision de Pierre,
10 décembre 2026). Une entrée qui ne parle que du chantier — outillage, tests,
parcours, mode debug, base, déploiement, refonte invisible — porte
`coulisses: true` : elle reste dans le fichier, l'écran Nouveautés la tait, et
une livraison qui n'a que des coulisses n'y paraît pas. L'écran ne dit plus
non plus qui a livré, ni d'où, ni à quelle heure.

**Et ce que les joueurs lisent s'écrit aussi en anglais** (décision de Pierre,
11 décembre 2026) : chaque livraison qui a une entrée visible porte son
`titleEn`, et chaque entrée visible son `en`. `lib/changelog.test.ts` refuse
une entrée sans anglais.

**L'écran Nouveautés ne lit plus le journal** (décision de Pierre,
14 décembre 2026). Les joueurs lisent [`lib/nouveautes.ts`](lib/nouveautes.ts) :
par jour, sans numéro de version, une phrase courte par changement, en
français, en anglais et en espagnol, écrite pour qui joue — pas un résumé du journal. Une
livraison qui a des entrées visibles demande donc aussi sa ligne là, à sa
date ; `lib/nouveautes.test.ts` refuse un jour oublié. Le journal complet —
versions, heures, coulisses — se lit dans l'onglet Journal du mode debug, et
le numéro de version ne s'affiche plus que sur l'administration et en local.

## Les migrations sont manuelles

**Rien ne migre au déploiement.** Modifier [`lib/db/schema.ts`](lib/db/schema.ts),
`npm run db:generate`, committer la migration produite, puis migrer la base visée
avec l'une des deux commandes ci-dessous **avant** de pousser — sinon le code
déployé lit des colonnes qui n'existent pas.

**« La base visée » se choisit par le fichier d'environnement, et rien ne le
dit sur la ligne de commande.** `npm run db:migrate` n'en charge aucun : sans
fichier nommé, il échoue ; avec le mauvais, il migre `data/duel.db` et répond
« Migrations de jeu appliquées » — mot pour mot ce qu'il répond pour la vraie.
C'est arrivé le 22 septembre 2026, en migrant le Multijoueur.

```bash
npx tsx --env-file=.env.local         lib/db/migrate-duel.ts  # le fichier local
npx tsx --env-file=.env.secrets.local lib/db/migrate-duel.ts  # la production
```

La première ligne suppose que `.env.local` déclare
`TURSO_DUEL_DATABASE_URL=file:./data/duel.db`. Sans elle, le script retombait
sur la base de contenu — distante — et y appliquait les migrations de jeu ; il refuse désormais, comme `getDuelDb()`
([`lib/db/cible.ts`](lib/db/cible.ts)).

Le script annonce désormais **LOCALE** ou **DISTANTE** avant de toucher à quoi
que ce soit, et son message d'échec donne ces deux lignes. Le lire.

**Une poussée de Tony qui touche au schéma demande donc ce geste avant le
déploiement**, et lui seul le rend sûr : on tire, on sauvegarde, on migre la
production, et seulement ensuite on sert.

**`npm run deployer` le vérifie désormais** : il lit les migrations qu'ont
reçues la base de jeu et la base de questions de production, et refuse de
servir un code dont une migration leur manque. Découvert le 4 octobre 2026 : la 0.53.1 avait été servie
sans sa migration 0013, et toute page de partie affichait « Ça a cassé » —
rien d'autre ne l'avait dit.

Ajouter une table ou une colonne facultative est sans danger. **Supprimer,
renommer ou réécrire une colonne demande l'accord explicite de Pierre** : la
base de jeu porte l'historique des parties, et la base de questions sera lue
par Hyphe, qui tomberait sur la colonne disparue (`npm run sauvegarde` avant
toute opération risquée — il sauvegarde les deux bases).

**Deux bases à Tricky Quiz, migrées toutes deux à la main, et une à Hyphe
qu'on ne touche plus.** Depuis le 23 novembre 2026, les questions de culture
générale vivent dans **la base de questions** (`tricky-quiz-questions`,
`TURSO_DATABASE_URL`), qui appartient à Tricky Quiz — voir la note de
conception du 20 novembre 2026, « Le transfert du corpus », gardée hors du dépôt.
Avant, elles se lisaient dans la base de Hyphe, l'application sœur, et
Tricky Quiz y écrivait ses retouches. **Rien ne lit ni n'écrit plus dans la
base de Hyphe depuis ce dépôt** ; [`lib/db/cible.ts`](lib/db/cible.ts) ne
laisse migrer que les bases de questions qu'il nomme.

```bash
npx drizzle-kit generate --config drizzle.contenu.config.ts       # après avoir changé lib/db/schema.ts
npx tsx --env-file=.env.secrets.local lib/db/migrate.ts           # la production
```

`.env.secrets.local` doit donc porter les `TURSO_DATABASE_URL` et
`TURSO_AUTH_TOKEN` de Vercel. Il visait la base de Hyphe jusqu'à la bascule :
`npm run sauvegarde` et `npm run deployer` refusent une base de questions qui
n'est pas celle de Tricky Quiz, en le disant.

**Les retouches de Debug › Corpus** par Pierre ou Tony (énoncé, propositions,
explication, astuce, niveau, variantes — voir
[`lib/debug/retouche.ts`](lib/debug/retouche.ts)) s'écrivent dans la base de
questions, et chacune se consigne dans la base de jeu (`question_retouche`).
Une retouche enregistrée — ou le bouton « Vérifiée à la main » — écrit aussi
la vérification : statut `verified`, et une note qui commence par « Vérifiée
à la main par … », la note d'avant gardée dessous. Un jeton en lecture seule
couperait ces écritures, sans un mot.

**Les nouvelles questions naissent dans Tricky Quiz**, plus dans Hyphe
(décision de Pierre, 28 novembre 2026). Chacune a, comme les autres :

- quatre propositions, **la bonne d'abord**, de **60 caractères au plus**
  chacune, et une bonne réponse qu'on **ne reconnaît pas à sa longueur** ;
- une note par mauvaise proposition, qui dit pourquoi elle est fausse ;
- une explication qui finit par **deux sources** —
  `\n\nSource : <url> ; <url>` —, chaque fait vérifié contre les deux ;
- une **astuce** (cent caractères, une phrase — voir
  [`lib/corpus/ASTUCES.md`](lib/corpus/ASTUCES.md)), un **niveau**, et une
  note de vérification qui dit ce qui a été contrôlé ;
- **un dessin quand il aide** : un lot de `lib/dessins/lots/`, relié par
  l'identifiant de la question.
- **ses traductions anglaise et espagnole, prêtes** (`traductions.en` et
  `traductions.es`, au format des lots de `lib/corpus/traductions/`) : sans
  l'une d'elles, la question ne sortirait jamais dans une partie de cette
  langue, et rien ne le dirait. Elles s'écrivent avec la question.

[`lib/corpus/nouvelles.ts`](lib/corpus/nouvelles.ts) le vérifie, et un lot
qui y manque n'écrit rien. Les lots sont dans `lib/corpus/nouvelles/`, avec
leurs identifiants fixés d'avance ; l'écriture se fait à la main, après une
sauvegarde, comme les astuces :

```bash
npm run questions:ajouter -- lib/corpus/nouvelles/<lot>.json            # à blanc
npm run sauvegarde
npm run questions:ajouter -- lib/corpus/nouvelles/<lot>.json --ecrire
```

Une question entre « vérifiée », dans la fiche de son thème, et une question
déjà là — même identifiant ou même énoncé — est laissée.

**La base des parcours se migre toute seule.** Elle est
jetable, donc personne ne pense à elle : on change le schéma, on lance les
parcours, et un serveur fraîchement construit interroge une colonne qui
n'existe pas. Rien ne le dit — chaque parcours attend son écran deux minutes
et demie avant de renoncer, et on cherche le défaut dans le code. La migration
part maintenant avec le serveur des parcours, dans la commande de
`playwright.config.ts`, gardée par
[`lib/depot/garde-migrations.test.ts`](lib/depot/garde-migrations.test.ts).

## L'identité qui signe un commit

**Ne jamais passer `-c user.name` ni `-c user.email` à `git commit`.** L'identité
du dépôt est déjà configurée dans chaque clone ; la remplacer par une adresse
prise ailleurs — un courriel affiché par l'outillage, une adresse voisine d'un
caractère — a un coût qu'on ne voit pas tout de suite.

Vercel refuse de construire un commit dont l'adresse d'auteur ne correspond à
aucun compte GitHub. Le refus est **silencieux du côté où l'on regarde** : tout
passe au vert, puis `vercel deploy` attend un déploiement qui ne démarrera
jamais. On croit à une lenteur, et on ne l'apprend qu'en ouvrant le tableau de
bord de Vercel.

C'est arrivé le 14 septembre 2026 : huit commits écrits avec une adresse
voisine, d'un caractère près, de celle du dépôt — une adresse que le compte
GitHub ne porte pas.

**Le dépôt est public, et on y signe avec les adresses masquées de GitHub**
(13 décembre 2026) : `Pierre` et `Tony` pour les noms, et pour les adresses
celles que donne la liste de
[`lib/depot/identite.ts`](lib/depot/identite.ts) —
`…+Judikaelle@users.noreply.github.com` et
`…+BiasedMonkey@users.noreply.github.com`. L'historique a été réécrit pour
qu'aucune adresse personnelle n'y reste ; une adresse personnelle est
désormais refusée par le hook, même juste. Un clone d'avant la réécriture
ne se tire plus : on le reclone, puis on règle `git config user.name` et
`git config user.email` une fois dans le nouveau.

Le hook `pre-push` le vérifie désormais avant le lint, à partir de
[`lib/depot/identite.ts`](lib/depot/identite.ts). Ajouter une adresse à cette
liste demande de l'avoir d'abord déclarée sur le compte GitHub correspondant.

**Et le hook ne suffit pas : c'est LE COMMIT DE TÊTE qui est jugé.** Vercel lit
les métadonnées git du dossier d'où part le déploiement, donc l'auteur du
dernier commit. Un `git pull` qui ramène du travail de Tony met donc une
adresse à lui en tête, et le déploiement suivant est refusé — alors que rien
n'est en faute : son adresse est bien celle du dépôt, le hook l'accepte, ses
commits sont bons.

C'est arrivé le 19 septembre 2026, et ça a coûté une heure. Le refus dit
seulement, **et seulement sur le tableau de bord** :

> Deployment Blocked — the commit email `<l'adresse de Tony>` could not be
> matched to a GitHub account.

Partout ailleurs, rien. `vercel deploy` affiche « Building… » sans fin, l'API
répond `200`, `vercel inspect --logs` ne rend pas une ligne, la page d'état de
Vercel est au vert, et le déploiement se range en `UNKNOWN` sans durée. Six
pistes ont été éliminées avant d'ouvrir la bonne page.

**Donc : déployer demande un commit de PIERRE en tête.** Ce n'est pas un
réglage à corriger, c'est la forme du compte : l'offre gratuite n'admet qu'une
personne, et Vercel ne reliera donc jamais l'adresse de Tony à un compte qui
ait accès à ce projet. Déclarer cette adresse sur son compte GitHub n'y
changerait rien — la piste a été essayée en pensée puis écartée, autant qu'elle
ne soit pas retentée.

Après un `pull` qui ramène du Tony, la mise en production attend donc un commit
de Pierre. Le prochain correctif suffit, et il n'y a rien à inventer pour ça —
un verrou de dépendances à resynchroniser, une phrase de journal. Un commit
vide pour débloquer reste le dernier recours, et il se dit.

## Couper le son avant d'ouvrir le jeu

**Toute session de navigateur ouverte pour vérifier quelque chose commence par
couper le son.** Le jeu démarre sa musique tout seul, et personne n'a demandé
à l'entendre pour la trentième fois pendant qu'on regarde un curseur.

Les trois réglages, avant la première navigation — ce sont ceux que les
parcours posent déjà dans `seConnecter` :

```js
localStorage.setItem("duel-master-volume", "0");
localStorage.setItem("duel-music-volume-full", "0");
localStorage.setItem("duel-fx", "off");
```

## Les secrets

`.env.example` est le seul `.env*` suivi par git, et ne contient que des
gabarits vides. Ne jamais y faire `vercel env pull`. Vérifier les fichiers
suivis avant de pousser.

## Avant de pousser

**Après un clone comme après un `git pull` de ce dépôt : `npm install`.**
C'est son script `prepare` qui pose le hook, en écrivant `core.hooksPath` dans
la configuration git — une configuration **locale à chaque clone**, qui ne
voyage pas avec le dépôt. Sans elle, `git push` ne vérifie rien et ne prévient
pas : un hook absent est silencieux. `npm test` le dit à sa place, voir
[`lib/depot/garde-pre-push.test.ts`](lib/depot/garde-pre-push.test.ts).

**Il n'y a plus d'intégration continue.** Elle coûtait vingt-quatre minutes de
runner privé par poussée — dont vingt-deux pour les parcours, joués une fois
par moteur — et le quota du compte a lâché le 14 septembre 2026, un soir de
sept livraisons : le travail qui déploie n'a pas démarré, et la production est
restée une version en arrière sans que rien ne le dise. Tout ce qu'elle
vérifiait est redescendu dans le hook `pre-push`
([`.githooks/pre-push`](.githooks/pre-push)), où c'est gratuit et plus tôt.

Il lance, du moins cher au plus cher, pour que le rouge tombe vite :

1. **l'arbre de travail** — ce qui part est ce qui est commité, mais ce que
   les étapes suivantes lisent est le disque : un fichier oublié dans
   `git add`, une correction pas encore commitée font refuser la poussée
   (`PORTE_ARBRE_SALE=1` pour passer outre, et le dire) ;
2. **aucun jeu en cours** — un jeu ouvert sur la machine fait figer les
   parcours Firefox (voir plus bas) : refus immédiat plutôt qu'au bout de
   vingt minutes (`PORTE_JEU=1` pour passer outre, et le dire) ;
3. **l'identité des commits** — instantanée, voir plus haut ;
4. **le lint** ;
5. **les tests unitaires** ;
6. **la construction**, qui fait aussi le typage — après avoir retiré les
   types de routes qu'un ancien `next dev` a laissés (`prebuild`) : Next les
   lit, et une route supprimée depuis faisait échouer le hook ;
7. **les parcours**, sur deux moteurs et sous la porte (`npm run e2e:porte`) :
   un serveur déjà levé sur le port est refusé au lieu d'être joué, la
   construction de l'étape 6 est reprise, un `.only` échoue, et dix échecs
   arrêtent tout.

[`lib/depot/garde-complete.test.ts`](lib/depot/garde-complete.test.ts) tient
cette liste : un hook est un script, on en retire une étape en trois secondes,
et il n'y a plus d'autre filet derrière.

`--no-verify` existe, et une retouche de journal n'a pas besoin de vingt
minutes de navigateurs — mais c'est alors un choix qu'on assume et qu'on dit.

**Le duel est retiré, et ses parcours avec lui.** Ils pesaient 42 % du
travail d'une poussée pour un mode sorti du menu, et en avaient été écartés ;
le 4 octobre 2026, Pierre a retiré le duel : on joue à deux dans le
Multijoueur. Ses tables restent — c'est de l'historique de joueurs, que les
Statistiques lisent encore —, son code et ses écrans sont partis. Ce qui
passait par un duel pour vérifier autre chose joue désormais une partie
contre un bot (`partieContreUnBot`, `e2e/parcours.ts`).

**Le Banc d'essai est retiré, lui aussi** (27 novembre 2026). Les réglages du
reveal enregistrés restent, et le jeu les lit toujours.

**Mesurer avant de couper.** Le journal d'une poussée porte la durée de chaque
parcours : c'est en les additionnant par fichier qu'on a vu que le duel pesait
la moitié, et qu'un seul parcours de navigation coûtait cinq des seize minutes
en Firefox pour trois secondes et demie en Chromium. Couper au jugé aurait
enlevé les mauvais.

## Les parcours

**Ce qui est branché sur la machine ne décide pas d'une poussée.** Le son se
coupe aux trois niveaux, et les manettes réelles sont masquées
(`navigator.getGamepads` rendue vide dans `seConnecter`) : deux manettes sont
branchées ici, un stick qui dérive émet `duel:back` en pleine partie, la barre
système ouvre « Quitter la partie ? », et le parcours clique dans le vide
jusqu'à expiration. Une poussée a été refusée pour ça le 15 septembre 2026, sur
le plus long des parcours et en Firefox seulement — qui n'attend pas un geste
de l'utilisateur pour exposer les manettes. `e2e/manette.spec.ts` garde la
sienne : elle pose `window.__pad`, que le masque respecte.

Une seule exécution à la fois — port 3210 et bases partagés. Sous la porte,
c'est vérifié : un port occupé fait échouer la suite au lieu de la jouer
contre le serveur de quelqu'un d'autre. Et chaque serveur levé repart d'une
base vide (`npm run e2e:vider`) : elle cumulait les parties de chaque
poussée, et des parcours passaient sur cet historique. Dedans, trois
travailleurs ; monter plus haut la rend capricieuse. Le son se coupe aux
trois niveaux (argument Chromium, préférence Firefox en **chaîne**, réglage
de l'application) : aucun ne suffit seul.

**Compter vingt minutes** — prévoir moins pousse à `--no-verify`. Quatre
poussées du 10 novembre 2026, sur deux moteurs : **15,1 — 20,5 — 17,9 —
18,6 minutes.**
Le gros morceau est `royale.spec.ts`, 8,4 à 8,9 min en Chromium et 7,0 à
7,1 min en Firefox à lui seul.

**En Firefox, `solo.spec.ts` et `navigation.spec.ts` figent parfois** : la
page ne finit pas de charger, et le parcours expire. Relancer marche, et ne
règle rien.

**Le coupable le plus net, mesuré les 21 et 22 novembre 2026 : un jeu
ouvert à côté.** Douze passages des parcours Solo et debug en Firefox à
chaque fois : 9 gels avec Rocket League ouvert, 0 sans — et 0 aussi avec
24 cœurs sur 28 occupés par des boucles. Ce n'est donc pas le processeur,
mais le jeu lui-même (sa carte graphique, Wine, ou les deux) ; Firefox en
rendu logiciel n'y change rien (8 sur 12). La page se fige, `page.goto`
n'atteint jamais `domcontentloaded`, et Firefox signale en « Script
terminated by timeout » des gestionnaires d'une ligne. Le hook refuse
donc désormais de partir tant qu'un jeu tourne
([`lib/depot/jeu-en-cours.ts`](lib/depot/jeu-en-cours.ts)). Une dichotomie
sur des essais uniques a d'abord accusé le mauvais commit : avec un défaut
intermittent, on compare des taux.

**Hors de la porte, un serveur déjà levé n'est réutilisé que s'il vient de
cette copie de travail.** Le port 3210 est celui de toutes les copies de la
machine — la principale et chaque worktree —, et Playwright réutilisait le
premier serveur venu. Le 1er novembre 2026, des parcours lancés dans un
worktree ont ainsi joué en silence le code de la copie principale, puis perdu
la connexion en pleine partie quand son exécution s'est arrêtée. Le serveur
dit maintenant d'où il vient, et la préparation des parcours refuse un autre
serveur, ou un serveur qui ne sait pas le dire, en donnant la commande qui
trouve son processus
([`lib/depot/serveur-des-parcours.ts`](lib/depot/serveur-des-parcours.ts)).
Ce refus veut dire, le plus souvent, qu'une autre copie joue ses parcours en
ce moment : attendre qu'elle finisse. On n'arrête qu'un serveur oublié,
qu'aucune exécution n'utilise plus — jamais celui d'une session au travail.

Ils tournent désormais à chaque poussée, dans le hook. Pendant qu'on travaille,
en viser une part reste la bonne façon de s'en servir —
`npm run e2e -- e2e/multijoueur.spec.ts --project=chromium` — pour avoir l'échec tout
de suite, avec ses traces et ses captures, plutôt qu'au moment de pousser.

## Déployer suit la poussée, quand tout est vert

`npm run deployer` — et **systématiquement** : dès que le hook a laissé passer
une poussée, la version part en production. C'est le choix de Pierre du
14 septembre 2026, et il se tient depuis que la porte est le hook lui-même :
ce qui a franchi l'arbre de travail, l'identité, le lint, les tests, la
construction et les parcours n'a pas de raison d'attendre.

Le geste reste séparé de `git push`, et ce n'est pas une nuance : une poussée
refusée ne doit rien déployer, et il arrive qu'on pousse sans vouloir servir —
un profil de travail, une bascule à finir. Coudre les deux enlèverait ce
choix.

**Dire la version servie, et l'avoir vérifiée.** Le vert du déploiement ne
prouve pas que les joueurs l'ont : Vercel peut refuser après coup, et l'a
fait. On lit donc la version sur la page avant de dire qu'elle est en ligne.

**Le déploiement part du compte de Pierre, et du commit de tête.** Les deux
comptent : voir « L'identité qui signe un commit » — un dernier commit signé de
quelqu'un que Vercel ne relie à aucun compte GitHub bloque la construction, en
silence.

**`npm run deployer` le vérifie avant de téléverser** (`predeployer`, voir
[`lib/depot/deploiement.ts`](lib/depot/deploiement.ts)) : un dossier qui n'est
pas exactement `origin/main` — retouche non commitée, commit non poussé ou non
tiré —, une tête que Vercel refuserait, ou une base de production à qui manque
une migration, et rien ne part. Le refus dit quoi faire ; `--ignore-scripts`
passe outre, et ça se dit.

**Seul le propriétaire du compte Vercel peut le lancer.** Vercel refuse de
construire un commit dont l'auteur n'est pas membre de l'équipe, et l'offre
gratuite n'admet personne d'autre — voir « Who can trigger a deployment »
dans le README. Une poussée de l'autre personne attend donc que Pierre
déploie, et rien ne le signale : ça se dit.

## L'administration a son adresse

**Le mode debug ne s'ouvre que sur
`tricky-quiz-judikaelles-projects.vercel.app`** (et en local) — décision de
Pierre du 11 décembre 2026. Sur cette adresse, toute page demande une
session, et l'écran de connexion propose les comptes ; partout ailleurs —
imaniquiz.co, tricky-quiz.vercel.app — `/debug` répond 404 et les joueurs
n'entrent que par un pseudo. Voir `sorteDHote` dans
[`lib/seo/public.ts`](lib/seo/public.ts).

C'est le même déploiement et les mêmes bases que la production : on n'y
casse rien sans conséquence. Pour ça, il y a la préproduction.

**La préproduction est `imani-quiz-preprod.vercel.app`** (13 décembre 2026) :
un déploiement Preview, gardé comme l'administration, qui lit les variables
« Preview » de Vercel — des copies des deux bases (`tricky-quiz-questions-preprod`,
`tricky-quiz-duel-preprod`), un `AUTH_SECRET` à elle, ni purge ni alertes.

```bash
npm run deployer:preprod   # déploie le dossier tel qu'il est, et pose l'alias
```

Elle ne vérifie rien avant de partir — c'est son rôle d'essayer. Une
migration s'y essaie d'abord, avec un fichier d'environnement qui porte les
adresses et jetons des copies (à garder hors de git, comme les autres) :
`npx tsx --env-file=.env.preprod.local lib/db/migrate-duel.ts`. Les copies ne
se resynchronisent pas seules : pour repartir de la production, les recréer
(`turso db destroy`, puis `turso db create … --from-db …`).

## Quand la production casse

**La cause est dans l'onglet Erreurs du mode debug.** Chaque erreur que le
serveur attrape — page, route, action — y est écrite par
[`instrumentation.ts`](instrumentation.ts), avec sa cause la plus profonde en
tête, la page touchée et le joueur. L'écran « Ça a cassé » affiche une
« réf. » : c'est l'empreinte de la ligne correspondante. Une capture envoyée
par un joueur se retrouve donc sans fouiller le tableau de bord de Vercel.

Ce n'était pas le cas jusqu'au 4 octobre 2026 : la 0.53.1 a tourné des jours
sans sa migration, toute page de partie tombait, et le journal ne gardait que
le message masqué que Next laisse au navigateur. Une même panne, sur une même
route, ne s'écrit qu'une fois par minute : les routes sondées ne noient pas
le journal.

## L'écriture

L'interface est en français, et le code aussi côté métier : les noms de
`lib/` et des composants sont français, ceux du cadriciel restent anglais.
[`lib/a11y/inclusive.test.ts`](lib/a11y/inclusive.test.ts) garde les textes
affichés en écriture épicène — il échouera sur un participe accordé au
masculin.

**Le jeu ne parle jamais de quelqu'un par « il » ou « elle ».** Il dit son
nom, ou une tournure qui s'en passe : « Léa répond », « la seule bonne
réponse de la table », « qui reste debout gagne ». C'est ce qui permet de ne
pas demander de pronoms — et ce n'est vrai que tant que chaque texte ajouté
s'y tient. Même chose pour ce qu'on demande à qui joue : un **pseudo**, jamais
un prénom ni un genre (décidé le 27 novembre 2026, avec la relecture « queer
friendly » du jeu).
