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

**Tout y figure, outillage compris** — le Banc d'essai, l'intégration
continue, une requête allégée. Ce n'était pas le cas : les refontes internes en
étaient exclues, au motif qu'elles comptent pour le projet et rien pour la
partie en cours. C'est vrai pour un joueur ; ça ne l'est pas pour nous deux,
qui travaillons à deux fuseaux d'écart et qui lisons ce journal pour savoir ce
que l'autre a fait.

Le tri se fera **avant la sortie** : ce qui ne regarde que le chantier
disparaîtra alors du journal, d'un coup et en connaissance de cause. D'ici là,
mieux vaut y mettre trop que d'avoir à reconstituer une semaine de mémoire.

## Les migrations sont manuelles

**Rien ne migre au déploiement.** Modifier [`lib/db/schema.ts`](lib/db/schema.ts),
`npm run db:generate`, committer la migration produite, puis `npm run db:migrate`
sur la base visée **avant** de pousser — sinon le code déployé lit des colonnes
qui n'existent pas.

Ajouter une table ou une colonne facultative est sans danger. **Supprimer,
renommer ou réécrire une colonne demande l'accord explicite de Pierre** : la
base de jeu porte l'historique des parties, et Turso n'en garde aucune copie
sur l'offre gratuite (`npm run sauvegarde` avant toute opération risquée).

Tricky Quiz ne migre **que** la base de jeu. La base de contenu appartient à
Hyphe, l'application sœur, et se lit seulement.

## L'identité qui signe un commit

**Ne jamais passer `-c user.name` ni `-c user.email` à `git commit`.** L'identité
du dépôt est déjà configurée dans chaque clone ; la remplacer par une adresse
prise ailleurs — un courriel affiché par l'outillage, une adresse voisine d'un
caractère — a un coût qu'on ne voit pas tout de suite.

Vercel refuse de construire un commit dont l'adresse d'auteur ne correspond à
aucun compte GitHub. Le refus est **silencieux du côté où l'on regarde** :
l'intégration continue passe au vert, puis `vercel deploy` attend un
déploiement qui ne démarrera jamais, et le job reste « en cours » pendant des
heures. On croit à une lenteur de Vercel, et on ne l'apprend qu'en ouvrant son
tableau de bord.

C'est arrivé le 14 septembre 2026 : huit commits écrits avec
`pierre@ailleurs.test` — une adresse que le compte GitHub ne porte pas —
là où le dépôt est configuré avec `42570219+Judikaelle@users.noreply.github.com`.

Le hook `pre-push` le vérifie désormais avant le lint, à partir de
[`lib/depot/identite.ts`](lib/depot/identite.ts). Ajouter une adresse à cette
liste demande de l'avoir d'abord déclarée sur le compte GitHub correspondant.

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

On pousse sur `main`, et **le déploiement attend que l'intégration continue
soit verte** : Vercel ne déploie plus sur poussée (voir « Qui peut déclencher
un déploiement » dans le README), c'est la CI qui appelle un crochet une fois
le lint, les tests et les parcours passés. Une poussée rouge ne va donc plus
en production — mais elle laisse `main` cassé pour l'autre personne, et le
hook `pre-push` reste la première ligne. Le hook `pre-push`
([`.githooks/pre-push`](.githooks/pre-push)) lance le lint, les tests et la
construction — une dizaine de secondes — et refuse au premier rouge.
`--no-verify` existe, mais alors c'est un choix qu'on assume et qu'on dit.

**Les parcours ne se lancent pas avant de pousser.** C'est l'intégration
continue qui les joue, et depuis qu'elle tient la porte de la production, elle
est la seule exécution qui décide de quelque chose. Les rejouer ici d'abord ne
vérifierait rien de plus et coûterait six minutes à chaque poussée.

Ils restent un **outil de mise au point** : pendant qu'on travaille sur le jeu,
les lancer donne l'échec tout de suite, avec ses traces et ses captures, plutôt
que dix minutes plus tard dans un artefact. Alors viser les fichiers concernés
et un seul moteur — `npm run e2e -- e2e/duel.spec.ts --project=chromium` — et
non la suite entière.

Ce que la CI ne peut pas empêcher, c'est de laisser `main` cassé pour l'autre
personne le temps qu'elle le dise. À deux, ça se répare plus vite que ça ne se
prévient.

## Les parcours

Une seule exécution à la fois — port 3210 et bases partagés. Dedans, trois
travailleurs : la suite entière tient en cinq minutes et demie, contre treize
à un seul. Monter plus haut la rend capricieuse. Le son se coupe
aux trois niveaux (argument Chromium, préférence Firefox en **chaîne**,
réglage de l'application) : aucun ne suffit seul.

## L'écriture

L'interface est en français, et le code aussi côté métier : les noms de
`lib/` et des composants sont français, ceux du cadriciel restent anglais.
[`lib/a11y/inclusive.test.ts`](lib/a11y/inclusive.test.ts) garde les textes
affichés en écriture épicène — il échouera sur un participe accordé au
masculin.
