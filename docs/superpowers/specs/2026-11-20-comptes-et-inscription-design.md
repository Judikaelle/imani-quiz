# Comptes et inscription libre — conception de la V1

> **État : rien n'est implémenté**, sauf le prérequis : joueur et
> administrateur sont séparés depuis la 0.80.7 (`lib/auth/roles.ts`). Ce
> document décrit le reste, pour être relu avant d'écrire du code.
>
> Écrit le 20 novembre 2026 à partir des décisions de Pierre. Ce qui est une
> décision de Pierre est marqué comme tel ; le reste est une proposition,
> marquée **[proposé]**, que la relecture peut défaire.

## Pourquoi

La V1 de Tricky Quiz sera jouable dans un navigateur, et **chacun sera libre
de s'inscrire** (décision de Pierre). Aujourd'hui, l'inscription n'existe pas :

- les comptes sont une liste fixe dans la variable `AUTH_USERS` de Vercel —
  ajouter quelqu'un demande de hacher un mot de passe
  (`scripts/hash-password.ts`), de modifier ce JSON, de redéployer et de
  transmettre le mot de passe ;
- les autres jouent sur le compte de démonstration, au mot de passe partagé,
  qui crée une identité jetable à chaque connexion (`demo:Léa|a3f21c`) :
  historique, figure et album s'y perdent à chaque fois.

Ce modèle tenait pour deux personnes et quelques essais. Il ne tient pas pour
un public.

## Ce qu'on vise

**Pour qui joue :** jouer tout de suite, sans s'inscrire ; puis, si l'on veut
garder sa progression d'un appareil à l'autre, se connecter en un clic, sans
mot de passe à retenir.

**Pour Pierre :** n'avoir ni mot de passe à stocker, ni e-mail à envoyer, ni
compte à créer à la main. Les décisions de Pierre :

- plusieurs fournisseurs de connexion — « plus d'options d'inscription est
  mieux » —, et un accès **invité** en plus ;
- Vercel passera en offre payante, avec un nom de domaine ;
- Turso est déjà en offre payante ;
- l'application ne rapportera pas d'argent : un Patreon, sans plus.

### Ce qu'on ne fait pas dans la V1

- **Pas d'e-mail et mot de passe.** C'est l'option la plus lourde pour Pierre
  (envoi d'e-mails, vérification, réinitialisation, mots de passe à protéger)
  et la plus pénible pour qui joue. **[proposé]**
- **Pas d'Apple** au départ : un compte développeur payant chaque année, et une
  clé à renouveler tous les six mois. À ajouter s'il y a de la demande sur
  iPhone. **[proposé]**
- **Pas de changement de pseudo** une fois choisi — voir « L'identité de jeu ».
  **[proposé]**
- **Pas de Steam** : la version Steam aura son identité propre, plus tard.

### Ce qui ferait de la V1 un échec, même si tout marche

- Un inscrit qui atteint le mode debug ou échappe au quota de créations —
  réglé par la 0.80.7, à ne pas rouvrir.
- Des noms réels affichés à tout le monde dans les salons, parce qu'on aurait
  repris le nom du compte Google.
- Un invité qui se connecte et **perd** sa progression au lieu de la garder.
- Pierre et Tony qui perdent leur historique au passage.

## Ce qui contraint la conception

**`username` est la clé du joueur dans 18 colonnes de la base de jeu**
(`lib/db/schema.ts` : `host_username`, `guest_username`, `username` de
`partie_joueur`, `partie_reponse`, `figure_joueur`, `album_partie`,
`autocollant_gagne`, `question_signalement`…). Le remplacer partout par un
identifiant de compte serait une migration énorme, sur une base qui porte
l'historique des parties et dont la réécriture demande l'accord explicite de
Pierre (AGENTS.md).

**Le nom affiché se lit déjà dans l'identité.** `playerName()`
(`lib/duel/display.ts`) est une fonction pure : pour la démonstration, elle
extrait « Léa » de `demo:Léa|a3f21c` ; pour un compte nommé, elle met une
majuscule à `pierre`. Elle est appelée partout, sans base de données.

**`dbUrl` et `dbToken` ne servent à rien.** Déclarés dans `AuthUser`
(`lib/auth/session.ts`), jamais lus : tout le monde lit la même base de
contenu. Une nouvelle personne n'a pas besoin de sa propre base.

**Les sessions passent toutes par `getSessionUsername()`**
(`lib/auth/session.ts`), qui rend la chaîne écrite dans toutes les tables.

**Les migrations sont manuelles** (AGENTS.md) : modifier `lib/db/schema.ts`,
`npm run db:generate`, committer, puis migrer la production à la main avant de
déployer. Ajouter une table est sans danger.

**Cette version de Next est la 16.3.0**, différente de celle que les
assistants connaissent. Son guide (`node_modules/next/dist/docs/01-app/
02-guides/authentication.md`) recommande une bibliothèque d'authentification
plutôt qu'une solution maison.

## La conception

### La bibliothèque : Better Auth **[proposé]**

Elle figure dans la liste du guide de Next, et c'est la seule de cette liste
qui coche tout :

- **les comptes restent dans notre base**, par son adaptateur Drizzle — pas de
  service tiers qui détient les comptes, pas de prix au nombre d'inscrits ;
- **des invités** (son greffon « anonyme ») qu'on peut **rattacher ensuite** à
  un vrai compte ;
- Google, Discord et Apple intégrés, et le rattachement de plusieurs
  fournisseurs au même compte ;
- une limitation de débit intégrée, utile contre la création d'invités en
  boucle.

Les services hébergés de la liste (Clerk, Auth0, Stytch…) régleraient la
même chose, mais garderaient les comptes chez eux et facturent au nombre
d'inscrits.

**À vérifier avant d'écrire la première ligne** : la compatibilité de Better
Auth avec Next 16.3.0 et avec le client libsql de Turso ; le comportement
exact du rattachement d'un invité (que deviennent ses données, quel crochet
appeler). Ce sont des affirmations de mémoire, à confirmer dans sa
documentation.

