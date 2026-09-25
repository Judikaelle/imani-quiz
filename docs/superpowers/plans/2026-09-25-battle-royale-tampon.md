# Battle Royale — étape 2a : le tampon de questions

> **Pour les agents :** SOUS-COMPÉTENCE REQUISE — utiliser `superpowers:subagent-driven-development` (recommandé) ou `superpowers:executing-plans` pour dérouler ce plan tâche par tâche. Les étapes sont des cases à cocher (`- [ ]`).

**But :** faire qu'une partie de Battle Royale ne s'arrête plus au bout d'une liste de questions fixée d'avance. La liste se rallonge d'elle-même, par lots, sans jamais reposer une question déjà posée ; et le vivier où elle puise cesse d'être relu en entier à chaque tirage.

**Architecture :** rien de neuf sous `lib/multi/` — une couche de plus sur celle de l'étape 1. Les décisions pures (quand rallonger, de combien) vont dans `lib/multi/royale.ts`, à côté de celles de l'étape 1. Le tirage, lui, ne s'écrit nulle part ailleurs que dans le `set` de l'`UPDATE` d'`arbitrerPartie` — celui dont le `where` porte déjà `currentIndex` et `status`, et c'est cette garde, et elle seule, qui rend cinquante tirages concurrents inoffensifs. Le lot est tiré par une voisine de `pickDuelQuestions` dans `lib/duel/question-pool.ts`, et le corpus qu'elle lit passe par un cache de processus, `lib/quiz/cache-corpus.ts`, bâti sur le motif déjà éprouvé de `lib/duel/cache-questions.ts`.

**Pile :** TypeScript, Next 16.3 (App Router), Drizzle + libSQL/Turso, tests `node:test` lancés par `tsx`.

**Spec :** [`docs/superpowers/specs/2026-09-25-battle-royale-design.md`](../specs/2026-09-25-battle-royale-design.md)
**Étape 1 :** [`docs/superpowers/plans/2026-09-25-battle-royale-moteur.md`](2026-09-25-battle-royale-moteur.md) — livrée en v0.47.1.
**Étape 2b :** [`docs/superpowers/plans/2026-09-25-battle-royale-charnieres.md`](2026-09-25-battle-royale-charnieres.md) — le sondage aux charnières, **à jouer après celle-ci**.

**L'ordre, et pourquoi il n'oblige à rien.** L'étape 2 était un seul plan de treize tâches. Treize d'une traite, c'est plus de contexte qu'un déroulé n'en garde : les dernières se seraient exécutées sur une mémoire déjà compactée. La coupe est là pour ça, et pas pour créer une dépendance. **2a d'abord, 2b ensuite** — mais les deux sont indépendantes : chacune se déroule seule, laisse le dépôt jouable et `npm test` vert, et part en production pour son compte. 2a passe en tête pour deux raisons. Elle pose le cache du corpus, sans lequel les cinquante arbitres d'une charnière de 2b reliraient cinquante fois tout le contenu et annuleraient à eux seuls le gain que 2b vient chercher. Et elle est la seule des deux à changer quelque chose qu'un joueur peut constater : une royale qui ne s'arrête plus à trente questions.

**Ce que l'étape 2a NE fait pas :** pas de sondage aux charnières, pas de charge de résolution, pas de route `/api/royale/[id]` — tout cela est l'étape 2b. Pas d'écran, pas de route `/royale`, pas d'avatars, pas de bots instanciés non plus : c'est l'étape 3. **Et pas de migration** — les quatre colonnes de l'étape 1 suffisent, `partie.question_ids` est rallongée et jamais réécrite. Une partie `mode_de_jeu = 'royale'` continue de se jouer par les routes du Multijoueur, ce qui la garde testable seule.

## Ce que ça change, chiffré

Trois nombres, et aucun ne parle de trafic : le trafic est l'affaire de l'étape 2b.

- **`BORNES.questions.max = 30`**, et une royale à cinquante dépasse trente questions dans la majorité des parties. Le rallongement n'est donc pas un filet de sécurité rare : **c'est le régime ordinaire du mode**, et sans lui une royale s'éteint à la trentième question en se disant illimitée.
- **`collectQuestionIdsWithTypes` ramène ~3 500 lignes**, et le `cache()` de React qui l'enveloppe ne mémoïse que dans une requête HTTP. Cinquante rallongements simultanés — ce que l'étape 2b appellera une charnière — feraient 175 000 lignes lues en un instant, dans un mode dimensionné pour 175 lignes par seconde. C'est la raison d'être de la tâche 1, et la raison pour laquelle ce plan passe avant l'autre.
- **La colonne `question_ids` grossit**, et sa taille n'est pas le risque : deux cents questions font sept kilo-octets, trois ordres de grandeur sous les limites de SQLite. Ce qu'elle coûte, c'est d'être relue en entier à chaque lecture de la partie — et à trois requêtes par seconde, c'est de l'ordre du rien.

## Ce qu'on a tranché

Trois conceptions ont rendu, et elles se contredisent sur neuf points. **Un seul de ces arbitrages regarde le tampon** ; les huit autres sont partis à l'étape 2b, avec le code qu'ils concernent.

1. **Le tampon reste propre à la royale, et `totalQuestions` ne change pas à cette étape.** Une partie classique a un nombre de questions *choisi* par l'hôte ; le rallonger serait changer sa partie sous lui. Et la barre « Question N/M » est une décision d'écran : elle part avec l'écran de royale, à l'étape 3.

## Contraintes générales

