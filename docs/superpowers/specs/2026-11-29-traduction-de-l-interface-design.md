# Traduire l'interface — conception

29 novembre 2026. Décidé avec Pierre ; ce document est la référence du chantier.

## Pourquoi

Le jeu sera traduit **pour les joueurs** : l'anglais d'abord, sans doute
l'espagnol ensuite, et à terme **tout** — l'interface, puis les questions.
Ce chantier-ci est **l'interface seule**. Les questions du corpus (3 885,
avec explications, astuces, notes, dessins) viendront dans un chantier à
part, plus tard.

Le site n'est pas encore ouvert au public : la traduction se fait **au fur
et à mesure**, visible tout de suite (choix C de Pierre). Un écran pas
encore traduit s'affiche en français à côté d'écrans en anglais, et c'est
admis pendant la traduction.

## Ce qui est décidé

- **La langue par défaut est celle du navigateur** (`Accept-Language`), si
  le jeu la propose ; sinon **l'anglais** — pas le français. Un navigateur
  allemand ou espagnol (tant que l'espagnol n'existe pas) reçoit l'anglais.
- **Un choix de la langue dans les Options**, qui l'emporte sur le
  navigateur et se garde.
- **Des dictionnaires maison, en TypeScript** (approche 1, voir plus bas).
- **Pas d'adresses par langue** (`/en/...`).

## Buts, non-buts, anti-buts

**Buts**
- Tout texte de l'interface montré à qui joue passe par un dictionnaire :
  menus, écrans de partie (Solo, Multijoueur, Battle Royale), Options,
  connexion et inscription, tuto, Statistiques, Album, signalements, écrans
  d'erreur, annonces pour lecteur d'écran (`aria-label`, `RouteAnnouncer`),
  titre et description de la page.
- L'anglais complet pour l'interface.
- Ajouter l'espagnol, plus tard, revient à écrire `es.ts` — rien d'autre.
- Les dates et nombres suivent la langue (`"fr-FR"` est écrit en dur à
  cinq endroits aujourd'hui).
- L'attribut `<html lang>` suit la langue (aujourd'hui `lang="fr"` en dur) :
  les lecteurs d'écran prononcent avec la bonne voix.

**Non-buts (ce chantier)**
- Le corpus de questions, leurs explications, astuces, notes ; les
  étiquettes des dessins (`lib/dessins/`), qui appartiennent aux questions.
- Le **mode debug** (Corpus, Astuces, Système…) : réservé à Pierre et Tony,
  il reste en français.
- Le **journal des nouveautés** (`lib/changelog.ts`) : écrit chaque jour,
  en français ; il reste en français pour l'instant.
- Les noms de code, commentaires et identifiants : le code reste en
  français côté métier.

**Anti-buts (ce qui serait un échec même si ça « marche »)**
- Une page qui s'affiche en français puis bascule en anglais au chargement.
- Une traduction manquante qui passe inaperçue : on doit toujours savoir ce
  qui reste à traduire.
- Une phrase anglaise qui genre qui joue (« he », « his », « guys ») : le
  jeu ne parle de personne par un pronom, en anglais comme en français
  (AGENTS.md, « L'écriture »).
- Les parcours Playwright qui cassent parce que leur navigateur annonce
  l'anglais.

## Approches considérées

1. **Dictionnaires maison en TypeScript** — *retenue par Pierre.* `fr.ts`
   est la référence ; `en.ts`, `es.ts` en reprennent la forme. Les phrases
   à paramètres et les pluriels sont des fonctions typées. Le compilateur
   connaît chaque clé ; un test liste ce qui reste à traduire. Sans
   dépendance, dans le style du dépôt. Coût : chaque texte quitte son
   composant.
2. **next-intl** — le standard, pluriels ICU prêts ; mais compatibilité
   incertaine avec Next 16.3 et `proxy.ts`, et le JSON perd le typage des
   phrases à paramètres.
3. **Le texte français comme clé** (`t("Jouer")`) — migration légère, mais
   une retouche du français casse sa traduction en silence, un même mot à
   deux sens n'a qu'une traduction, et les pluriels sont maladroits.

Écartées d'emblée : les adresses `/en/...` (le référencement ne sert à rien
derrière une connexion ; toutes les routes et les parcours à déplacer).

## La forme

### Les dictionnaires — `lib/i18n/`

- `fr.ts` : un objet rangé par écran (`menu`, `solo`, `multi`, `royale`,
  `options`, `connexion`, `tuto`, `stats`, `album`, `erreurs`, `commun`…).
  Son type, `Dictionnaire`, est déduit de lui.
- Une valeur est une chaîne, ou une **fonction** pour ce qui dépend d'un
  paramètre : `repond: (pseudo: string) => \`${pseudo} répond\``,
  `joueurs: (n: number) => …`. Les pluriels passent par `Intl.PluralRules`
  de la langue, pas par un `n > 1` qui ne vaut que pour le français.
- `en.ts` (puis `es.ts`) est un `Traduction` : le même arbre, **chaque
  feuille facultative**. Une feuille absente retombe sur le français —
  c'est ce qui permet le « au fur et à mesure ».
- Une fonction `dictionnaire(langue)` rend l'arbre complet, fusionné sur le
  français.

### La langue — cookie, lu par le serveur

- Un cookie `langue` (`fr`, `en`, plus tard `es`) — pas le `localStorage`
  des autres réglages, que le serveur ne voit pas : c'est la condition pour
  qu'une page arrive directement dans la bonne langue.
