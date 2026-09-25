# Battle Royale — étape 1 : le moteur

> **Pour les agents :** SOUS-COMPÉTENCE REQUISE — utiliser `superpowers:subagent-driven-development` (recommandé) ou `superpowers:executing-plans` pour dérouler ce plan tâche par tâche. Les étapes sont des cases à cocher (`- [ ]`).

**But :** poser les règles d'une partie Battle Royale — vies, muet, élimination, fin au dernier survivant, plafond de joueurs par mode — et les brancher dans le moteur existant, sans toucher à l'écran ni au transport.

**Architecture :** une troisième couche sur `lib/multi/`, comme les Playoffs. Les règles pures vivent dans un nouveau `lib/multi/royale.ts`, sans base ni horloge, à côté de `lib/multi/regles.ts` dont elles suivent la convention. Le branchement se fait en un seul endroit d'`arbitrerPartie`, entre la clôture d'une question et l'avancée de `currentIndex`. Le schéma ne gagne que des colonnes facultatives.

**Pile :** TypeScript, Next 16.3 (App Router), Drizzle + libSQL/Turso, tests `node:test` lancés par `tsx`.

**Spec :** [`docs/superpowers/specs/2026-09-25-battle-royale-design.md`](../specs/2026-09-25-battle-royale-design.md)

**Ce que l'étape 1 NE fait pas :** pas d'écran, pas de route `/royale`, pas de sondage aux charnières, pas de nouveaux avatars, pas de bots instanciés. Ces trois derniers sont les étapes 2 et 3. À la fin de cette étape, une partie `mode_de_jeu = 'royale'` se joue correctement **par les routes du Multijoueur existantes** ; c'est ce qui la rend testable seule.

## Contraintes générales

- **Le métier s'écrit en français.** Les noms de `lib/` et des composants sont français ; ceux du cadriciel restent anglais.
- **Les textes affichés sont en écriture épicène.** `lib/a11y/inclusive.test.ts` échoue sur un participe accordé au masculin, sur `/deux joueurs/i`, sur `/\bprêts?\b/i` et sur `/\bsûre?s? de\b/i`.
- **Aucune migration ne part au déploiement.** `npm run db:generate`, committer le SQL produit, puis `npx tsx --env-file=.env.secrets.local lib/db/migrate-duel.ts` **avant** de pousser. Le script annonce LOCALE ou DISTANTE : le lire.
- **Ajouter une table ou une colonne facultative est sans danger.** Supprimer, renommer ou réécrire une colonne demande l'accord explicite de Pierre.
- **Tout changement visible en jouant va dans `lib/changelog.ts`**, outillage compris, avec le même numéro reporté dans `package.json`. `npm run journal` donne la date et le numéro.
- **Un correctif ne part jamais seul :** le test ne compte que si on l'a vu échouer sans le correctif.
- **Jamais de `-c user.name` ni `-c user.email` sur `git commit`.**
- **Lancer un fichier de test seul :** `npx tsx --test lib/multi/royale.test.ts`. Toute la suite : `npm test`.

## Points de vigilance

Cinq classes d'entrée que le spec implique sans qu'aucune tâche ne les exerce naturellement. Chacune reçoit son test dans la tâche qui possède le code.

1. **Tous les survivants tombent sur la même question** → zéro survivant. La partie doit finir, et désigner comme vainqueurs celles et ceux tombés au dernier tour plutôt que personne. *(Tâche 4)*
2. **Un joueur éliminé qui répond quand même** — un onglet resté ouvert, ou une requête forgée. Le serveur doit refuser, sans erreur visible. *(Tâche 7)*
3. **Un joueur qui part alors qu'il lui reste des vies.** Il ne doit plus perdre de vie ni retenir la clôture d'une question, et ne compte plus comme survivant. *(Tâche 2 et Tâche 3)*
4. **Une royale lancée au minimum de deux joueurs.** Elle se termine à la première élimination ; rien ne doit boucler. *(Tâche 4)*
5. **Une partie classique dont `vies_initiales` est nul.** Le décompte des vies ne doit pas s'y appliquer du tout — `mode_de_jeu` vaut `'classique'` par défaut sur toutes les parties déjà en base. *(Tâche 6)*

---

## Structure des fichiers

| Fichier | Responsabilité |
|---|---|
| `lib/multi/royale.ts` *(créé)* | Les règles pures du mode : vies perdues, survivants, fin, vainqueurs. Sans base ni horloge. |
| `lib/multi/royale.test.ts` *(créé)* | Leurs tests. |
| `lib/multi/regles.ts` *(modifié)* | Gagne `ModeDePartie` et `plafondDe`. `MULTI_MAX_JOUEURS` reste, dérivée. |
| `lib/db/schema.ts` *(modifié)* | Quatre colonnes facultatives. |
| `lib/multi/jeu.ts` *(modifié)* | Le branchement dans `arbitrerPartie`, et les gardes de `repondreMulti` / `miserMulti`. |
| `lib/multi/salle.ts` *(modifié)* | `creerPartie` accepte un mode et pose les vies initiales. |