- **Le métier s'écrit en français.** Les noms de `lib/` et des composants sont français ; ceux du cadriciel restent anglais.
- **Les textes affichés sont en écriture épicène.** `lib/a11y/inclusive.test.ts` relit `app/`, `components/` et `lib/` : il échoue sur un point médian (`prêt·e`, `prêt(e)`) et sur `/\bprêts?\b/i`, `/\bsûre?s? de\b/i`, `/non connecté/i`, `/deux joueurs/i`, `/\bveinards?\b/i`. `lib/changelog.ts` est exempté de la seconde règle, pas de la première.
- **Aucune migration dans cette étape**, et c'est à vérifier plutôt qu'à supposer : si une tâche vous conduit à toucher `lib/db/schema.ts`, **arrêtez-vous** — ce n'était pas le plan. Le rallongement écrit dans `partie.question_ids`, colonne existante. (Pour mémoire, si le besoin naissait : `npm run db:generate`, committer le SQL, puis `npx tsx --env-file=.env.secrets.local lib/db/migrate-duel.ts` **avant** de pousser ; le script annonce LOCALE ou DISTANTE, le lire.)
- **Tout changement visible en jouant va dans `lib/changelog.ts`**, outillage compris, avec le même numéro reporté dans `package.json`. `npm run journal` donne la date et le numéro.
- **Un correctif ne part jamais seul :** le test ne compte que si on l'a vu échouer sans le correctif. Un test de ce plan ne peut structurellement pas échouer — il est signalé là où il est, avec ce qu'il borne.
- **Jamais de `-c user.name` ni `-c user.email` sur `git commit`.**
- **`tsx` ne vérifie pas les types :** un test rouge l'est par une assertion, pas par une signature. `npx tsc --noEmit` est l'autre moitié, et plusieurs tâches la demandent explicitement.
- **Lancer un fichier de test seul :** `npx tsx --test lib/multi/royale.test.ts`. Toute la suite : `npm test`.
- **Ne pas lancer les parcours** pendant le déroulé : `npm run e2e` occupe le port 3210 et les bases partagées, une seule exécution à la fois.

## Points de vigilance

Cinq classes d'entrée que le spec implique sans qu'aucune tâche ne les exerce naturellement ; chacune reçoit son test dans la tâche qui possède le code. **Une seule tombe de ce côté-ci de la coupe** — les quatre autres sont parties avec les tâches de l'étape 2b, et il n'y en a pas d'autre à inventer ici.

1. **Le vivier épuisé en cours de partie.** `data/e2e-contenu.db` n'a que vingt-quatre questions et une royale de bots en consomme une trentaine : la branche « plus rien à poser » est le chemin **normal** des parcours, pas un cas limite. Elle doit finir la partie sur les survivants, jamais rejouer une question déjà posée — la clé `partie_reponse_unique(partie_id, username, question_id)` rendrait le tour faux, pas répétitif. *(Tâche 3)*

---

## Structure des fichiers

| Fichier | Responsabilité |
|---|---|
| `lib/multi/royale.ts` *(modifié)* | Les décisions du tampon : taille du lot, marge d'avance, seuil de rallongement. |
| `lib/multi/royale.test.ts` *(modifié)* | Leurs tests. |
| `lib/multi/jeu.ts` *(modifié)* | Le tirage du lot, plié dans le `set` de l'`UPDATE` déjà gardé d'`arbitrerPartie`. |
| `lib/multi/royale-tampon.test.ts` *(créé)* | Le rallongement contre un thème semé, pour éprouver le vivier à sec. |
| `lib/duel/question-pool.ts` *(modifié)* | `lotHorsPartie` : un lot qui ne rejoue rien de la partie. |
| `lib/quiz/cache-corpus.ts` *(créé)* + `lib/quiz/queries.ts` *(modifié)* | Le corpus ne se relit pas cinquante fois par rafale de tirages. |
| `lib/test-support/db.ts` *(modifié)* | `seedThemes` vide le cache du corpus. |
| `lib/changelog.ts`, `package.json` *(modifiés)* | Le journal. |

---

### Tâche 1 : le corpus ne se relit pas cinquante fois

Le tampon des tâches 2 et 3 lira le corpus à chaque rallongement, et `collectQuestionIdsWithTypes` (`queries.ts:50`) ramène ~3 500 lignes. Le `cache()` de React qui l'enveloppe ne mémoïse **que dans une requête HTTP** : à la charnière, chacun des arbitres est sa propre requête. Cinquante tirages simultanés feraient 175 000 lignes lues en un instant, dans un mode dimensionné pour 175 lignes par seconde — le tampon annulerait à lui seul le gain du transport.

Le remède est déjà écrit à côté : le motif de `lib/duel/cache-questions.ts`, un cache de processus à durée de vie courte. Même justification — le corpus est du contenu figé écrit par Hyphe, une correction arrive au lot d'après.

**Fichiers :**
- Créer : `lib/quiz/cache-corpus.ts`, `lib/quiz/cache-corpus.test.ts`
- Modifier : `lib/quiz/queries.ts`, `lib/test-support/db.ts`

**Interfaces :**
- Produit : `DUREE_CACHE_CORPUS_MS`, `corpusEnCache(maintenant?): QuestionDuTirage[] | null`, `mettreLeCorpusEnCache(corpus, maintenant?)`, `viderLeCorpus()`. `collectQuestionIdsWithTypes` garde sa signature.
- Consomme : rien.

- [ ] **Étape 1 : écrire le test qui échoue**

Créer `lib/quiz/cache-corpus.test.ts` :

