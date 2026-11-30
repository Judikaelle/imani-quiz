# Traduire l'interface — plan de travail

> **Pour qui exécute :** sous-compétence requise — superpowers:subagent-driven-development (recommandée) ou superpowers:executing-plans, tâche par tâche. Les étapes se cochent (`- [ ]`).

**But :** l'interface du jeu en anglais, écran par écran, avec un cadre prêt pour l'espagnol.

**Architecture :** des dictionnaires TypeScript dans `lib/i18n/` (`fr.ts` fait référence, `en.ts` partiel retombe sur le français), la langue dans un cookie lu par le serveur (repli : `Accept-Language`, puis l'anglais), un contexte React qui ne reçoit que le code de langue, et les écrans migrés un à un.

**Pile :** Next 16.3 (App Router, `proxy.ts`), React 19.2, TypeScript, `node:test` via `tsx --test`, Playwright.

**Conception :** [`docs/superpowers/specs/2026-11-29-traduction-de-l-interface-design.md`](../specs/2026-11-29-traduction-de-l-interface-design.md) — la lire avant toute tâche.

## Contraintes globales

- Langues : `fr`, `en` ; l'espagnol (`es`) viendra plus tard et ne doit demander qu'un fichier `es.ts` et une entrée dans `LANGUES`.
- Par défaut : la langue du navigateur si proposée, **sinon `en`** — jamais `fr` en repli.
- Une feuille absente d'`en.ts` affiche le français (traduction au fur et à mesure, visible tout de suite).
- Aucune dépendance ajoutée.
- Le mode debug, le journal des nouveautés, le corpus, les dessins et les questions de démonstration restent en français.
- L'anglais ne parle de personne par un pronom (pas de he/she/his/her/him, pas de « guys ») ; on demande un **pseudo**, jamais un prénom (« first name »).
- Les noms de langues s'écrivent chacun dans sa langue : « Français », « English ».
- Les noms de code restent en français côté métier (AGENTS.md, « L'écriture »).
- Chaque livraison : une entrée dans `lib/changelog.ts` (`npm run journal` donne date et numéro), la version reportée dans `package.json`, `npm install --package-lock-only`, commit, `git push` (hook ~20 min, refusé si un jeu tourne), `npm run deployer`, puis lire la version servie.
- Un test ne compte que vu rouge sans son correctif : retirer, relancer, voir échouer, remettre.
- Toute session de navigateur commence par couper le son (les trois clés `localStorage` d'AGENTS.md).

## Points d'attention

1. **Un cookie de langue inconnu ou trafiqué** (`de`, `""`, `<script>`) : ignoré, on passe à `Accept-Language` puis à `en` — test dans la tâche 1.
2. **Des en-têtes `Accept-Language` réels** (`en-US,en;q=0.9`, `fr;q=0.3, en;q=0.8`, `*`, vide, `es-ES` tant que `es` n'existe pas) : le poids `q` décide, une région se réduit à sa langue, rien de proposé → `en` — tests dans la tâche 1.
3. **Changer de langue en pleine partie** (Options par le menu pause, au milieu d'un Multijoueur) : `router.refresh()` ne doit faire perdre ni la partie ni la connexion — vérifié à l'œil dans la tâche 3 et dit tel quel.
4. **Deux joueurs de langues différentes à la même table** : aucune phrase composée côté serveur ne doit être diffusée — codes et paramètres seulement, mis en phrase chez qui lit. Vérifié dans chaque tâche de migration (étape « phrases du serveur »).
5. **Une erreur d'hydratation** si le serveur et le client ne s'accordent pas sur la langue ou le format d'une date : le parcours de la tâche 3 vérifie l'absence d'erreur d'hydratation dans la console après bascule.

---

## Livraison 0.90.0 — le cadre (tâches 1 à 5, un seul envoi)

### Task 1: les langues et les dictionnaires

**Fichiers :**
- Créer : `lib/i18n/langues.ts`, `lib/i18n/fr.ts`, `lib/i18n/en.ts`, `lib/i18n/types.ts`, `lib/i18n/dictionnaire.ts`, `lib/i18n/pluriel.ts`
- Tests : `lib/i18n/langues.test.ts`, `lib/i18n/dictionnaire.test.ts`, `lib/i18n/pluriel.test.ts`

**Interfaces :**
- Produit :
  - `LANGUES = ["fr", "en"] as const`, `type Langue`, `LANGUE_DE_REPLI: Langue = "en"`, `NOMS_DES_LANGUES: Record<Langue, string>`, `COOKIE_LANGUE = "tq-langue"`, `LOCALE_INTL: Record<Langue, string>` (`fr` → `"fr-FR"`, `en` → `"en"`), `estLangue(x: unknown): x is Langue`, `choisirLangue(cookie: string | undefined, acceptLanguage: string | null): Langue` — dans `langues.ts`.
  - `fr` (objet rangé par écran ; pour commencer : `commun`, `langue`, `meta`) et `type Dictionnaire = typeof fr` — dans `fr.ts`.
  - `type Traduction` : l'arbre de `Dictionnaire`, chaque feuille facultative ; une fonction est une feuille — dans `types.ts`.
  - `en: Traduction` — dans `en.ts`.
  - `dictionnaire(langue: Langue): Dictionnaire` (fusion profonde sur `fr`, mémorisée par langue), `feuillesManquantes(t: Traduction): string[]`, `feuillesOrphelines(t: Traduction): string[]` (chemins pointés `"menu.jouer"`) — dans `dictionnaire.ts`.
  - `pluriel(langue: Langue, n: number, formes: { one?: string; few?: string; many?: string; other: string }): string` via `Intl.PluralRules(LOCALE_INTL[langue])`, `#` remplacé par `n` — dans `pluriel.ts`.

Clés de départ de `fr` (et leur anglais dans `en`) : `meta.titre` « Tricky Quiz », `meta.description` « Quiz à plusieurs, en temps réel » / « Real-time multiplayer quiz » ; `langue.titre` « Langue » / « Language » ; `langue.aide` « La langue de l'interface. Les questions restent en français pour l'instant. » / « The interface language. Questions are still in French for now. ».

- [ ] **Étape 1 : écrire les tests qui échouent**

```ts
// langues.test.ts
assert.equal(choisirLangue("en", "fr-FR"), "en");                 // le cookie l'emporte
assert.equal(choisirLangue(undefined, "fr-FR,fr;q=0.9"), "fr");
assert.equal(choisirLangue(undefined, "en-US,en;q=0.9"), "en");
assert.equal(choisirLangue(undefined, "fr;q=0.3, en;q=0.8"), "en"); // le poids décide
assert.equal(choisirLangue(undefined, "de-DE,de;q=0.9"), "en");     // rien de proposé → en
assert.equal(choisirLangue(undefined, "es-ES"), "en");              // es n'existe pas encore
assert.equal(choisirLangue(undefined, "*"), "en");
assert.equal(choisirLangue(undefined, null), "en");
assert.equal(choisirLangue("de", "fr-FR"), "fr");                   // cookie inconnu ignoré
assert.equal(choisirLangue("<script>", null), "en");
assert.equal(NOMS_DES_LANGUES.fr, "Français"); assert.equal(NOMS_DES_LANGUES.en, "English");

// dictionnaire.test.ts
assert.equal(dictionnaire("en").langue.titre, "Language");
assert.equal(dictionnaire("fr").langue.titre, "Langue");
// repli : une feuille absente d'une traduction rend le français
assert.equal(fusionner(fr, { langue: {} }).langue.titre, "Langue");
assert.deepEqual(feuillesOrphelines({ langue: { inexistante: "x" } } as never), ["langue.inexistante"]);
assert.ok(feuillesManquantes({}).includes("langue.titre"));
assert.deepEqual(feuillesOrphelines(en), []);

// pluriel.test.ts
assert.equal(pluriel("fr", 0, { one: "# point", other: "# points" }), "0 point");   // 0 est singulier en français
assert.equal(pluriel("en", 0, { one: "# point", other: "# points" }), "0 points");
assert.equal(pluriel("en", 1, { one: "# point", other: "# points" }), "1 point");
```

`fusionner(ref, t)` est exportée de `dictionnaire.ts` pour ce test.

- [ ] **Étape 2 : lancer, voir échouer** — `npx tsx --test lib/i18n/*.test.ts` → échec « Cannot find module ».
- [ ] **Étape 3 : écrire les six modules.** `choisirLangue` : cookie valide d'abord ; sinon découper `Accept-Language` sur `,`, lire `;q=` (1 par défaut), réduire `en-US` à `en`, trier par poids décroissant, prendre la première langue de `LANGUES` ; sinon `LANGUE_DE_REPLI`.
- [ ] **Étape 4 : relancer, tout vert.**
- [ ] **Étape 5 : mutation** — faire rendre `"fr"` au repli de `choisirLangue`, voir rouge ; supprimer le tri par poids, voir rouge ; remettre.
- [ ] **Étape 6 : commit** — `git add lib/i18n && git commit -m "Pose les dictionnaires de langue"`.

### Task 2: la langue de la requête, le contexte, `<html lang>`

**Fichiers :**
- Créer : `lib/i18n/serveur.ts`, `components/i18n/fournisseur-de-langue.tsx`
- Modifier : `app/layout.tsx` (l. 52-56 `metadata` → `generateMetadata`, l. 64 `lang="fr"`, envelopper le contenu du `<body>`)

**Interfaces :**
- Consomme : `choisirLangue`, `COOKIE_LANGUE`, `dictionnaire` (tâche 1).
- Produit :
  - `langueDeLaRequete(): Promise<Langue>` (lit `cookies()` et `headers()` de `next/headers`) et `traductions(): Promise<Dictionnaire>` — dans `serveur.ts`, pour les composants serveur et les actions.
  - `FournisseurDeLangue({ langue, children })`, `useLangue(): Langue`, `useT(): Dictionnaire` — dans le composant client ; il importe `dictionnaire` lui-même (le serveur ne passe que le code : un dictionnaire porte des fonctions).

- [ ] **Étape 1 : brancher le layout** — `const langue = await langueDeLaRequete()`, `<html lang={langue}>`, `<FournisseurDeLangue langue={langue}>` autour de tout ce qui est dans `<body>` ; `generateMetadata()` rend `meta.titre` et `meta.description` de `traductions()`.
- [ ] **Étape 2 : vérifier la construction** — `npm run build` passe. Comparer la table des routes à celle d'avant (`git stash` pour l'avoir) : lire le cookie rend le layout dynamique ; noter dans le commit les routes passées de statique à dynamique, s'il y en a.
- [ ] **Étape 3 : commit** — `git commit -m "Lit la langue de la requête et la pose sur la page"`.

Pas de test unitaire ici : le branchement est éprouvé par le parcours de la tâche 3.

### Task 3: choisir sa langue — Options et écran de connexion

**Fichiers :**
- Créer : `lib/i18n/changer.ts`, `components/i18n/choix-de-la-langue.tsx`, `e2e/langue.spec.ts`
- Modifier : `components/quiz/options/sections.tsx` (`SectionAffichage`, l. 90 : ajouter le choix en tête), `lib/options/rubriques.ts` (`quoi` d'`affichage` : « plein écran · taille du texte · langue »), `app/login/page.tsx` (petit sélecteur sous la carte de connexion), `playwright.config.ts` (`use.locale: "fr-FR"`, l. 126)

**Interfaces :**
- Consomme : `LANGUES`, `NOMS_DES_LANGUES`, `COOKIE_LANGUE`, `useLangue`, `useT`.
- Produit : `ecrireLangue(langue: Langue): void` (pose `tq-langue`, un an, `path=/`, `SameSite=Lax`) ; `ChoixDeLaLangue({ compact?: boolean })` qui écrit puis appelle `router.refresh()`.

- [ ] **Étape 1 : fixer les parcours en français** — `locale: "fr-FR"` dans `use`. Lancer `npm run e2e -- e2e/navigation.spec.ts --project=chromium` : vert.
- [ ] **Étape 2 : écrire le parcours qui échoue** — `e2e/langue.spec.ts` :
  - `seConnecter(page)` ; ouvrir Options › Affichage ; cliquer « English » ; attendre `html[lang="en"]` ; le titre de la rubrique se lit « Language » ; aucun message de console contenant `hydrat` ; recharger → toujours `lang="en"` (le cookie tient).
  - Un second cas : contexte `locale: "de-DE"` sans cookie → `/login` a `lang="en"` ; cliquer « Français » sur la page de connexion → `lang="fr"`.
- [ ] **Étape 3 : lancer, voir échouer** — `npm run e2e -- e2e/langue.spec.ts --project=chromium` → « English » introuvable.
- [ ] **Étape 4 : écrire `changer.ts` et `ChoixDeLaLangue`** ; une liste de boutons au style des autres réglages (`Toggle`/choix de la taille du texte), chaque langue dans sa langue, la courante marquée `aria-pressed`.
- [ ] **Étape 5 : relancer, vert sur les deux moteurs** (`--project=firefox` aussi).
- [ ] **Étape 6 : vérifier à l'œil le changement en pleine partie** — dans le navigateur intégré, son coupé, lancer un Multijoueur contre un bot, ouvrir le menu pause › Options › English, revenir : la partie continue. Dire le résultat dans le compte rendu (non testable par parcours, voir point d'attention 3).
- [ ] **Étape 7 : commit** — `git commit -m "Laisse choisir la langue, dans les Options et à la connexion"`.

### Task 4: les garde-fous et les dates

**Fichiers :**
- Créer : `lib/i18n/completude.test.ts`, `lib/i18n/ecrans-traduits.ts`, `lib/i18n/fuite.test.ts`
- Modifier : `lib/a11y/inclusive.test.ts`, `lib/heure-locale.ts` (l. 16-17), `components/ui/date-locale.tsx`, `components/menu/journal-filtrable.tsx` (l. 22)

**Interfaces :**
- Consomme : `feuillesManquantes`, `feuillesOrphelines`, `LOCALE_INTL`, `useLangue`.
- Produit :
  - `ECRANS_TRADUITS: readonly string[]` — les fichiers (chemins depuis la racine) dont tout le texte affiché passe par un dictionnaire ; vide au départ, chaque tâche de migration l'allonge.
  - `dateLisible(ms, options, timeZone?, langue: Langue = "fr")`.

- [ ] **Étape 1 : écrire les tests**
  - `completude.test.ts` : `feuillesOrphelines(en)` vide (**bloquant**) ; `feuillesManquantes(en)` imprimé par `console.log` avec son compte (« 312 feuilles à traduire en anglais »), **non bloquant**.
  - `fuite.test.ts` : pour chaque fichier d'`ECRANS_TRADUITS`, sans commentaires, aucun nœud de texte JSX contenant une lettre (`/>\s*[^<>{}\s][^<>{}]*\p{L}[^<>{}]*</u`) ni attribut `label|title|aria-label|placeholder|hint|alt` en chaîne littérale contenant une lettre. Un cas témoin : une chaîne fixée dans le test (`'<p>Jouer</p>'`) doit être signalée par la fonction de détection, exportée pour ça.
  - `inclusive.test.ts` : un test « aucune tournure genrée dans les traductions » qui lit `lib/i18n/en.ts` avec `TOURNURES_EN = [/\bhe\b/i, /\bshe\b/i, /\bhis\b/i, /\bhim\b/i, /\bher\b/i, /\bhers\b/i, /\bguys\b/i, /\bfirst name\b/i, /\bladies and gentlemen\b/i]`.
- [ ] **Étape 2 : voir chacun rouge** — une feuille orpheline ajoutée à `en.ts`, « his » glissé dans une valeur, `components/ui/signature.tsx` ajouté à `ECRANS_TRADUITS` : trois rouges ; retirer.
- [ ] **Étape 3 : les dates** — `dateLisible` formate avec `LOCALE_INTL[langue]` ; `DateLocale` passe `useLangue()` ; `journal-filtrable.tsx` garde `"fr-FR"` (le journal reste en français, conception). `npm test` vert.
- [ ] **Étape 4 : commit** — `git commit -m "Garde la traduction : orphelines, fuites, écriture épicène en anglais"`.

### Task 5: les noms des matières

**Fichiers :**
- Modifier : `lib/i18n/fr.ts` / `en.ts` (branche `matieres`, rangée par slug), `components/quiz/matieres-picker.tsx` (l. 74, 191), et chaque écran qui affiche `theme.name` (`grep -rn "\.name" components | grep -i "theme\|matiere"`)
- Créer : `lib/i18n/matieres.ts`, `lib/i18n/matieres.test.ts`

**Interfaces :**
- Produit : `nomDeMatiere(slug: string, nomDeLaBase: string, langue: Langue): string` — la traduction si `en.matieres[slug]` existe, sinon le nom de la base (le français, qui fait foi pour les matières).

`fr.matieres` reste vide : le français vient de la base. `en.matieres` porte un slug par matière de la base de questions locale (`npx tsx --env-file=.env.local -e` sur `listQuizThemes()` pour la liste, ou la lire dans `data/questions.db`).

- [ ] **Étape 1 : test** — `nomDeMatiere("cg-histoire", "Histoire", "en") === "History"` ; `nomDeMatiere("cg-inconnue", "Inconnue", "en") === "Inconnue"` ; `nomDeMatiere("cg-histoire", "Histoire", "fr") === "Histoire"`. Et, si `data/questions.db` existe, chaque slug `cg-*` de la base a son entrée dans `en.matieres` (sinon le test se dit sauté).
- [ ] **Étape 2 : voir rouge, écrire, voir vert, muter** (rendre toujours le nom de la base → rouge).
- [ ] **Étape 3 : brancher les écrans** (Solo, Multi, Royale, bandeau de manche, Statistiques).
- [ ] **Étape 4 : livrer la 0.90.0** — entrée de journal (type `ajout`) : « Le jeu parle anglais » — choix de la langue dans Options › Affichage et à la connexion, langue du navigateur par défaut, anglais sinon, interface traduite au fil des prochaines versions, questions en français pour l'instant. Version, verrou, commit, push, déploiement, version servie lue.

---

## Procédure de migration d'un écran (tâches 6 à 10)

Pour chaque fichier de la tâche :

1. **Déplacer** chaque texte affiché (nœuds JSX, `aria-label`, `title`, `placeholder`, `label`/`hint` des réglages, textes des constantes `lib/` montrées à l'écran) vers la branche de l'écran dans `fr.ts`, **mot pour mot** ; le composant lit `useT()` (client) ou `await traductions()` (serveur).
2. **Phrases à paramètres** : une fonction (`repond: (pseudo: string) => …`) ; **pluriels** : `pluriel(...)`, jamais `n > 1`.
3. **Phrases du serveur** : chercher dans les actions et routes de l'écran ce qui rend une phrase (`erreur: "…"`, `message: "…"`). La remplacer par un code (`"trop-d-essais"`) que l'écran met en phrase. Rien de composé côté serveur dans la langue d'une seule personne.
4. **Traduire** la branche dans `en.ts` : anglais naturel de jeu, court (les tuiles et boutons ont la place du français, pas plus), sans pronom pour une personne, « nickname » pour pseudo.
5. **Allonger `ECRANS_TRADUITS`** des fichiers migrés.
6. **Vérifier** : `npm test` (fuite, orphelines, épicène), `npm run lint`, les parcours de l'écran en Chromium (`npm run e2e -- e2e/<écran>.spec.ts --project=chromium`) — toujours en français, ils ne doivent pas bouger. Puis, dans le navigateur intégré, son coupé, l'écran en anglais : rien ne déborde, aucune clé brute affichée ; une capture dans le compte rendu.
7. **Livrer** : une entrée de journal (« L'écran X en anglais »), version (dernier chiffre), verrou, commit, push, déploiement, version servie.

### Task 6: connexion, menu, barre système, menu pause, erreurs — 0.90.1

Fichiers : `app/login/page.tsx`, `components/auth/login-form.tsx`, `app/login/actions.ts` + `lib/auth/connexion.ts` (erreurs l. 42-58 → codes : `trop-d-essais`, `identifiants-incorrects`, `pseudo-manquant`, et le refus de pseudo), `app/(menu)/layout.tsx`, `app/(menu)/page.tsx`, `app/(menu)/jouer/page.tsx`, `components/menu/liste-du-menu.tsx`, `components/menu/rejoindre-une-table.tsx`, `components/menu/pastille-nouveautes.tsx`, `components/ui/*.tsx` (sauf `date-locale.tsx`, `icons.tsx`), `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`, `lib/nav/routes.ts` (noms annoncés par `RouteAnnouncer`).

`global-error.tsx` remplace le layout racine : sans contexte, il lit la langue de `document.documentElement.lang`.

Test propre à la tâche : `lib/auth/connexion.test.ts` attend désormais des codes ; voir rouge avec l'ancienne phrase.

### Task 7: Solo — 0.90.2

Fichiers : `app/(menu)/solo/page.tsx`, `app/solo/[id]/page.tsx`, `app/solo/[id]/recap/page.tsx`, `components/solo/*.tsx`, et les pièces de `components/quiz/` qu'il monte : `matieres-picker.tsx`, `choix-du-rythme.tsx`, `tour-de-question.tsx`, `crans.tsx`, `astuce-en-valeur.tsx`, `explication-saillante.tsx`, `explication-sourcee.tsx`, `annonce-vivante.tsx`, `time-announcer.tsx`, `portes-de-jeu.tsx`, `bilan-panels.tsx`, `components/signalement/*.tsx`.

### Task 8: Multijoueur — 0.90.3

Fichiers : `app/(menu)/multi/page.tsx`, `app/(menu)/multi/match/page.tsx`, `app/multi/**`, `app/rejoindre/[code]/page.tsx`, `components/multi/*.tsx`, `components/quiz/reveal/*.tsx`, `components/quiz/tuto-des-points.tsx`, `components/figure/menu-emotes.tsx`, `components/figure/bulle-d-emote.tsx`, et les libellés de `lib/multi/` montrés à l'écran (formats, règles, podium).

Point d'attention 4 en tête : relire `lib/multi/*.ts` et les routes `app/api/multi/**` pour toute phrase diffusée à la table.

### Task 9: Battle Royale — 0.90.4

Fichiers : `app/(menu)/royale/page.tsx`, `app/royale/[id]/page.tsx`, `components/royale/*.tsx`, et les libellés de la royale tenus dans `lib/` (`grep -rln royale lib --include=*.ts | grep -v test`) montrés à l'écran. Même relecture des phrases diffusées.

### Task 10: le reste — 0.90.5

Fichiers : `app/(menu)/options/page.tsx`, `components/quiz/options/*.tsx`, `lib/options/rubriques.ts`, `components/quiz/choix-de-l-arrivee.tsx`, `components/quiz/gamepad-diagnostic.tsx`, `app/(menu)/historique/**`, `components/historique/*.tsx`, `components/album/*.tsx`, `components/stickers/*.tsx` (titres d'autocollants : clé = le titre français gardé en base, `autocollant_gagne.titre` — aucune colonne réécrite), `components/figure/atelier.tsx`, `components/figure/bouton-de-figure.tsx`, `app/(menu)/a-propos/page.tsx` + `lib/a-propos.ts`, le tuto (`lib/tuto/`).

`app/(menu)/nouveautes/page.tsx` : le cadre de la page se traduit, les entrées du journal restent en français.

À la fin : `feuillesManquantes(en)` doit être vide ; passer le test de complétude en **bloquant** pour l'anglais, et le dire dans le journal (« l'interface entière est en anglais »).

### Task 11: le drapeau de langue dans la barre du haut — avec la 0.90.1

Demandé par Pierre le 30 novembre 2026 : un accès direct à la langue, par un drapeau, dans la barre du haut (à côté du volume), sur tous les écrans où la barre s'affiche — connexion comprise.

**Fichiers :**
- Créer : `components/i18n/drapeaux.tsx` (drapeaux en **SVG**, pas en emoji : Chrome et Edge sous Windows affichent les drapeaux emoji en lettres), `components/i18n/menu-des-langues.tsx`
- Modifier : `components/ui/system-bar.tsx` (le bouton, à côté du volume), `app/login/page.tsx` (retirer le sélecteur compact sous la carte : le drapeau de la barre le remplace), `lib/i18n/fr.ts` / `en.ts` (libellés du bouton), `e2e/langue.spec.ts`
- Test : `components/i18n/menu-des-langues.test.tsx` ou `lib/i18n/…test.ts` selon le motif des tests de composants du dépôt

**Décisions de Pierre :** l'anglais porte le drapeau du **Royaume-Uni** ; le français celui de la France. Le bouton montre le drapeau de la langue courante ; un clic ouvre **un petit menu déroulant** qui liste chaque langue par son drapeau **et son nom écrit dans sa langue** (« Français », « English »).

**Interfaces :**
- Consomme : `LANGUES`, `NOMS_DES_LANGUES`, `useLangue`, `useT`, `ecrireLangue` (lib/i18n/changer.ts) puis `router.refresh()` comme `ChoixDeLaLangue`.
- Produit : `DRAPEAUX: Record<Langue, (props: { className?: string }) => JSX.Element>` ; `MenuDesLangues()`.

- [ ] **Étape 1 : parcours qui échoue** — dans `e2e/langue.spec.ts`, remplacer le passage par les boutons de la page de connexion : contexte `de-DE` → `/login` a `lang="en"` ; ouvrir le bouton de langue de la barre (nom accessible « Language: English ») ; choisir « Français » → `lang="fr"`, et le bouton se nomme « Langue : Français ». Le voir rouge.
- [ ] **Étape 2 : drapeaux SVG** — tricolore français (bleu `#0055A4`, blanc, rouge `#EF4135`) ; Union Jack simplifié lisible à 20 px ; un `aria-hidden` sur chaque SVG (le nom vient du bouton).
- [ ] **Étape 3 : le menu** — bouton `aria-haspopup="menu"` / `aria-expanded` ; menu `role="menu"`, entrées `role="menuitemradio"` avec `aria-checked` sur la courante, chaque nom porte `lang={l}` ; Échap et un clic à côté le ferment ; atteignable à la manette comme les autres boutons de la barre (reprendre leur mécanique) ; même habillage que les boutons voisins (volume, plein écran).
- [ ] **Étape 4 : retirer le sélecteur compact de `/login`** ; garder celui d'Options › Affichage.
- [ ] **Étape 5 : vérifier** — `npm test`, `npm run lint`, `e2e/langue.spec.ts` et `e2e/navigation.spec.ts` en Chromium ; une capture de la barre, menu ouvert, en français et en anglais.
- [ ] **Étape 6 : journal** — ajouter le drapeau à l'entrée de la 0.90.1 (pas de nouvelle version), commit.