---

### Tâche 1 : le plafond de joueurs devient propre au mode

Aujourd'hui `MULTI_MAX_JOUEURS = 8` est une constante nue, et son commentaire dit pourquoi : « le bandeau des joueurs ne tient plus sur une ligne ». Le faire passer à 50 donnerait au Multijoueur classique et aux Playoffs un salon à cinquante places que leur mise en page ne tient pas. Le plafond doit donc dépendre du mode.

**Fichiers :**
- Modifier : `lib/multi/regles.ts`
- Test : `lib/multi/regles.test.ts`

**Interfaces :**
- Produit : `type ModeDePartie = "classique" | "royale"`, `plafondDe(mode: ModeDePartie): number`, et `MULTI_MAX_JOUEURS` conservée (vaut `plafondDe("classique")`).
- Consomme : rien.

- [ ] **Étape 1 : écrire le test qui échoue**

Ajouter dans `lib/multi/regles.test.ts`, et ajouter `plafondDe` à l'import depuis `./regles` :

```ts
describe("le plafond de joueurs", () => {
  it("dépend du mode : huit en classique, cinquante en royale", () => {
    assert.equal(plafondDe("classique"), 8);
    assert.equal(plafondDe("royale"), 50);
  });

  it("laisse MULTI_MAX_JOUEURS valoir le plafond classique", () => {
    // Une douzaine d'appels la lisent encore ; elle doit rester d'accord.
    assert.equal(MULTI_MAX_JOUEURS, plafondDe("classique"));
  });

  it("ouvre une royale bien au-delà de huit", () => {
    const table = Array.from({ length: 30 }, (_, i) => ({ username: `j${i}` }));
    assert.deepEqual(deciderEntreeMulti({ status: "waiting" }, table, "nouveau", "royale"), {
      quoi: "prendre-une-place",
    });
    assert.deepEqual(deciderEntreeMulti({ status: "waiting" }, table, "nouveau", "classique"), { quoi: "complet" });
  });
});
```

- [ ] **Étape 2 : le lancer pour le voir échouer**

Lancer : `npx tsx --test lib/multi/regles.test.ts`
Attendu : ÉCHEC — `plafondDe` n'est pas exporté.

- [ ] **Étape 3 : écrire le minimum**

Dans `lib/multi/regles.ts`, remplacer la déclaration de `MULTI_MAX_JOUEURS` par :

```ts
/** Les modes qu'une partie peut prendre. `classique` couvre aussi les Playoffs, qui n'en changent pas les règles d'effectif. */
export type ModeDePartie = "classique" | "royale";

/**
 * Le plafond de joueurs, par mode.
 *
 * Huit en classique parce qu'au-delà le bandeau des joueurs ne tient plus sur
 * une ligne et que la partie ne se lit plus. Le Battle Royale ne montre pas
 * ce bandeau — il a ses colonnes latérales — et n'a donc pas cette limite.
 */
const PLAFONDS: Record<ModeDePartie, number> = { classique: 8, royale: 50 };

export function plafondDe(mode: ModeDePartie): number {
  return PLAFONDS[mode];
}

/** Le plafond du mode classique, conservé pour la douzaine d'appels qui le lisent encore. */
export const MULTI_MAX_JOUEURS = PLAFONDS.classique;
/** Seul, ce serait l'entraînement. */
export const MULTI_MIN_JOUEURS = 2;
```

Puis donner un mode à `deciderEntreeMulti`, en le laissant facultatif pour ne casser aucun appel :

```ts
export function deciderEntreeMulti(
  salle: { status: string } | null | undefined,
  joueurs: { username: string }[],
  arrivant: string,
  mode: ModeDePartie = "classique",
): EntreeMulti {
  if (!salle) return { quoi: "introuvable" };
  if (joueurs.some((j) => j.username === arrivant)) return { quoi: "dedans" };
  if (salle.status !== "waiting") return { quoi: "introuvable" };
  if (joueurs.length >= plafondDe(mode)) return { quoi: "complet" };
  return { quoi: "prendre-une-place" };
}
```

- [ ] **Étape 4 : le lancer pour le voir passer**

Lancer : `npx tsx --test lib/multi/regles.test.ts` puis `npm test`
Attendu : tout passe. La sortie doit être propre, sans avertissement.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/regles.ts lib/multi/regles.test.ts
git commit -m "Rend le plafond de joueurs propre au mode de partie"
```

---

### Tâche 2 : qui perd une vie

La règle centrale, et la seule qui mérite d'être lue seule : **perd une vie quiconque, parmi les actifs, n'a pas de ligne de réponse, ou en a une dont `correct` est faux**. La détection du muet n'invente rien — c'est déjà l'absence de ligne dans `partie_reponse`.

**Fichiers :**
- Créer : `lib/multi/royale.ts`
- Test : `lib/multi/royale.test.ts` *(créé)*

**Interfaces :**
- Produit : `interface ReponseDeTour { username: string; correct: boolean }`, `perdentUneVie(actifs: string[], reponses: ReponseDeTour[]): string[]`.
- Consomme : rien.

- [ ] **Étape 1 : écrire le test qui échoue**

Créer `lib/multi/royale.test.ts` :

```ts
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { perdentUneVie } from "./royale";