```ts
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { quizQuestion } from "@/lib/db/schema";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { corpusEnCache, DUREE_CACHE_CORPUS_MS, mettreLeCorpusEnCache, viderLeCorpus } from "./cache-corpus";
import { collectQuestionIdsWithTypes } from "./queries";

let cleanup: () => void;
const THEME = "cg-silex";

before(async () => {
  ({ cleanup } = await useTestDb());
  await seedThemes([{ slug: THEME, name: "Silex", questions: 4 }]);
});
after(() => cleanup());

describe("le corpus en cache", () => {
  it("ne rend rien tant qu'on n'y a rien mis", () => {
    viderLeCorpus();
    assert.equal(corpusEnCache(), null);
  });

  it("rend ce qu'on vient d'y poser", () => {
    viderLeCorpus();
    const corpus = [{ id: "q1", mode: "qcm" as const, types: new Set(["cg-silex"]) }];
    mettreLeCorpusEnCache(corpus, 1_000);
    assert.deepEqual(corpusEnCache(1_500), corpus);
  });

  it("l'oublie passé sa durée de vie — une correction chez Hyphe doit arriver", () => {
    viderLeCorpus();
    mettreLeCorpusEnCache([], 1_000);
    assert.notEqual(corpusEnCache(1_000 + DUREE_CACHE_CORPUS_MS - 1), null);
    assert.equal(corpusEnCache(1_000 + DUREE_CACHE_CORPUS_MS), null);
  });
});

describe("le corpus ne se relit pas à chaque tirage", () => {
  it("sert la même liste sans retourner en base", async () => {
    // Cinquante arbitres sur une charnière, c'est cinquante fois trois mille
    // cinq cents lignes en un instant. Le cache() de React ne porte QUE dans
    // une requête HTTP, et chacun de ces cinquante est la sienne.
    viderLeCorpus();
    const premier = await collectQuestionIdsWithTypes(getDb());
    assert.equal(premier.length, 4);

    await getDb()
      .insert(quizQuestion)
      .values({ id: "intruse", documentId: `doc-${THEME}`, mode: "qcm", question: "Ajoutée après coup ?", choices: ["A", "B"], answer: "A" })
      .run();

    const second = await collectQuestionIdsWithTypes(getDb());
    assert.equal(second.length, 4, "le corpus a été relu alors qu'il venait de l'être");

    viderLeCorpus();
    const troisieme = await collectQuestionIdsWithTypes(getDb());
    assert.equal(troisieme.length, 5, "le cache vidé n'a pas rendu la main à la base");

    await getDb().delete(quizQuestion).where(eq(quizQuestion.id, "intruse")).run();
    viderLeCorpus();
  });
});
```

- [ ] **Étape 2 : le lancer pour le voir échouer**

Lancer : `npx tsx --test lib/quiz/cache-corpus.test.ts`
Attendu : ÉCHEC — le module `./cache-corpus` n'existe pas.

- [ ] **Étape 3 : écrire le minimum**

Créer `lib/quiz/cache-corpus.ts` :

```ts
import type { QuestionDuTirage } from "@/lib/quiz/queries";

/**
 * Le corpus réduit, en mémoire de processus.
 *
 * `collectQuestionIdsWithTypes` ramène trois colonnes de tout le contenu —
 * quelques milliers de lignes — et n'est mémoïsée que par le `cache()` de
 * React, c'est-à-dire **par requête HTTP**. C'était sans conséquence tant
 * qu'on tirait à la création d'une partie. Le Battle Royale rallonge sa liste
 * en cours de route, et cinquante arbitres tombent sur la même charnière :
 * cinquante lectures du corpus en un instant, dans un mode dont toute la
 * conception vise cent soixante-quinze lignes par seconde.
 *
 * Même motif et même justification que lib/duel/cache-questions.ts : le
 * corpus est du contenu figé, écrit par Hyphe ; une correction faite là-bas
 * pendant qu'on joue arrive au lot suivant. En mémoire de processus, donc
 * perdu à chaque démarrage à froid et non partagé entre instances — c'est
 * voulu, il n'y a rien à invalider quand tout expire tout seul.
 */

/** Assez pour tenir une rafale de charnières, assez court pour ne rien figer. */
export const DUREE_CACHE_CORPUS_MS = 60_000;

let entree: { corpus: QuestionDuTirage[]; jusqua: number } | null = null;

export function corpusEnCache(maintenant = Date.now()): QuestionDuTirage[] | null {
  if (!entree || entree.jusqua <= maintenant) {
    entree = null;
    return null;
  }
  return entree.corpus;
}

export function mettreLeCorpusEnCache(corpus: QuestionDuTirage[], maintenant = Date.now()): void {
  entree = { corpus, jusqua: maintenant + DUREE_CACHE_CORPUS_MS };
}

/** Pour les tests, et pour le jour où l'on voudra forcer une relecture. */
export function viderLeCorpus(): void {
  entree = null;
}
```

Dans `lib/quiz/queries.ts`, renommer l'enveloppe `cache()` existante en `lireLeCorpus` (le corps ne change pas d'une ligne) et poser le cache de processus par-dessus :

```ts
const lireLeCorpus = cache(async (db: DrizzleDb): Promise<QuestionDuTirage[]> => {
  // …corps inchangé de l'ancienne collectQuestionIdsWithTypes…
});

/**
 * Tout le corpus, réduit à ce qui sert à choisir.
 *
 * Deux caches empilés, et ils ne font pas le même travail : celui de React
 * dédouble les appels d'UNE requête (le tirage et le choix des thèmes passent
 * tous deux par ici), celui de cache-corpus.ts couvre la rafale de requêtes
 * d'une même charnière de Battle Royale. Sans le second, cinquante arbitres
 * relisent cinquante fois le même contenu figé.
 *
 * **`db` n'est plus consulté quand le cache est chaud.** Il n'y a qu'une base
 * de contenu, et les deux appelants passent `getDb()` : le cas ne se présente
 * pas. Le jour où un outil lirait deux bases dans un même processus, c'est
 * `viderLeCorpus()` entre les deux — ou une clé par base.
 */
export async function collectQuestionIdsWithTypes(db: DrizzleDb): Promise<QuestionDuTirage[]> {
  const enCache = corpusEnCache();
  if (enCache) return enCache;
  const corpus = await lireLeCorpus(db);
  mettreLeCorpusEnCache(corpus);
  return corpus;
}
```