### L'identité de jeu **[proposé]**

**Chaque compte reçoit, à sa création, une identité de jeu immuable**, sur le
modèle de la démonstration :

```
j:Léa|7f3a9c        un joueur, invité ou connecté
pierre, tony        les deux comptes d'aujourd'hui, inchangés
demo:Léa|a3f21c     l'historique de la démonstration, laissé tel quel
```

C'est **elle** qui est écrite dans les 18 colonnes, à la place de `username`,
et c'est elle que rend `getSessionUsername()`. Le compte Better Auth la porte
dans un champ supplémentaire (`identite`).

Ce choix évite toute migration des tables de jeu, et garde `playerName()`
pure : une nouvelle branche lit « Léa » dans `j:Léa|7f3a9c`, comme elle le
fait déjà pour `demo:`. Le suffixe aléatoire rend deux « Léa » distinctes.

**Ce que ça coûte :** le pseudo fait partie de la clé, donc **on ne peut pas
le changer** sans réécrire toutes les lignes du joueur. Dans la V1, il est
choisi une fois. Si le besoin vient, un script de renommage pourra réécrire
les 18 colonnes, à la main et avec une sauvegarde — c'est l'opération que
AGENTS.md soumet à l'accord de Pierre.

**L'alternative écartée :** une identité opaque (`j_7f3a9c`) et le pseudo dans
une table à part. Le pseudo deviendrait modifiable, mais `playerName()` aurait
besoin de la base, et chacun de ses appels — dans les classements, la
révélation, l'historique — devrait être repris.

### Le parcours de qui joue

1. **On arrive sur le jeu** : on peut jouer tout de suite. Un **pseudo** est
   demandé au premier geste qui en a besoin — rejoindre un salon, lancer une
   partie —, comme la démonstration demande un prénom aujourd'hui. Un compte
   invité est alors créé, avec son identité de jeu, et une session longue dans
   un cookie.
2. **On joue en invité** : historique, figure, album, statistiques sont gardés
   **sur cet appareil** — tant que le cookie vit.
3. **On se connecte** avec Google ou Discord, depuis l'écran du compte : le
   fournisseur est **rattaché au compte invité**. L'identité de jeu ne change
   pas, donc rien n'est déplacé : toute la progression suit.
4. **Sur un autre appareil**, se connecter avec le même fournisseur rend le
   même compte.

**Un invité qui se connecte avec un fournisseur déjà rattaché à un autre
compte** retrouve ce compte-là ; sa progression d'invité reste sur l'invité,
qui n'est pas fusionné. **[proposé]** — fusionner deux historiques n'a pas de
sens simple (deux figures, deux albums).

### Le pseudo **[proposé]**

- Choisi par la personne, **jamais repris du fournisseur** : Google donnerait
  un nom réel, affiché à tout le monde dans les salons.
- De 2 à 20 caractères, sans `:` ni `|` (séparateurs de l'identité, déjà
  retirés pour la démonstration par `makeDemoIdentity`).