describe("qui perd une vie", () => {
  it("épargne qui a répondu juste", () => {
    assert.deepEqual(perdentUneVie(["a"], [{ username: "a", correct: true }]), []);
  });

  it("prend une vie à qui a répondu faux", () => {
    assert.deepEqual(perdentUneVie(["a"], [{ username: "a", correct: false }]), ["a"]);
  });

  it("prend une vie à qui n'a pas répondu du tout", () => {
    // Le muet, c'est l'absence de ligne : rien à inventer côté détection.
    assert.deepEqual(perdentUneVie(["a"], []), ["a"]);
  });

  it("ne regarde que les actifs — un joueur parti ne perd rien", () => {
    // `actifs` est construit par l'appelant et exclut déjà les partis et les
    // éliminés ; la règle ne doit pas les rattraper par la liste des réponses.
    assert.deepEqual(perdentUneVie(["a"], [{ username: "parti", correct: false }]), ["a"]);
    assert.deepEqual(perdentUneVie([], [{ username: "parti", correct: false }]), []);
  });

  it("rend les perdants dans l'ordre des actifs, sans doublon", () => {
    const perdants = perdentUneVie(["a", "b", "c"], [{ username: "b", correct: true }]);
    assert.deepEqual(perdants, ["a", "c"]);
  });
});
```

- [ ] **Étape 2 : le lancer pour le voir échouer**

Lancer : `npx tsx --test lib/multi/royale.test.ts`
Attendu : ÉCHEC — le module `./royale` n'existe pas.

- [ ] **Étape 3 : écrire le minimum**

Créer `lib/multi/royale.ts` :

```ts
/**
 * Les règles du Battle Royale, sans base ni horloge.
 *
 * Même convention que lib/multi/regles.ts, dont ce fichier est le voisin :
 * ce qui décide se teste sans monter une partie. Le mode ne change rien au
 * déroulé d'une question — c'est ce qui se passe ENTRE deux questions qui lui
 * appartient : une vie en moins, une élimination, et la fin quand il ne reste
 * qu'une personne.
 */

export interface ReponseDeTour {
  username: string;
  correct: boolean;
}

/**
 * Qui perd une vie à la fin de cette question.
 *
 * Une mauvaise réponse ou le silence coûtent la même chose — c'est la règle
 * annoncée aux joueurs, et elle n'a pas de demi-mesure.
 *
 * `actifs` est construit par l'appelant : il en a déjà retiré les partis et
 * les éliminés, qui n'ont plus de vie à perdre.
 */
export function perdentUneVie(actifs: string[], reponses: ReponseDeTour[]): string[] {
  return actifs.filter((u) => {
    const sienne = reponses.find((r) => r.username === u);
    return !sienne || !sienne.correct;
  });
}
```

- [ ] **Étape 4 : le lancer pour le voir passer**

Lancer : `npx tsx --test lib/multi/royale.test.ts`
Attendu : les cinq passent.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/royale.ts lib/multi/royale.test.ts
git commit -m "Pose la règle des vies du Battle Royale"
```

---

### Tâche 3 : les survivants, et qui on attend encore

Un éliminé garde sa ligne `partie_joueur` — c'est ce qui lui permettra de regarder — mais il ne doit plus retenir la clôture d'une question, exactement comme les bots muets en sortent déjà dans `arbitrerPartie`.

**Fichiers :**
- Modifier : `lib/multi/royale.ts`
- Test : `lib/multi/royale.test.ts`

**Interfaces :**
- Produit : `interface JoueurRoyale { username: string; vies: number; abandonne: boolean }`, `survivants(joueurs: JoueurRoyale[]): string[]`, `estElimine(j: JoueurRoyale): boolean`.
- Consomme : rien.

- [ ] **Étape 1 : écrire le test qui échoue**

Ajouter dans `lib/multi/royale.test.ts`, et compléter l'import : `import { estElimine, perdentUneVie, survivants } from "./royale";`

```ts
const j = (username: string, vies: number, abandonne = false) => ({ username, vies, abandonne });

describe("qui est encore en lice", () => {
  it("garde qui a au moins une vie", () => {
    assert.deepEqual(survivants([j("a", 3), j("b", 1)]), ["a", "b"]);
  });

  it("écarte qui n'a plus de vie", () => {
    assert.deepEqual(survivants([j("a", 3), j("b", 0)]), ["a"]);
  });

  it("écarte aussi qui est parti, même avec des vies en réserve", () => {
    // Partir et être éliminé sont deux choses ; ni l'un ni l'autre ne survit.
    assert.deepEqual(survivants([j("a", 3), j("b", 2, true)]), ["a"]);
  });

  it("distingue l'éliminé du parti", () => {
    assert.equal(estElimine(j("b", 0)), true);
    assert.equal(estElimine(j("b", 2, true)), false, "parti n'est pas éliminé — il ne regardera pas");
  });
});
```