Et dans `lib/test-support/db.ts`, ajouter en tête `import { viderLeCorpus } from "@/lib/quiz/cache-corpus";` — ce fichier n'importe rien de `lib/quiz/` aujourd'hui —, puis à la fin de `seedThemes` :

```ts
  // Un thème semé après un premier tirage resterait invisible une minute :
  // le corpus est mémoïsé en mémoire de processus, et un fichier de test qui
  // sème en deux temps verrait ses tests passer ou non selon leur ordre.
  viderLeCorpus();
```

- [ ] **Étape 4 : le lancer pour le voir passer**

Lancer : `npx tsx --test lib/quiz/cache-corpus.test.ts` puis `npm test` puis `npx tsc --noEmit`
Attendu : tout passe. Surveiller particulièrement `lib/duel/question-pool.test.ts` et `lib/duel/match.test.ts`, qui sèment puis tirent : c'est là qu'un cache mal vidé se voit.

- [ ] **Étape 5 : committer**

```bash
git add lib/quiz/cache-corpus.ts lib/quiz/cache-corpus.test.ts lib/quiz/queries.ts lib/test-support/db.ts
git commit -m "Mémoïse le corpus entre deux requêtes, pour tenir une charnière à cinquante"
```

---

### Tâche 2 : un lot qui ne rejoue rien de la partie en cours

`pickDuelQuestions(count, mode, theme, exclure)` a l'air taillée pour rallonger. Elle ne l'est pas, à cause d'une seule ligne (`question-pool.ts:65`) :

```ts
const pool = horsMatch.length >= count ? horsMatch : tout;
```

C'est un tout-ou-rien. Demander vingt questions alors qu'il en reste quinze fraîches en rend vingt tirées dans le vivier **entier**, rejeux compris, alors que quinze fraîches existaient. C'est le bon comportement pour un duel — une manche incomplète est pire qu'une répétition d'il y a trois jours — et exactement le mauvais ici : dans une même partie, remettre un identifiant déjà posé ne donne pas « une question revue », il donne un tour cassé (voir les pièges de la tâche 3).

Et la fenêtre de non-répétition n'a rien à faire dans un rallongement : ce sont des parties **précédentes** qu'elle protège, et « lever la fenêtre » veut simplement dire ne pas la consulter. Deux balayages de table en moins au passage — ni `duel_session` ni `partie` n'ont d'index sur `created_at`.

**Fichiers :**
- Modifier : `lib/duel/question-pool.ts`
- Test : `lib/duel/question-pool.test.ts`

**Interfaces :**
- Produit : `lotHorsPartie(taille: number, mode: "qcm" | "libre", theme: string | null, dejaPosees: readonly string[]): Promise<string[]>`.
- Consomme : le corpus mémoïsé de la tâche 1.

- [ ] **Étape 1 : écrire les tests qui échouent**

Dans `lib/duel/question-pool.test.ts`, compléter l'import avec `lotHorsPartie` et ajouter :

```ts
describe("le lot qui rallonge une partie en cours", () => {
  it("ne rend jamais une question déjà posée dans cette partie", async () => {
    const lot = await lotHorsPartie(10, "qcm", THEME, idsDuTheme.slice(0, 6));
    assert.deepEqual([...lot].sort(), idsDuTheme.slice(6), "le lot a repiqué dans ce qui était déjà posé");
  });

  it("rend moins que demandé plutôt que de repiocher", async () => {
    // pickDuelQuestions retomberait ici sur le vivier entier et rendrait dix
    // identifiants, dont des rejeux. Le tampon ne peut pas se le permettre.
    const lot = await lotHorsPartie(10, "qcm", THEME, idsDuTheme.slice(0, 8));
    assert.equal(lot.length, 2);
  });

  it("rend un tableau vide quand le vivier est à sec, et c'est un résultat", async () => {
    assert.deepEqual(await lotHorsPartie(10, "qcm", THEME, idsDuTheme), []);
  });

  it("ne consulte pas la fenêtre de non-répétition", async () => {
    // « Lever la fenêtre », c'est ne pas la regarder : les survivants ont vu
    // ces questions dans une partie PRÉCÉDENTE, il y a une heure, et une
    // partie qui ne s'arrête jamais est pire qu'une question revue.
    await poserPartie("pierre", idsDuTheme.slice(0, 5), new Date(9_000));
    const lot = await lotHorsPartie(5, "qcm", THEME, idsDuTheme.slice(5));
    assert.deepEqual([...lot].sort(), idsDuTheme.slice(0, 5), "le lot a évité les questions d'une partie récente");
  });

  it("reste dans le pool de démonstration quand la partie en vient", async () => {
    // Un compte de démo joue sur son propre lot, jamais sur le contenu : un
    // rallongement qui irait chercher du vrai contenu au milieu d'une partie
    // de démonstration lui donnerait des questions qu'elle ne sait pas servir.
    const lot = await lotHorsPartie(3, "qcm", null, ["demo-1", "demo-2"]);
    assert.equal(lot.length, 3);
    assert.ok(
      lot.every((id) => id.startsWith("demo-")),
      `le lot est sorti du pool de démonstration : ${lot.join(", ")}`,
    );
    assert.ok(!lot.includes("demo-1") && !lot.includes("demo-2"));
  });
});
```

- [ ] **Étape 2 : les lancer pour les voir échouer**

Lancer : `npx tsx --test lib/duel/question-pool.test.ts`
Attendu : ÉCHEC — `lotHorsPartie` n'est pas exporté.

- [ ] **Étape 3 : écrire le minimum**

Ajouter à `lib/duel/question-pool.ts`, juste après `pickDuelQuestions` :