- Un filtre de mots refusés, court et en français, sur le modèle de
  `prenomDeDemoRefuse` (`lib/auth/demo.ts`). Il ne sera jamais complet : c'est
  un premier tamis, pas une modération.
- Pas d'unicité exigée : le suffixe distingue les comptes.

### Ce qu'on demande aux fournisseurs **[proposé]**

**Le minimum : un identifiant stable, et rien d'autre.** Pas d'e-mail, pas de
photo, pas de nom. Moins on stocke, moins on a à protéger, à exporter et à
déclarer. Conséquence : on ne peut pas écrire aux joueurs. C'est voulu pour la
V1.

### Les administrateurs

`ADMINISTRATEURS` (`lib/auth/roles.ts`) contient des **identités de jeu** :
`pierre` et `tony` restent les leurs. Pierre et Tony gardent leur compte et
leur historique ; ils y **rattachent** un fournisseur (une manipulation
ponctuelle, par un script), puis la connexion par mot de passe
d'`AUTH_USERS` peut disparaître.

### La démonstration

Remplacée par l'accès invité, qui sert au même usage — essayer sans compte —
et garde la progression. Ce qu'il joue — le lot de démonstration ou le corpus —
reste à trancher : voir « Quelles questions jouent les invités et les
inscrits ». Le compte `demo` cesse d'être proposé à l'écran de
connexion. **Les lignes `demo:…` déjà en base restent** : c'est l'historique
des parties jouées.

Trois comportements propres à la démonstration sont à **rebrancher sur
l'invité** — ou à abandonner, au cas par cas :

- le quota de créations (`lib/securite/quota.ts`) : il vaut déjà pour tout
  non-administrateur depuis la 0.80.7 ;
- la mise à l'écart dans le matchmaking (`lib/multi/salle.ts:225`,
  `lib/multi/match.ts:190`, qui séparent les salons de démonstration des
  autres) : **[proposé]** l'abandonner, un invité joue avec tout le monde ;
- les thèmes cachés dans l'historique (`app/(menu)/historique/page.tsx:30`) :
  **[proposé]** les montrer aux invités.

### Quelles questions jouent les invités et les inscrits

**La démonstration ne lit jamais le corpus.** Elle joue un petit lot écrit à la
main (`lib/duel/demo-questions.ts`), et une dizaine de branches
`isDemoUsername` le décident : `lib/solo/queries.ts:137`, `lib/multi/salle.ts`
(lignes 114 et 408), `lib/multi/match.ts` (105, 272, 376),
`lib/quiz/matieres-du-salon.ts`, les pages Solo, Historique et Album. Le lot
est choisi d'après l'hôte d'un salon.

**À trancher par Pierre** (voir la fin) : les joueurs jouent-ils le lot de
démonstration ou le corpus de Hyphe ? Trente questions ne suffisent pas à un
public ; le corpus, lui, s'ouvre alors au public — avec les questions tirées
de la presse, et les signalements du public qui arriveront dans la file de
Pierre.

**Dans tous les cas, une garde côté serveur avant d'ouvrir l'inscription.**
L'écran ne propose que les matières de culture générale (`cg-*`), mais le
serveur accepte n'importe quel identifiant de matière : en mode manuel,
`resolveThemes` (`lib/multi/themes-du-match.ts:74-77`) transmet tel quel ce
que le navigateur envoie, y compris l'agrégat `base-de-connaissance`. Un
inscrit pourrait lire les questions de la base de connaissance de Pierre par
une requête fabriquée. **[proposé]** La base de connaissance reste réservée
aux administrateurs, et le serveur refuse toute matière hors `cg-*` à qui ne
l'est pas — un prérequis, comme la séparation des rôles.

### Supprimer son compte

Un bouton dans l'écran du compte, derrière une confirmation. **[proposé]** Le
compte Better Auth est supprimé, et l'identité de jeu est **anonymisée** dans
les 18 colonnes (`j:Léa|7f3a9c` → `supprime:7f3a9c`), sans effacer les lignes :
une partie multijoueur appartient aussi aux autres, et retirer un joueur
fausserait leur classement. `playerName()` affiche alors « Joueur supprimé ».

### Neutraliser un pseudo **[proposé]**

Le filtre laissera passer des pseudos offensants, et le pseudo fait partie de
la clé : sans rien faire, il resterait à vie dans les historiques et les
classements des autres. Un **geste d'administration** dans le mode debug le
neutralise : l'identité `j:<pseudo>|7f3a9c` devient `j:Joueur|7f3a9c` dans les
18 colonnes, comme la suppression de compte réécrit les siennes. Déclenché par
un administrateur, jamais automatiquement.

