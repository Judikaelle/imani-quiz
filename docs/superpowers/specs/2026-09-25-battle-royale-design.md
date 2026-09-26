# Battle Royale à 50 — conception

**Date** : 2026-09-25 · **Décidé avec** : Pierre · **État** : conception validée, plan à écrire

## Ce qu'on fait, et pour qui

Un troisième mode de jeu, à côté du Multijoueur et de l'Entraînement : **cinquante
personnes sur les mêmes questions, trois vies chacune, jusqu'au dernier debout**.

Ce qui le distingue du Multijoueur, et qui commande toute la conception :

- le nombre de questions n'est pas fixé d'avance — la partie dure jusqu'à ce
  qu'il ne reste qu'une personne ;
- une mauvaise réponse **ou** une absence de réponse coûte une vie ;
- à zéro vie on est éliminé, mais **on continue de regarder** ;
- les avatars sont à l'écran pendant toute la partie, et chacun porte ses vies ;
- entre deux questions, la grille des cinquante se révèle **un avatar après
  l'autre**, à cadence constante.

Le mode s'adresse à une soirée où l'on veut faire jouer beaucoup de monde d'un
coup, pas à une partie d'entraînement : c'est un spectacle autant qu'un quiz, et
le fait de regarder le champ se vider en est la moitié.

### Ce qui n'en fait pas partie

Pas de classement par points, pas de certitude à miser, pas de projecteur en fin
de partie. Le Battle Royale se joue sur une seule question : es-tu encore là ?

## Décisions prises, et ce qu'elles écartent