- [ ] **Étape 2 : le lancer pour le voir échouer**

Lancer : `npx tsx --test lib/multi/royale.test.ts`
Attendu : ÉCHEC — `survivants` et `estElimine` ne sont pas exportés.

- [ ] **Étape 3 : écrire le minimum**

Ajouter à `lib/multi/royale.ts` :

```ts
export interface JoueurRoyale {
  username: string;
  vies: number;
  abandonne: boolean;
}

/**
 * Éliminé, c'est-à-dire : plus de vie, mais toujours là.
 *
 * À ne pas confondre avec parti (`abandonne`), qui est presque l'inverse :
 * l'éliminé continue de regarder la partie, le parti a fermé l'onglet.
 */
export function estElimine(j: JoueurRoyale): boolean {
  return !j.abandonne && j.vies <= 0;
}

/** Qui est encore en lice : ni parti, ni à court de vies. */
export function survivants(joueurs: JoueurRoyale[]): string[] {
  return joueurs.filter((j) => !j.abandonne && j.vies > 0).map((j) => j.username);
}
```

- [ ] **Étape 4 : le lancer pour le voir passer**

Lancer : `npx tsx --test lib/multi/royale.test.ts`
Attendu : les neuf passent.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/royale.ts lib/multi/royale.test.ts
git commit -m "Distingue l'éliminé du parti, et compte les survivants"
```

---

### Tâche 4 : la fin, et ce qu'on fait quand tout le monde tombe ensemble

La partie s'arrête au dernier debout. Le cas qui mérite d'être écrit plutôt que découvert : **tous les survivants peuvent tomber sur la même question**, et il ne reste alors personne. La partie doit finir quand même, et désigner celles et ceux tombés au dernier tour — sans quoi un Battle Royale peut se terminer sans vainqueur.

**Fichiers :**
- Modifier : `lib/multi/royale.ts`
- Test : `lib/multi/royale.test.ts`

**Interfaces :**
- Produit : `royaleTerminee(joueurs: JoueurRoyale[]): boolean`, `vainqueursRoyale(joueurs: JoueurRoyale[], elimineAuTour: Map<string, number>): string[]`.
- Consomme : `survivants` de la tâche 3.

- [ ] **Étape 1 : écrire le test qui échoue**

Ajouter dans `lib/multi/royale.test.ts`, et compléter l'import avec `royaleTerminee, vainqueursRoyale` :

```ts
describe("la fin d'un Battle Royale", () => {
  it("continue tant qu'il reste au moins deux personnes", () => {
    assert.equal(royaleTerminee([j("a", 1), j("b", 2), j("c", 0)]), false);
  });

  it("s'arrête au dernier debout", () => {
    assert.equal(royaleTerminee([j("a", 1), j("b", 0), j("c", 0)]), true);
    assert.deepEqual(vainqueursRoyale([j("a", 1), j("b", 0)], new Map([["b", 4]])), ["a"]);
  });

  it("s'arrête aussi quand plus personne ne tient, et couronne les derniers tombés", () => {
    // Deux survivants qui se trompent sur la MÊME question : zéro survivant.
    // Sans cette règle, la partie finirait sans vainqueur.
    const joueurs = [j("a", 0), j("b", 0), j("c", 0)];
    const tours = new Map([
      ["a", 7],
      ["b", 7],
      ["c", 3],
    ]);
    assert.equal(royaleTerminee(joueurs), true);
    assert.deepEqual(vainqueursRoyale(joueurs, tours), ["a", "b"], "ex aequo au dernier tour");
  });

  it("finit à la première élimination quand la partie était à deux", () => {
    // Le minimum d'effectif : rien ne doit boucler.
    assert.equal(royaleTerminee([j("a", 3), j("b", 3)]), false);
    assert.equal(royaleTerminee([j("a", 3), j("b", 0)]), true);
  });

  it("compte un départ comme une sortie, pas comme une élimination", () => {
    assert.equal(royaleTerminee([j("a", 3), j("b", 3, true)]), true);
    assert.deepEqual(vainqueursRoyale([j("a", 3), j("b", 3, true)], new Map()), ["a"]);
  });
});
```

- [ ] **Étape 2 : le lancer pour le voir échouer**

Lancer : `npx tsx --test lib/multi/royale.test.ts`
Attendu : ÉCHEC — `royaleTerminee` n'est pas exporté.

- [ ] **Étape 3 : écrire le minimum**

Ajouter à `lib/multi/royale.ts` :

```ts
/**
 * La partie est-elle finie ?
 *
 * Au dernier debout — ou quand il ne reste personne, ce qui arrive dès que les
 * derniers survivants se trompent tous sur la même question. Les deux cas
 * tiennent dans la même comparaison, et c'est voulu : une partie qui continue
 * à zéro survivant ne finirait jamais.
 */