- Sans cookie : `Accept-Language`, rapproché des langues disponibles ;
  rien de proposé → `en`.
- Une fonction serveur `langueDeLaRequete()` (cookie, puis en-tête) sert le
  layout racine et tout composant serveur.
- Les composants client lisent la langue d'un contexte React posé par le
  layout racine. **Le serveur ne passe que le code de langue** : un
  dictionnaire contient des fonctions, qui ne traversent pas la frontière
  serveur → client. Le module client importe les dictionnaires lui-même.
- Changer de langue dans les Options écrit le cookie et rafraîchit la
  page (`router.refresh()`), sans recharger le jeu.

### Le choix dans les Options

Dans la rubrique **Affichage** (« plein écran · taille du texte · langue »),
une liste des langues, **chacune écrite dans sa propre langue** (« Français »,
« English », « Español ») : qui ne lit pas la langue actuelle retrouve la
sienne.

### Ce qui garde le chantier

- **Typage** : `fr.ts` fait foi ; une clé inventée dans un composant ne
  compile pas.
- **Un test de complétude** qui liste les feuilles absentes d'`en.ts`. Il
  ne fait pas échouer la poussée pendant la traduction : il imprime ce qui
  reste. Une seconde assertion, elle bloquante, refuse une feuille d'`en.ts`
  qui **n'existe pas** dans `fr.ts` (une clé orpheline, restée après une
  retouche du français).
- **Un test de fuite** : aucun texte français affiché ne reste écrit en dur
  dans un composant d'un écran déclaré traduit. La liste des écrans traduits
  grandit avec le chantier.
- **L'écriture épicène** : `lib/a11y/inclusive.test.ts` lit déjà les sources,
  donc `fr.ts` ; il gagne une liste anglaise (`\bhe\b`, `\bshe\b`, `\bhis\b`,
  `\bher\b`, `\bguys\b`…) appliquée à `en.ts`.
- **Les parcours** : `playwright.config.ts` fixe `locale: "fr-FR"` pour les
  deux moteurs — leurs 394 sélecteurs sont en français, et un navigateur
  de test annonce l'anglais par défaut. Un parcours court vérifie le
  basculement en anglais (choix dans les Options → le menu change, `lang`
  aussi, sans rechargement complet).

### Ce que le serveur dit

Les routes d'API répondent déjà par des **codes** (`unauthorized`,
`not_found`) : bon modèle. Toute phrase qu'une action serveur rend pour
l'écran, ou qu'une partie partagée diffuse à plusieurs joueurs (qui peuvent
ne pas avoir la même langue), devient un **code et ses paramètres**, mis en
phrase chez qui la lit. Jamais une phrase composée côté serveur dans la
langue d'un seul.

## L'ordre

Le cadre d'abord, puis les écrans dans l'ordre où on les rencontre :

1. Le cadre : `lib/i18n/`, cookie, détection, contexte, `<html lang>`, choix
   dans les Options et sur l'écran de connexion, `locale` des parcours,
   tests de complétude et d'écriture, formats de date, noms des matières.
2. Connexion et inscription, menu, barre système, menu pause, écrans
   d'erreur.
3. Solo.
4. Multijoueur.
5. Battle Royale.
6. Options (le reste), tuto, Statistiques, Album, signalements, stickers.

Chaque étape part en production quand elle est verte, avec sa ligne de
journal ; l'anglais avance écran par écran.

## Tranché après relecture (choix de Claude, à corriger au besoin)

- **Les noms des matières sont de l'interface.** Ils viennent de la base
  (`entity_type.name`, via `listQuizThemes()`), mais on les voit sur chaque
  sélecteur, bandeau de manche et dans les Statistiques. `en.ts` porte un
  dictionnaire `matieres` rangé par **slug** (`cg-histoire` → « History ») ;
  une matière absente garde son nom de la base. Le test de complétude
  compare ce dictionnaire aux matières de la base de questions locale, quand
  elle est là.
- **`<html lang>` suit la langue choisie**, même pendant la traduction : un
  texte de repli en français sera lu avec une voix anglaise tant que son
  écran n'est pas traduit. Admis parce que le site n'est pas ouvert ; la
  traduction écran par écran le résorbe. Marquer chaque repli en
  `lang="fr"` compliquerait tout le cadre pour un état provisoire.
- **Les questions de démonstration** (`lib/duel/demo-questions.ts`) sont du
  contenu : elles suivent le corpus, dans le chantier des questions.
- **Un choix de la langue sur l'écran de connexion**, en plus des Options :
  le menu pause y est masqué, et qui arrive avec un navigateur dans une
  langue qu'il ne lit pas doit pouvoir changer avant de se connecter. Un
  petit sélecteur discret, mêmes libellés (« Français », « English »).
- **Les titres d'autocollants** gardés en base (`autocollant_gagne.titre`,
  en français) servent de clé vers leur traduction : aucune colonne
  réécrite.

## Laissé à qui construit

- Le découpage exact des dictionnaires par écran, et les noms des clés.
- Le nom du cookie et sa durée (un an, `SameSite=Lax`, lisible du client).
- La bibliothèque de rapprochement `Accept-Language` : une petite fonction
  maison suffit (deux ou trois langues, préfixe `en-US` → `en`).
- Les textes anglais eux-mêmes : écrits par Claude, avec la même exigence
  d'écriture que le français ; Pierre relit quand il veut.