C'est une réécriture de colonnes : AGENTS.md la soumet à l'accord de Pierre.
Cet accord porte ici sur le mécanisme, donné une fois en validant ce document,
et non sur chaque neutralisation.

### Combien de temps on garde **[proposé]**

- Un compte connecté : tant qu'il existe.
- Un invité sans aucune activité depuis **douze mois** : anonymisé comme une
  suppression — ses lignes restent, sans son pseudo, pour ne pas fausser les
  classements des autres. `scripts/purger.ts` s'en charge, à côté des vieilles
  parties.

La page de confidentialité reprend ces deux durées.

### La page de confidentialité

Obligatoire pour Google, et pour toute inscription ouverte. Elle dit ce qui est
stocké (l'identité de jeu, le pseudo, l'identifiant du fournisseur, les
parties), pourquoi, combien de temps, et comment tout supprimer. Elle nomme les
sous-traitants : Vercel, Turso, et les fournisseurs de connexion. Un texte
court et vrai, en français.

### Les tables

Celles de Better Auth (comptes, sessions, rattachements aux fournisseurs,
vérifications), **dans la base de jeu**, ajoutées par une migration. Ajouter
des tables est sans danger ; la migration se fait à la main sur la production
avant de déployer, comme toutes les autres.

## Ce qui est laissé à qui construit

- Le découpage du code, le nom des fichiers et des composants.
- L'écran du compte et le dessin des boutons de connexion, dans le style du
  jeu.
- La durée de la session invitée, et celle d'une session connectée.
- Le contenu exact du filtre de pseudos.
- La manière de garder l'ancienne connexion par `AUTH_USERS` pendant la
  transition, puis de la retirer.

## L'ordre de marche proposé

0. **Avant tout : le domaine, et les deux gardes.** Un invité n'existe que par
   son cookie, et un cookie est lié au domaine : des invités créés sur
   `*.vercel.app` perdraient tous leur progression le jour où le domaine
   arrive — l'un des critères d'échec plus haut. Les adresses de retour de
   Google et de Discord se déclarent aussi sur le domaine, et l'écran de
   consentement de Google demande une page d'accueil et une page de
   confidentialité sur un domaine vérifié. **Le domaine doit donc être en
   place avant l'étape 2**, et les applications Google et Discord créées sur
   les comptes de Pierre — personne ne peut le faire à sa place. Les deux
   gardes : la séparation des rôles (faite, 0.80.7) et la base de connaissance
   réservée côté serveur (voir plus haut).
1. **Le socle** : Better Auth, ses tables, `getSessionUsername()` branché
   dessus, l'identité de jeu et sa branche dans `playerName()`. L'ancienne
   connexion reste en parallèle.
2. **L'invité** : le pseudo au premier geste, la session longue ; la
   démonstration disparaît de l'écran de connexion.
3. **Google et Discord**, et le rattachement d'un invité.
4. **L'écran du compte** : pseudo affiché, fournisseurs rattachés,
   suppression ; la page de confidentialité.
5. **La bascule des administrateurs** : rattacher un fournisseur à `pierre` et
   `tony`, puis retirer `AUTH_USERS`.

Chaque étape se livre seule, et passe la porte habituelle.

## Ce qui reste à trancher

Par ordre d'importance — chacune change ce qui se construit.

1. **Les joueurs jouent-ils le lot de démonstration ou le corpus de Hyphe ?**
   Voir « Quelles questions jouent les invités et les inscrits ». Et la base
   de connaissance reste-t-elle réservée, comme ce document le propose ?
2. **Quel domaine, et quand ?** Il conditionne l'ordre des étapes : rien
   d'invité ne doit sortir avant lui.
3. **Peut-on changer de pseudo ?** Ce document dit non pour la V1, parce que
   le pseudo fait partie de la clé. Un oui renverse la conception de
   l'identité : identité opaque, pseudo dans une table, `playerName()` qui a
   besoin de la base et la reprise de tous ses appels.
4. **Un âge minimal ?** Une inscription ouverte reçoit aussi des enfants. La
   réponse dit s'il faut un écran à l'arrivée, et ce qu'affirme la page de
   confidentialité.

Proposés sans attendre de réponse, à relire : la neutralisation d'un pseudo
par un administrateur, et la durée de conservation des invités (douze mois).