export function royaleTerminee(joueurs: JoueurRoyale[]): boolean {
  return survivants(joueurs).length <= 1;
}

/**
 * Qui a gagné.
 *
 * La dernière personne debout, normalement. Mais si tout le monde est tombé
 * sur la même question, ce sont celles et ceux tombés au dernier tour : un
 * Battle Royale sans vainqueur serait une fin ratée, et l'ex aequo est ce qui
 * décrit le mieux ce qui s'est passé.
 *
 * `elimineAuTour` porte, pour chaque éliminé, l'index de la question qui l'a
 * emporté — la colonne `partie_joueur.elimine_au_tour`.
 */
export function vainqueursRoyale(joueurs: JoueurRoyale[], elimineAuTour: Map<string, number>): string[] {
  const debout = survivants(joueurs);
  if (debout.length > 0) return debout;
  const elimines = joueurs.filter(estElimine).map((j) => j.username);
  if (elimines.length === 0) return [];
  const dernier = Math.max(...elimines.map((u) => elimineAuTour.get(u) ?? -1));
  return elimines.filter((u) => (elimineAuTour.get(u) ?? -1) === dernier);
}
```

- [ ] **Étape 4 : le lancer pour le voir passer**

Lancer : `npx tsx --test lib/multi/royale.test.ts` puis `npm test`
Attendu : tout passe.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/royale.ts lib/multi/royale.test.ts
git commit -m "Termine un Battle Royale, y compris quand tout le monde tombe ensemble"
```

---

### Tâche 5 : les quatre colonnes

Additif et rien d'autre. `partie.question_ids` n'est pas touchée : elle porte l'historique de toutes les parties jouées, et l'étape 2 la rallongera plutôt que de la réécrire.

**Fichiers :**
- Modifier : `lib/db/schema.ts`
- Créer : `lib/db/duel-migrations/0010_*.sql` *(produit par `npm run db:generate`)*

**Interfaces :**
- Produit : `partie.modeDeJeu` (`text`, défaut `'classique'`), `partie.viesInitiales` (`integer`, nullable), `partieJoueur.vies` (`integer`, défaut 3), `partieJoueur.elimineAuTour` (`integer`, nullable).
- Consomme : rien.

- [ ] **Étape 1 : ajouter les colonnes au schéma**

Dans `lib/db/schema.ts`, dans la table `partie`, juste après `theme` :

```ts
    /**
     * Le mode de jeu. `classique` couvre la partie rapide et les Playoffs, qui
     * partagent tout le déroulé ; `royale` ajoute les vies et l'élimination.
     * Par défaut sur toutes les parties déjà en base, qui sont classiques.
     */
    modeDeJeu: text("mode_de_jeu").notNull().default("classique"),
    /** Le nombre de vies distribuées au départ. Nul hors royale. */
    viesInitiales: integer("vies_initiales"),
```

Et dans `partieJoueur`, juste après `abandonne` :

```ts
    /** Les vies qu'il reste. Trois au départ d'une royale ; sans effet ailleurs. */
    vies: integer("vies").notNull().default(3),
    /**
     * L'index de la question qui l'a éliminé, ou nul s'il tient encore.
     *
     * Retenu plutôt que déduit : c'est lui qui départage l'ex aequo quand les
     * derniers survivants tombent tous sur la même question.
     */
    elimineAuTour: integer("elimine_au_tour"),
```

- [ ] **Étape 2 : produire la migration et la relire**

Lancer : `npm run db:generate`
Attendu : un fichier `lib/db/duel-migrations/0010_*.sql` apparaît.

Puis l'ouvrir et vérifier **à l'œil** qu'il ne contient que des `ALTER TABLE ... ADD`. S'il contient un `DROP`, un `RENAME` ou une recréation de table, **s'arrêter et demander à Pierre** : la base de jeu porte l'historique des parties et Turso n'en garde aucune copie sur l'offre gratuite.

- [ ] **Étape 3 : vérifier que le typage suit**

Lancer : `npx tsc --noEmit`
Attendu : aucune erreur. Les colonnes ayant toutes un défaut ou étant nullables, aucun appel d'insertion existant ne casse.

- [ ] **Étape 4 : appliquer la migration en local**

Lancer : `npx tsx --env-file=.env.local lib/db/migrate-duel.ts`
Attendu : le script annonce **LOCALE** puis « Migrations de jeu appliquées. » Si l'annonce dit DISTANTE, **arrêter** : c'est le mauvais fichier d'environnement.

- [ ] **Étape 5 : committer**