```ts
/**
 * Un lot de questions pour rallonger une partie déjà commencée.
 *
 * Voisine de pickDuelQuestions, et non un paramètre de plus, pour deux
 * différences de fond :
 *
 * - **elle ne consulte pas la fenêtre de non-répétition.** C'est cela, lever
 *   la fenêtre : à ce stade il reste une poignée de survivants qui ont vu ces
 *   questions dans une partie PRÉCÉDENTE, il y a une heure, et une partie qui
 *   ne s'arrête jamais est pire qu'une question revue. Deux balayages de
 *   table en moins au passage — ni duel_session ni partie n'ont d'index sur
 *   created_at, et les royales font grossir leur blob question_ids.
 * - **elle ne retombe jamais sur le vivier entier.** Le `pool = horsMatch >= count ? … : tout`
 *   de pickDuelQuestions rendrait vingt identifiants quand il en reste quinze
 *   de frais, rejeux compris. Dans une même partie, un rejeu n'est pas une
 *   question revue : c'est un tour cassé.
 *
 * Rend donc entre zéro et `taille` identifiants, tous absents de `dejaPosees`.
 * Un tableau vide est un résultat, pas une panne.
 */
export async function lotHorsPartie(
  taille: number,
  mode: "qcm" | "libre",
  theme: string | null,
  dejaPosees: readonly string[],
): Promise<string[]> {
  const posees = new Set(dejaPosees);
  // Une partie de démonstration reste dans son pool : c'est la même règle
  // qu'à la création (voir creerPartie), et l'oublier donnerait à un compte
  // de démo des questions que sa base ne porte pas.
  if (dejaPosees.some(isDemoQuestionId)) {
    return shuffled(DEMO_QUESTIONS.filter((q) => !posees.has(q.id)))
      .slice(0, taille)
      .map((q) => q.id);
  }
  const tout = (await collectQuestionIdsWithTypes(getDb())).filter(
    (q) => q.mode === mode && matchesTheme(q.types, theme ?? "culture-generale"),
  );
  return shuffled(tout.filter((q) => !posees.has(q.id)))
    .slice(0, taille)
    .map((q) => q.id);
}
```

- [ ] **Étape 4 : les lancer pour les voir passer**

Lancer : `npx tsx --test lib/duel/question-pool.test.ts` puis `npm test`
Attendu : tout passe.

- [ ] **Étape 5 : committer**

```bash
git add lib/duel/question-pool.ts lib/duel/question-pool.test.ts
git commit -m "Tire un lot qui ne rejoue rien de la partie en cours"
```

---

### Tâche 3 : le tampon, dans l'UPDATE déjà gardé

`BORNES.questions.max = 30`, et une royale à cinquante dépasse trente questions dans la majorité des parties. Le rallongement n'est donc pas un filet de sécurité rare : **c'est le régime ordinaire du mode.**

Il se plie dans le `set` de l'`UPDATE` existant (`jeu.ts:247-269`), celui dont le `where` porte `currentIndex = celui lu AND status = 'playing'`. C'est cette garde — et elle seule — qui rend cinquante tirages concurrents inoffensifs : `melange` étant aléatoire, cinquante arbitres tirent cinquante lots **différents**, un seul atterrit, les quarante-neuf autres sont jetés avec l'écriture qui les portait. Un `UPDATE` séparé perdrait la garde et appendrait mille questions.

Et un lot **d'avance**, jamais à l'épuisement : sinon le tirage se paie dans la requête de charnière, celle que quarante-neuf personnes attendent.

**Fichiers :**
- Modifier : `lib/multi/royale.ts`, `lib/multi/jeu.ts`
- Test : `lib/multi/royale.test.ts`, `lib/multi/royale-tampon.test.ts` *(créé)*, `lib/multi/salle-jeu.test.ts`

**Interfaces :**
- Produit : `LOT_ROYALE = 20`, `MARGE_ROYALE = 5`, `fautRallonger(nbQuestions: number, suivante: number, marge?): boolean`.
- Consomme : `lotHorsPartie` (tâche 2), le corpus mémoïsé (tâche 1), `finParElimination` (étape 1).
- **Trois noms cités plus bas appartiennent à l'étape 2b**, et c'est le seul endroit où la coupe se voit : les blocs qui suivent sont recopiés tels qu'ils ont été écrits quand les deux étapes n'en faisaient qu'une. Ce sont `royale` — le raccourci local de `p.modeDeJeu === "royale"` dans `arbitrerPartie`, posé par l'étape 2b, tâche 2 —, `dureeDuBalayage` (étape 2b, tâche 3) et l'aide `lirePartie` de `salle-jeu.test.ts` (étape 2b, tâche 1). **2a passant en premier, aucun des trois n'existe encore.** Donc : écrire `p.modeDeJeu === "royale"` en toutes lettres, laisser la ligne `questionStartedAt` telle qu'elle est aujourd'hui — `nextWholeSecond(Date.now() + lectureDe(enonce))` — de sorte que seul `...(lot.length > 0 ? { questionIds } : {})` s'ajoute au `set`, et poser l'aide en tête de `salle-jeu.test.ts` si elle n'y est pas :

  ```ts
  const lirePartie = async (partieId: string) => (await db.select().from(partie).where(eq(partie.id, partieId)).get())!;
  ```

  Quand 2b viendra, sa tâche 2 posera `royale` et sa tâche 3 réécrira cette ligne `questionStartedAt` : les deux plans se rejoignent alors exactement sur le bloc montré ici, et c'est pourquoi il est laissé tel quel plutôt que réécrit.

- [ ] **Étape 1 : écrire les tests qui échouent**

Dans `lib/multi/royale.test.ts`, compléter l'import avec `fautRallonger, MARGE_ROYALE` :