| Question | Décision | Ce qu'on écarte, et pourquoi |
|---|---|---|
| Le rythme | **Chrono fixe par question.** Qui n'a pas répondu à l'échéance est muet et perd une vie. | Attendre que tout le monde ait répondu : tenable à 4, intenable à 50 — un joueur distrait ferait attendre 49 personnes. |
| Le transport | **Sondage aux charnières** (voir plus bas). | Le sondage continu à 1 Hz : 50 req/s et ~5 050 lignes lues par seconde. Le SSE : 50 connexions longues par partie sur l'offre gratuite, et toujours personne pour faire avancer le jeu. |
| Le vivier épuisé | **On recharge en levant la fenêtre de non-répétition ENTRE parties**, et si le corpus du thème est entièrement posé dans la partie EN COURS, on arrête sur la question courante — à plusieurs survivants s'il le faut. | Rejouer une question déjà posée dans la même partie : la clé unique `partie_reponse(partie_id, username, question_id)` l'empêche structurellement — une deuxième réponse à la même question écraserait la première au lieu de s'y ajouter, ce qui fausserait le tour et non le répéterait. |
| Les avatars | **Cinquante figures**, une par joueur. | Avatar + prénom (illisible à 36 px dans une colonne de 25) ; dix figures × cinq teintes (l'identité portée par la couleur seule). |
| La résolution | **Un avatar après l'autre, cadence constante** (~0,25 s). | Une vague rapide avec arrêt sur les blessés. Coût assumé : ~12,5 s par question à 50 joueurs. |

## Où ça vit

Une **troisième couche sur `lib/multi/`**, pas un moteur neuf — exactement ce que
font déjà les Playoffs, qui réutilisent le barème, les horloges et le tirage des
questions du duel.

| | Adresse |
|---|---|
| Configuration | `/royale` |
| Salon et partie | `/royale/<id>` |
| Sondage | `/api/royale/[id]` |
| Règles pures | `lib/multi/royale.ts` |

`components/menu/liste-du-menu.tsx` gagne sa troisième entrée — Multijoueur,
Battle Royale, Entraînement — entre les deux existantes.

## La base — tout est additif

| Table | Colonne | Type |
|---|---|---|
| `partie` | `mode_de_jeu` | `TEXT NOT NULL DEFAULT 'classique'` |
| `partie` | `vies_initiales` | `INTEGER` (nullable) |
| `partie_joueur` | `vies` | `INTEGER NOT NULL DEFAULT 3` |
| `partie_joueur` | `elimine_au_tour` | `INTEGER` (nullable) |

Rien de supprimé, rien de renommé : sans danger au sens d'AGENTS.md, et sans
accord particulier à demander.

**`partie.question_ids` est rallongée, jamais réécrite.** Elle porte
l'historique de toutes les parties jouées ; `arbitrerPartie` y **ajoute** un lot
quand le tampon s'épuise (`UPDATE partie SET question_ids = ?`).

Migration manuelle, comme toujours : `npm run db:generate`, committer le SQL
produit, puis `npx tsx --env-file=.env.secrets.local lib/db/migrate-duel.ts`
**avant** de pousser. Le script annonce LOCALE ou DISTANTE : le lire.

## La boucle — le sondage aux charnières

C'est la seule vraie difficulté du mode, et le chrono fixe est ce qui la résout.

Aujourd'hui, `lib/reseau/sondage.ts` interroge le serveur **une fois par seconde
et par joueur**, et la partie n'avance que parce que quelqu'un sonde :
`arbitrerPartie` ([`lib/multi/jeu.ts:98`](../../../lib/multi/jeu.ts)) est appelée
depuis `etatDePartiePourLecteur` ([`lib/multi/etat.ts:182`](../../../lib/multi/etat.ts)).
Il n'y a **aucune tâche de fond**.

| | 8 joueurs | 50 joueurs, sondage continu | 50 joueurs, aux charnières |
|---|---|---|---|
| requêtes/s | 8 | 50 | **≈3,6** |
| lignes lues/s | ~140 | ~5 050 | **~360** |

Le client reçoit la question **et son heure de fin**, et la tient seul : aucun
trafic pendant les quinze secondes. À l'échéance il demande la résolution. Le
meneur arbitre à ce moment-là ; les 49 autres lisent. La charge de résolution
porte tout ce qu'il faut au balayage — qui a répondu, qui avait juste, vies avant
et après, qui tombe — et **les 12,5 s de balayage se jouent côté client, sans une
requête**.

Ce qui rend l'affaire sûre est déjà écrit : la garde de concurrence
`where(id, currentIndex = celui lu, status = 'playing')` rend les cinquante
demandes simultanées idempotentes, et la reprise d'arbitrage après
`timerSeconds + 45 s` ([`lib/multi/regles.ts:82`](../../../lib/multi/regles.ts))
reste le filet si le meneur ferme son onglet.

## La règle, pure et testable

Une fonction `perdentUneVie(actifs, reponses)` dans `lib/multi/royale.ts`, sans
base ni horloge — la convention de `regles.ts`, et le seul endroit où un test
peut voir le rouge :

> Perd une vie quiconque, parmi les actifs, n'a pas de ligne de réponse pour
> cette question, ou en a une dont `correct` est faux.

La détection du muet **n'a rien à inventer** : c'est déjà l'absence de ligne dans
`partie_reponse`, et `scorePlayer` a déjà sa branche `if (!answer)`.

Le décompte s'insère dans `arbitrerPartie`, **entre la clôture de la question et
l'avancée de `currentIndex`** — à cet instant on a déjà la liste des actifs et
toutes les réponses de la question. Puis `elimine_au_tour = currentIndex` pour
qui tombe à zéro.

## L'éliminé qui regarde

Le point où l'architecture existante aide le plus, et celui où elle piège.

**Elle aide** : l'éliminé garde sa ligne `partie_joueur`, donc
`etatDePartiePourLecteur` continue de l'autoriser et le sondage marche sans rien
changer côté serveur.

**Elle piège** : `abandonne` est l'état le plus proche, et c'est **l'inverse de ce
qu'il faut** — côté client il coupe le sondage
([`components/multi/multi-play.tsx:104`](../../../components/multi/multi-play.tsx))
et affiche « Tu as quitté cette partie. ». Un éliminé ne doit surtout pas être un
`abandonne`.

Trois choses à faire :

1. l'éliminé sort des `attendus` de `questionCloseMulti` — exactement comme les
   bots muets en sortent déjà ([`lib/multi/jeu.ts:149`](../../../lib/multi/jeu.ts)) ;
2. `repondreMulti` et `miserMulti` le refusent — la garde existe mot pour mot
   pour les partis, deux lignes à étendre ;
3. `EtatDePartie` gagne `mesVies` et `jeSuisElimine`, et le client ne passe ni en
   `idle` ni sur l'écran « Tu as quitté ».

## La fin

`survivants.length <= 1` → `finished`, à côté de la condition d'épuisement des
questions ([`lib/multi/jeu.ts:167`](../../../lib/multi/jeu.ts)).

Et `partieSArreteApresDepart` ([`lib/multi/regles.ts:175`](../../../lib/multi/regles.ts))
doit répondre `finished` et non `abandoned` en royale : elle dit déjà « il ne
reste plus qu'une personne », c'est la bonne forme au mauvais verdict.

**Le vivier borne « illimité » dans les faits** : ~2 900 questions toutes
matières, 100 à 200 sur une seule. `lotHorsPartie`
([`lib/duel/question-pool.ts`](../../../lib/duel/question-pool.ts)) lève la
fenêtre de non-répétition ENTRE parties — une poignée de survivants qui ont vu
ces questions il y a une heure en reverra, ce qui reste moins grave qu'une
partie qui ne s'arrête jamais — mais exclut toujours tout ce que la partie EN
COURS porte déjà dans `question_ids`, posé ou pas encore : dans une même
partie, rejouer casserait le tour plutôt que de le répéter, la clé unique
`partie_reponse(partie_id, username, question_id)` ne laisse pas le choix.
Quand le corpus du thème est ainsi entièrement épuisé dans la partie,
`lotHorsPartie` rend un lot vide et la partie se termine sur la question en
cours (`finParElimination || suivante >= questionIds.length` dans
`arbitrerPartie`), éventuellement à plusieurs survivants : un Battle Royale
sans dernier debout, préféré à une question rejouée dans le même tour.

## L'écran

**Pendant la question** : deux colonnes d'avatars, 25 par côté, en enveloppant
`TourDeQuestion` dans une grille à trois colonnes **côté royale** — le composant
partagé avec le duel et l'entraînement n'est pas touché. Chaque avatar porte ses
trois vies et **se blesse** en en perdant une.

**Entre deux questions** : la grille des cinquante, balayée un par un à cadence
constante. À 50 joueurs, ~12,5 s. La durée décroît d'elle-même à mesure que le
champ se vide.

**Cinquante figures d'avatars** au lieu de dix
([`lib/duel/avatars.ts:13`](../../../lib/duel/avatars.ts)) : dans une grille de
50, on cherche le sien d'un coup d'œil. `isAvatarId` valide déjà côté serveur, le
vivier s'étend sans rien changer d'autre.

## Les bots

**Il en faut, sinon le mode est intestable** : on ne réunira pas cinquante
personnes pour vérifier un correctif.

Aujourd'hui `lib/multi/bots.ts` n'a que **sept caractères**, et la graine de
`planDuBot` est `${partieId}:${questionId}:${id}:${cle}` — deux instances du même
caractère répondraient exactement la même chose à la même milliseconde. Il faut
donc un identifiant instancié (`bot:bip#12`) qui entre dans la graine, et ajuster
`caractereDe` et `playerName`, qui font une correspondance exacte sur le nom.

## Le plafond de joueurs

`MULTI_MAX_JOUEURS = 8` est écrit en douze endroits, et le commentaire dit
pourquoi : « le bandeau des joueurs ne tient plus sur une ligne ».

Il doit devenir **dépendant du mode** — `plafondDe(mode)` — et non passer de 8 à
50 : sinon le Multijoueur classique et les Playoffs héritent d'un salon à
cinquante places que leur mise en page ne tient pas.

Un point à corriger au passage : `e2e/multijoueur.spec.ts` attend `"3/8 joueurs"`
**en dur**.

## Les tests

Ce qui se teste sans navigateur, dans `lib/multi/royale.test.ts` :

- `perdentUneVie` — bonne réponse, mauvaise réponse, absence de ligne ;
- l'élimination à zéro vie, et pas avant ;
- l'éliminé qui sort des attendus d'une question ;
- la fin à un survivant ;
- `plafondDe` par mode.

Ce qui demande un navigateur, dans `e2e/royale.spec.ts` : une partie remplie de
bots, jusqu'à l'élimination d'au moins un joueur et la vue de spectateur.

**Ce qui ne se teste pas** et qui se vérifie à l'œil : le balayage de la grille et
l'animation de blessure. Ce sont des états transitoires d'animation ; il faut le
dire plutôt que laisser croire à une couverture.

## Risques connus

| Risque | Ce qu'on en sait |
|---|---|
| Le sondage aux charnières est un motif neuf dans ce dépôt | `lib/reseau/sondage.ts` est écrit pour une période fixe. Il faudra soit un second mode, soit un module voisin. À trancher au plan. |
| 50 avatars à choisir et nommer | Travail de contenu, pas de code, mais il bloque l'écran de salon. |
| Le meneur qui ferme son onglet | Le filet des 45 s existe, mais il n'a jamais été éprouvé à 50 joueurs. |
| `questionIds` qui grandit sans fin | Une partie de 200 questions fait une colonne JSON de plusieurs kilo-octets. Acceptable, mais à surveiller. |