```bash
git add lib/db/schema.ts lib/db/duel-migrations/
git commit -m "Ajoute les colonnes des vies et de l'élimination"
```

---

### Tâche 6 : le décompte, dans l'arbitre

Le seul branchement de l'étape, et il tient en un endroit : dans `arbitrerPartie`, **après** l'engagement forcé des réponses et **avant** l'`update` qui avance `currentIndex`. À cet instant on a déjà la liste des actifs et toutes les réponses de la question.

**Fichiers :**
- Modifier : `lib/multi/jeu.ts` (dans `arbitrerPartie`)
- Modifier : `lib/multi/salle.ts` (`creerPartie` accepte un mode)
- Test : `lib/multi/salle-jeu.test.ts`

**Interfaces :**
- Consomme : `perdentUneVie`, `survivants`, `royaleTerminee` (tâches 2 à 4) ; les colonnes de la tâche 5.
- Produit : `creerPartie` accepte `mode?: ModeDePartie` et `viesInitiales?: number` dans ses options.

- [ ] **Étape 1 : écrire le test qui échoue**

Ajouter dans `lib/multi/salle-jeu.test.ts`. Ce fichier monte déjà une vraie partie sur une base jetable (`useTestDb`) et a son aide `partieLancee()` ; on en pose trois voisines, sur le même modèle. Compléter d'abord les imports : `arbitrerPartie` depuis `./jeu`, `DUEL_STAKE_GRACE_SECONDS` depuis `@/lib/duel/chrono`.

```ts
/** Une royale à deux, lancée, première question ouverte depuis une seconde. */
async function royaleLancee(vies = 3) {
  const { id, code } = await creerPartie(HOTE, { count: 3, mode: "royale", viesInitiales: vies });
  await rejoindrePartie(code, INVITE);
  await lancerPartie(id, HOTE);
  await db
    .update(partie)
    .set({ questionStartedAt: new Date(Date.now() - 1_000) })
    .where(eq(partie.id, id))
    .run();
  const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
  return { id, questionId: p.questionIds[0] };
}

/**
 * Pose une réponse directement en base.
 *
 * Plutôt que de passer par `repondreMulti`, qui demanderait de connaître la
 * bonne réponse de la question tirée : ce qu'on vérifie ici est le décompte
 * des vies, pas le chemin d'une réponse.
 */
const poserUneReponse = (partieId: string, questionId: string, username: string, correct: boolean) =>
  db
    .insert(partieReponse)
    .values({ partieId, username, questionId, correct, choice: "x", answeredAtMs: 500, stakedAtMs: 600, confidence: "sur" })
    .run();

/** Recule l'horloge au-delà du chrono et de sa grâce, puis fait arbitrer l'hôte. */
async function fermerLaQuestion(partieId: string) {
  const p = (await db.select().from(partie).where(eq(partie.id, partieId)).get())!;
  const recul = (p.timerSeconds + DUEL_STAKE_GRACE_SECONDS + 1) * 1_000;
  await db
    .update(partie)
    .set({ questionStartedAt: new Date(Date.now() - recul) })
    .where(eq(partie.id, partieId))
    .run();
  await arbitrerPartie(partieId, HOTE);
}

const viesDe = async (partieId: string) =>
  new Map(
    (
      await db
        .select({ username: partieJoueur.username, vies: partieJoueur.vies })
        .from(partieJoueur)
        .where(eq(partieJoueur.partieId, partieId))
        .all()
    ).map((r) => [r.username, r.vies] as const),
  );

describe("une partie royale", () => {
  it("retire une vie à qui se trompe et à qui se tait, pas à qui a juste", async () => {
    const { id, questionId } = await royaleLancee(3);
    await poserUneReponse(id, questionId, HOTE, true);
    // L'invité ne pose rien du tout : muet.
    await fermerLaQuestion(id);

    const apres = await viesDe(id);
    assert.equal(apres.get(HOTE), 3, "une bonne réponse ne coûte rien");
    assert.equal(apres.get(INVITE), 2, "le silence coûte une vie");
  });

  it("n'applique aucun décompte à une partie classique", async () => {
    // La colonne existe sur toutes les parties ; seule la royale la consomme.
    const { id, questionId } = await partieLancee();
    await poserUneReponse(id, questionId, HOTE, false);
    await fermerLaQuestion(id);

    const apres = await viesDe(id);
    assert.equal(apres.get(HOTE), 3, "les vies ne bougent pas hors royale");
    assert.equal(apres.get(INVITE), 3);
  });
});
```

- [ ] **Étape 2 : le lancer pour le voir échouer**

Lancer : `npx tsx --test lib/multi/salle-jeu.test.ts`
Attendu : ÉCHEC — les vies de « b » valent encore 3, le décompte n'existe pas.

- [ ] **Étape 3 : écrire le minimum**