```ts
describe("quand aller chercher d'autres questions", () => {
  it("ne bouge pas tant qu'on est loin du bout", () => {
    assert.equal(fautRallonger(30, 10), false);
  });

  it("part dès qu'on entre dans la marge", () => {
    assert.equal(fautRallonger(30, 30 - MARGE_ROYALE), true);
    assert.equal(fautRallonger(30, 30 - MARGE_ROYALE - 1), false);
  });

  it("part aussi quand on a dépassé le bout", () => {
    // Le cas d'une partie déjà arrivée au bout de sa liste : c'est le seul
    // moment où le rallongement décide de la fin de la partie.
    assert.equal(fautRallonger(30, 30), true);
    assert.equal(fautRallonger(3, 7), true);
  });
});
```

Créer `lib/multi/royale-tampon.test.ts` — un fichier à part parce qu'il lui faut un thème semé, là où `salle-jeu.test.ts` joue sur le pool de démonstration :

```ts
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie } from "@/lib/db/schema";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { questionTimerSeconds } from "@/lib/duel/scoring";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { arbitrerPartie } from "./jeu";
import { creerPartie, lancerPartie, rejoindrePartie } from "./salle";

const HOTE = "pierre";
const INVITE = "tony";
let db: DrizzleDb;
let cleanup: () => void;

before(async () => {
  ({ db, cleanup } = await useTestDb());
  // Deux thèmes : l'un a de quoi rallonger, l'autre est exactement épuisé par
  // la partie qu'on y joue.
  await seedThemes([
    { slug: "cg-large", name: "Large", questions: 8 },
    { slug: "cg-juste", name: "Juste", questions: 6 },
  ]);
});
after(() => cleanup());

const lirePartie = async (id: string) => (await db.select().from(partie).where(eq(partie.id, id)).get())!;

/** Une royale à deux sur un thème semé, posée sur sa dernière question, chrono passé. */
async function royaleAuBout(theme: string, count: number) {
  const { id, code } = await creerPartie(HOTE, { count, theme, mode: "royale", viesInitiales: 3 });
  await rejoindrePartie(code, INVITE);
  await lancerPartie(id, HOTE);
  const p = await lirePartie(id);
  const qid = p.questionIds[count - 1];
  const limite = questionTimerSeconds((await getQuestionsByIds([qid])).get(qid) ?? null, p.timerSeconds) * 1000;
  await db
    .update(partie)
    .set({ currentIndex: count - 1, questionStartedAt: new Date(Date.now() - limite - 1_000) })
    .where(eq(partie.id, id))
    .run();
  return { id, avant: p.questionIds };
}

describe("le tampon de questions", () => {
  it("va chercher un lot plutôt que de s'arrêter au bout de la liste", async () => {
    // Huit questions au thème, six tirées : arrivé au bout, il en reste deux
    // à poser. Sans rallongement la partie s'arrêtait là — à la question six
    // d'un mode qui se dit illimité.
    const { id, avant } = await royaleAuBout("cg-large", 6);
    await arbitrerPartie(id, HOTE);

    const p = await lirePartie(id);
    assert.equal(p.status, "playing", "la partie s'est arrêtée alors qu'il restait des questions");
    assert.equal(p.questionIds.length, 8, "le lot n'a pas été ajouté");
    assert.deepEqual(p.questionIds.slice(0, 6), avant, "le rallongement a réécrit ce qui était déjà posé");
    assert.equal(new Set(p.questionIds).size, 8, "le lot a reposé une question déjà tirée");
  });

  it("s'arrête quand il n'y a vraiment plus rien à poser", async () => {
    // Six questions au thème, six tirées : le lot revient vide, et c'est un
    // résultat. Cette moitié-là ne pouvait pas échouer avant le rallongement
    // — elle est là pour borner la précédente, pas pour la doubler. C'est
    // aussi le chemin NORMAL des parcours : e2e-contenu.db n'a que
    // vingt-quatre questions quand une royale de bots en consomme une
    // trentaine.
    const { id } = await royaleAuBout("cg-juste", 6);
    await arbitrerPartie(id, HOTE);

    const p = await lirePartie(id);
    assert.equal(p.status, "finished");
    assert.equal(p.questionIds.length, 6, "le vivier à sec a quand même rallongé la liste");
  });
});
```

Enfin, **adapter le test existant que le tampon contredit**. Dans `lib/multi/salle-jeu.test.ts`, `it("ne touche pas à la liste quand ce sont les questions qui s'épuisent", …)` : la liste d'une royale grandit désormais, ce qu'il gardait vraiment c'est que rien n'est **retiré**. Son corps devient :

```ts
    const { id, questionId } = await royaleLancee(3);
    const avant = (await lirePartie(id)).questionIds;
    await poserUneReponse(id, questionId, HOTE, true);
    await poserUneReponse(id, questionId, INVITE, true);
    await fermerLaQuestion(id);
    const p = await lirePartie(id);
    // La troncature est réservée à la fin par élimination : une partie qui
    // continue ne doit rien perdre — elle a même le droit de s'allonger.
    assert.deepEqual(p.questionIds.slice(0, 3), avant, "une partie qui continue a perdu des questions");
    assert.ok(p.questionIds.length >= 3);
```

- [ ] **Étape 2 : les lancer pour les voir échouer**

Lancer : `npx tsx --test lib/multi/royale.test.ts lib/multi/royale-tampon.test.ts lib/multi/salle-jeu.test.ts`
Attendu : ÉCHEC — `fautRallonger` n'est pas exporté ; et dans `royale-tampon.test.ts`, « va chercher un lot » échoue avec `status` à `finished` et une liste restée à six.

- [ ] **Étape 3 : écrire le minimum**

Ajouter à `lib/multi/royale.ts` :