Dans `lib/multi/jeu.ts`, importer `perdentUneVie, royaleTerminee, survivants` depuis `@/lib/multi/royale`, puis, dans `arbitrerPartie`, **entre** le bloc `update(partieReponse).set({ stakedAtMs: ... })` et la ligne `const suivante = p.currentIndex + 1;` :

```ts
  // LE DÉCOMPTE DES VIES — royale seulement.
  //
  // Ici et pas ailleurs : la question vient de se fermer, les réponses sont
  // toutes écrites, et `currentIndex` n'a pas encore bougé — c'est donc le
  // seul instant où l'on sait à la fois ce qui a été répondu et à quelle
  // question l'attribuer.
  let finParElimination = false;
  if (p.modeDeJeu === "royale") {
    const verdicts = await db
      .select({ username: partieReponse.username, correct: partieReponse.correct })
      .from(partieReponse)
      .where(and(eq(partieReponse.partieId, partieId), eq(partieReponse.questionId, questionId)))
      .all();
    // On ne prend de vie qu'à ceux qui en ont encore : un éliminé ne tombe pas
    // deux fois, et un parti ne tombe pas du tout.
    const enLice = survivants(joueurs.map((x) => ({ username: x.username, vies: x.vies, abandonne: x.abandonne })));
    const perdants = perdentUneVie(enLice, verdicts);
    if (perdants.length > 0) {
      await db
        .update(partieJoueur)
        .set({ vies: sql`max(0, ${partieJoueur.vies} - 1)` })
        .where(and(eq(partieJoueur.partieId, partieId), inArray(partieJoueur.username, perdants)))
        .run();
      // Qui vient de tomber à zéro est éliminé à CETTE question : c'est ce
      // numéro qui départagera l'ex aequo si tout le monde tombe ensemble.
      await db
        .update(partieJoueur)
        .set({ elimineAuTour: p.currentIndex })
        .where(
          and(
            eq(partieJoueur.partieId, partieId),
            inArray(partieJoueur.username, perdants),
            eq(partieJoueur.vies, 0),
            isNull(partieJoueur.elimineAuTour),
          ),
        )
        .run();
    }
    const apres = await joueursDe(db, partieId);
    finParElimination = royaleTerminee(
      apres.map((x) => ({ username: x.username, vies: x.vies, abandonne: x.abandonne })),
    );
  }
```

Puis remplacer la ligne qui décide de la fin :

```ts
  const suivante = p.currentIndex + 1;
  // En royale, la fin ne vient pas de l'épuisement des questions — il n'y en a
  // pas de nombre fixé — mais du dernier debout.
  const derniere = finParElimination || suivante >= p.questionIds.length;
```

Compléter les imports de `lib/multi/jeu.ts` : `inArray` et `sql` depuis `drizzle-orm`, et `partieJoueur` depuis `@/lib/db/schema`.

Enfin, dans `lib/multi/salle.ts`, ajouter `mode` et `viesInitiales` à `CreerPartieOptions` et les écrire à la création :

```ts
  mode: options.mode ?? "classique",
  viesInitiales: options.mode === "royale" ? (options.viesInitiales ?? 3) : null,
```

et poser `vies: options.mode === "royale" ? (options.viesInitiales ?? 3) : 3` sur chaque ligne `partie_joueur` insérée.

- [ ] **Étape 4 : le lancer pour le voir passer**

Lancer : `npx tsx --test lib/multi/salle-jeu.test.ts` puis `npm test`
Attendu : tout passe. Vérifier en particulier qu'aucun test existant du Multijoueur ou des Playoffs ne casse — ils passent tous par `arbitrerPartie`.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/jeu.ts lib/multi/salle.ts lib/multi/salle-jeu.test.ts
git commit -m "Décompte les vies à la fermeture d'une question de royale"
```

---

### Tâche 7 : un éliminé ne joue plus, mais reste à table

Deux gardes à étendre, et elles existent déjà mot pour mot pour les partis. Ne PAS toucher à ce qui autorise la lecture : c'est précisément ce qui permettra à l'éliminé de regarder.

**Fichiers :**
- Modifier : `lib/multi/jeu.ts` (`repondreMulti`, `miserMulti`)
- Test : `lib/multi/salle-jeu.test.ts`

**Interfaces :**
- Consomme : `estElimine` (tâche 3), les colonnes de la tâche 5.
- Produit : rien de nouveau.

- [ ] **Étape 1 : écrire le test qui échoue**

Ajouter dans `lib/multi/salle-jeu.test.ts` :

```ts
it("refuse la réponse d'un joueur éliminé, sans lever", async () => {
  // Un onglet resté ouvert, ou une requête forgée : le serveur doit se taire
  // et ne rien écrire. Lever ferait remonter une erreur à quelqu'un qui n'a
  // rien fait de mal — il regarde, c'est tout.
  const { id, questionId } = await royaleLancee(1);
  await db.update(partieJoueur).set({ vies: 0 }).where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, INVITE))).run();

  await repondreMulti(id, INVITE, questionId, "peu importe");

  assert.equal(await reponseDe(id, INVITE), undefined, "un éliminé n'écrit pas de réponse");
});