```ts
/**
 * La taille d'un lot de rallongement.
 *
 * Vingt : assez gros pour qu'une partie médiane n'en tire qu'un seul, assez
 * petit pour que la colonne question_ids reste sous deux kilo-octets dans
 * presque toutes les parties. Sa taille n'est d'ailleurs pas le risque —
 * deux cents questions font sept kilo-octets, trois ordres de grandeur sous
 * les limites de SQLite ; ce qu'elle coûte, c'est d'être relue en entier à
 * chaque lecture de la partie, et à trois requêtes par seconde c'est de
 * l'ordre du rien.
 */
export const LOT_ROYALE = 20;

/** Combien de questions d'avance on garde devant soi. */
export const MARGE_ROYALE = 5;

/**
 * Faut-il aller chercher d'autres questions ?
 *
 * Un lot D'AVANCE, jamais à l'épuisement. À l'épuisement, le tirage se paie
 * dans la requête de charnière — celle que quarante-neuf personnes attendent
 * pour voir la question suivante, et qui a besoin de l'énoncé tout de suite
 * pour dater son départ. Cinq questions d'avance, c'est soixante-quinze
 * secondes à quinze secondes la question : de quoi absorber un tirage lent,
 * et assez court pour qu'une partie qui s'arrête tôt n'ait pas tiré pour rien.
 */
export function fautRallonger(nbQuestions: number, suivante: number, marge = MARGE_ROYALE): boolean {
  return nbQuestions - suivante <= marge;
}
```

Dans `lib/multi/jeu.ts`, compléter les imports (`lotHorsPartie` depuis `@/lib/duel/question-pool`, `fautRallonger` et `LOT_ROYALE` depuis `@/lib/multi/royale`), puis remplacer le bloc qui décide de la fin (lignes 240-246) :

```ts
  const suivante = p.currentIndex + 1;
  // LE TAMPON — royale seulement, et un lot d'avance.
  //
  // Tiré ici, puis posé dans le `set` de l'UPDATE juste en dessous : c'est sa
  // garde — where(id, currentIndex lu, status 'playing') — qui rend cinquante
  // tirages concurrents inoffensifs. `melange` étant aléatoire, cinquante
  // arbitres tirent cinquante lots DIFFÉRENTS ; un seul atterrit, les autres
  // sont jetés avec l'écriture qui les portait. Un UPDATE séparé perdrait la
  // garde et appendrait mille questions.
  //
  // Pas quand la partie se termine par élimination : la liste est alors
  // ramenée à ce qui a été joué, et lui ajouter un lot pour le retrancher
  // aussitôt serait un tirage payé pour rien.
  const lot =
    royale && !finParElimination && fautRallonger(p.questionIds.length, suivante)
      ? await lotHorsPartie(LOT_ROYALE, p.mode, p.theme, p.questionIds)
      : [];
  const questionIds = lot.length > 0 ? [...p.questionIds, ...lot] : p.questionIds;
  // En royale, la fin ne vient pas de l'épuisement des questions — il n'y en a
  // pas de nombre fixé — mais du dernier debout. Sauf quand le vivier est
  // vraiment à sec : on finit alors sur cette question, plutôt que de rejouer
  // une question déjà posée, ce qui casserait le tour au lieu de le répéter.
  const derniere = finParElimination || suivante >= questionIds.length;
  const enonce = derniere
    ? ""
    : ((await getQuestionsByIds([questionIds[suivante]])).get(questionIds[suivante])?.question ?? "");
```

Et dans la branche non-`derniere` du `.set()`, ajouter la liste :

```ts
        : {
            currentIndex: suivante,
            ...(lot.length > 0 ? { questionIds } : {}),
            questionStartedAt: nextWholeSecond(
              Date.now() + (royale ? dureeDuBalayage(enJeu.length) : 0) + lectureDe(enonce),
            ),
          },
```

- [ ] **Étape 4 : les lancer pour les voir passer**

Lancer : `npx tsx --test lib/multi/royale.test.ts lib/multi/royale-tampon.test.ts lib/multi/salle-jeu.test.ts` puis `npm test`
Attendu : tout passe. Vérifier que « une royale finie tôt ne traîne pas les questions jamais posées » est toujours vert : c'est la cohabitation entre la troncature de l'étape 1 et le lot, deux écritures de `question_ids` dans le même `set`, sur des branches exclusives.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/royale.ts lib/multi/royale.test.ts lib/multi/royale-tampon.test.ts lib/multi/jeu.ts lib/multi/salle-jeu.test.ts
git commit -m "Rallonge la liste des questions d'une royale, dans l'UPDATE déjà gardé"
```

---

### Tâche 4 : le journal, et la mise en production

Pas de migration à cette étape : les quatre colonnes de l'étape 1 suffisent, et `partie.question_ids` est rallongée sans changer de forme. **Si le déroulé vous a fait produire un fichier sous `lib/db/duel-migrations/`, arrêtez-vous et cherchez pourquoi** — ce n'était pas le plan.

**Fichiers :**
- Modifier : `lib/changelog.ts`, `package.json`

- [ ] **Étape 1 : prendre la date et le numéro**

Lancer : `npm run journal`
Attendu : la date du jour et la dernière livraison. Deux cas, et la commande dit lequel :

- **si la dernière livraison est datée d'aujourd'hui**, compléter ses `entries` sans toucher au numéro ;
- **sinon**, ouvrir une livraison neuve avec le **deuxième chiffre** — pas le dernier. Ce n'est pas une journée de corrections : une royale n'est plus bornée à trente questions, elle va chercher ses questions toute seule, et le corpus cesse d'être relu à chaque tirage. C'est une mécanique.

À l'heure où ce plan s'écrit, c'est le **premier** cas : `v0.47.1` est datée d'aujourd'hui, et la commande répondra de la compléter. La branche « deuxième chiffre » ne servira que si l'exécution traverse minuit — ne pas la prendre par principe.

Reporter le même numéro dans `package.json`.

- [ ] **Étape 2 : écrire l'entrée**

Si la commande demande une livraison neuve, l'écrire en tête du tableau — le squelette entier, pas seulement les `entries` :

```ts
  {
    version: "0.48.0",        // le numéro que npm run journal donne pour « une mécanique »
    date: "AAAA-MM-JJ",       // celui que la commande affiche
    heure: "HH:MM",           // facultative, mais dans le fuseau d'où l'on pousse
    pousseur: "Pierre",       // ou "Tony" — LIEUX donne le fuseau
    title: "Une royale ne s'arrête plus au bout de sa liste",
    entries: [ /* l'entrée ci-dessous */ ],
  },