it("laisse un éliminé lire l'état de la partie", async () => {
  // C'est la moitié du mode : on continue de regarder.
  const { id } = await royaleLancee(1);
  await db.update(partieJoueur).set({ vies: 0 }).where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, INVITE))).run();
  const vu = await etatDePartiePourLecteur(id, INVITE);
  assert.notEqual(vu.quoi, "interdit", "l'éliminé garde le droit de regarder");
});
```

- [ ] **Étape 2 : le lancer pour le voir échouer**

Lancer : `npx tsx --test lib/multi/salle-jeu.test.ts`
Attendu : ÉCHEC sur le premier test — la ligne de réponse de « b » est bien écrite.

- [ ] **Étape 3 : écrire le minimum**

Dans `lib/multi/jeu.ts`, importer `estElimine` depuis `@/lib/multi/royale`, puis remplacer la garde dans `repondreMulti` **et** dans `miserMulti` :

```ts
  const moi = joueurs.find((j) => j.username === username);
  // Parti ou éliminé : dans les deux cas on ne joue plus. La différence est
  // ailleurs — l'éliminé, lui, continue de recevoir l'état et de regarder.
  if (!moi || moi.abandonne) return;
  if (p.modeDeJeu === "royale" && estElimine({ username, vies: moi.vies, abandonne: moi.abandonne })) return;
```

- [ ] **Étape 4 : le lancer pour le voir passer**

Lancer : `npx tsx --test lib/multi/salle-jeu.test.ts` puis `npm test`
Attendu : tout passe, y compris le second test — rien n'a touché à l'autorisation de lecture.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/jeu.ts lib/multi/salle-jeu.test.ts
git commit -m "Empêche un éliminé de répondre, sans l'empêcher de regarder"
```

---

### Tâche 8 : le journal, et la migration de production

**Fichiers :**
- Modifier : `lib/changelog.ts`, `package.json`

- [ ] **Étape 1 : prendre la date et le numéro**

Lancer : `npm run journal`
Attendu : la date du jour et le dernier numéro livré. L'étape 1 du Battle Royale n'est pas visible en jouant — c'est de l'outillage et du moteur — mais **tout y figure**, outillage compris : prendre le dernier chiffre.

- [ ] **Étape 2 : écrire l'entrée**

Ajouter en tête de `CHANGELOG` dans `lib/changelog.ts`, avec le numéro rendu par l'étape 1, et reporter le même dans `package.json`. Chaque entrée doit porter **au moins un passage en `**gras**`** — `lib/changelog-texte.test.ts` échoue sinon. Une entrée suffit :

```ts
{
  kind: "changement",
  text: "Outillage&nbsp;: **le moteur sait désormais compter des vies et éliminer**, en vue du Battle Royale — une mauvaise réponse ou le silence coûtent une vie, à zéro on est éliminé, et la partie s'arrête au dernier debout. Rien n'est encore jouable&nbsp;: l'écran et le transport suivent. Deux colonnes sur `partie` et deux sur `partie_joueur` (migration 0010, purement additive) : à appliquer avant de déployer.",
},
```

- [ ] **Étape 3 : vérifier la suite**

Lancer : `npm test`
Attendu : tout passe, y compris `lib/changelog.test.ts` (numéro unique, décroissant, `package.json` d'accord) et `lib/changelog-texte.test.ts` (le gras).

- [ ] **Étape 4 : appliquer la migration à la production**

**Avant toute chose :**

```bash
set -a; . ./.env.secrets.local; set +a
npm run sauvegarde
```

Puis :

```bash
npx tsx --env-file=.env.secrets.local lib/db/migrate-duel.ts
```

Attendu : le script annonce **DISTANTE** avec l'URL Turso. S'il annonce LOCALE, **arrêter** : c'est le mauvais fichier d'environnement, et le message de réussite est mot pour mot le même dans les deux cas.

- [ ] **Étape 5 : committer et pousser**

```bash
git add lib/changelog.ts package.json
git commit -m "Ouvre le journal sur le moteur du Battle Royale"
git push
```

Le hook joue l'identité, le lint, les tests, la construction et les parcours. **Ne pas utiliser `--no-verify`** sans le dire.

Puis, la porte franchie : `npm run deployer`, et **lire la version sur la page servie** avant d'annoncer qu'elle est en ligne.

---

## Ce qui suit

- **Étape 2 — le transport** : le sondage aux charnières, le tampon de questions qu'on rallonge, et la mesure qui le justifie. Son plan s'écrira quand celui-ci aura été déroulé, parce qu'il dépend des signatures posées ici.
- **Étape 3 — l'écran** : les colonnes latérales d'avatars, l'avatar blessé, la grille balayée un par un, les cinquante figures, la route `/royale` et la troisième tuile de Jouer.