```

Le titre doit n'appartenir qu'à cette livraison (`changelog.test.ts` le vérifie), et la même version se reporte dans `package.json`. Si la commande dit au contraire de compléter la livraison du jour, n'ajouter que l'entrée et ne toucher ni au numéro, ni au titre, ni à `package.json`.

L'entrée doit porter **au moins un passage en `**gras**`** — `lib/changelog-texte.test.ts` échoue sinon. Une seule ici : l'étape 2b écrira les siennes, et le transport ne se raconte pas à moitié.

```ts
{
  kind: "changement",
  text: "Outillage&nbsp;: **une partie de Battle Royale ne s'arrête plus au bout de sa liste de questions**. Elle se rallonge d'elle-même par lots de vingt, sans jamais reposer une question déjà posée, et ne se termine plus que sur le dernier debout — ou faute de vivier, ce qui reste un résultat et non une panne. Une royale n'est donc plus bornée à trente questions. Au passage, le corpus n'est plus relu en entier à chaque tirage&nbsp;: il est gardé une minute en mémoire, sans quoi cinquante tirages simultanés liraient cent soixante-quinze mille lignes en un instant. Rien n'est encore jouable&nbsp;: le transport puis l'écran suivent. Rien à migrer, cette étape ne touche pas au schéma.",
},
```

- [ ] **Étape 3 : vérifier la suite entière**

Lancer : `npm test` puis `npx tsc --noEmit` puis `npm run lint`
Attendu : tout passe, y compris `lib/changelog.test.ts` (numéro unique, décroissant, `package.json` d'accord), `lib/changelog-texte.test.ts` (le gras) et `lib/a11y/inclusive.test.ts` (pas de point médian ; le journal est exempté des tournures genrées, pas de celui-là).

- [ ] **Étape 4 : pousser**

```bash
git add lib/changelog.ts package.json
git commit -m "Ouvre le journal sur le tampon de questions du Battle Royale"
git push
```

Le hook joue, du moins cher au plus cher : l'identité des commits, le lint, les tests unitaires, la construction, puis les parcours sur deux moteurs. **Ne pas utiliser `--no-verify`** sans le dire. C'est la seule porte : il n'y a plus d'intégration continue derrière.

Deux points à surveiller dans les parcours, parce que l'étape y touche indirectement :
- Le tirage passe maintenant par un corpus mémoïsé une minute. Un parcours qui sèmerait du contenu en cours de route ne le verrait pas ; `seedThemes` vide le cache, mais `scripts/semer-e2e.ts` tourne dans un autre processus, donc rien à faire de ce côté.
- `data/e2e-contenu.db` n'a que vingt-quatre questions, et une royale de bots en consomme une trentaine : c'est la branche « plus rien à poser » de la tâche 3 qui sert dans les parcours, pas le rallongement. Si un parcours de royale s'allongeait au lieu de finir, c'est que le lot est allé chercher hors du thème semé.

- [ ] **Étape 5 : déployer, et lire la version servie**

La porte franchie, la version part : `npm run deployer`.

Deux rappels qui ont coûté des heures et qui sont dans `AGENTS.md` : le déploiement lit les métadonnées git du dossier, donc **le commit de tête doit être de Pierre** — un `git pull` qui ramène du travail de Tony bloque la construction en silence, et le refus ne s'affiche que sur le tableau de bord de Vercel. Et **le vert du déploiement ne prouve pas que les joueurs l'ont** : lire la version sur la page servie avant d'annoncer qu'elle est en ligne.

---

## Ce qui suit

- **Étape 2b — le sondage aux charnières** : [`docs/superpowers/plans/2026-09-25-battle-royale-charnieres.md`](2026-09-25-battle-royale-charnieres.md). Une partie de royale ne parlera plus au serveur qu'une fois par question au lieu d'une fois par seconde : chrono fixe, une seule charge par tour qui porte à la fois la résolution et la question suivante, balayage joué côté navigateur, route `/api/royale/[id]` à part, et la boucle de `lib/reseau/sondage.ts` dont on ouvre le délai. À cinquante, 53 requêtes par seconde deviennent 3,2 et 10 250 lignes lues par seconde deviennent 175.

  Deux choses que 2b hérite d'ici, et qu'il vaut mieux savoir avant de l'ouvrir :

  1. **Le corpus est mémoïsé une minute en mémoire de processus** (tâche 1). C'est ce qui permet à cinquante arbitres de tomber sur la même charnière sans relire cinquante fois trois mille cinq cents lignes. `seedThemes` vide ce cache ; un test qui sème en deux temps sans passer par elle verra un corpus périmé, et ses assertions changeront selon leur ordre.
  2. **Le `set` de l'`UPDATE` d'`arbitrerPartie` porte maintenant `questionIds`** (tâche 3). La tâche 3 de 2b réécrit la ligne `questionStartedAt` du même objet pour lui faire attendre la fin du balayage : les deux écritures cohabitent dans le même `set`, sous la même garde, et sur des branches exclusives.

- **Étape 3 — l'écran**, qui vient après 2b : les colonnes latérales d'avatars, la grille balayée un par un, la route `/royale`, et les bots instanciés. Elle est annoncée en détail à la fin de 2b, qui lui laisse sept consignes.

- **Ce qui reste ouvert, et qui se tranche avec Pierre :**
  - **`BORNES.bots.max = 7`** empêche de remplir une royale de bots, et `BORNES.questions.max = 30` force le rallongement dans la plupart des parties. Les deux bornes n'ont pas suivi l'étape 1.
