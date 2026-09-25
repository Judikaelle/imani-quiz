# Battle Royale — étape 2 : le transport

> **Pour les agents :** SOUS-COMPÉTENCE REQUISE — utiliser `superpowers:subagent-driven-development` (recommandé) ou `superpowers:executing-plans` pour dérouler ce plan tâche par tâche. Les étapes sont des cases à cocher (`- [ ]`).

**But :** faire qu'une partie de Battle Royale ne parle au serveur qu'**une fois par question** au lieu d'une fois par seconde, et qu'elle ne s'arrête plus au bout d'une liste de questions fixée d'avance. Le chrono devient fixe, le balayage de la grille se joue côté navigateur à partir d'une seule charge, et la liste des questions se rallonge d'elle-même.

**Architecture :** rien de neuf sous `lib/multi/` — une couche de plus sur celle de l'étape 1. Les décisions pures (quand la question ferme, combien dure le balayage, dans combien de temps reparler) vont dans `lib/multi/royale.ts`, à côté de celles de l'étape 1. La charge de résolution — tout ce qu'un balayage a besoin de savoir, plus la question suivante — vit dans un nouveau `lib/multi/resolution.ts`, voisin de `lib/multi/etat.ts` et construit comme lui. Une route à part, `/api/royale/[id]`, sert la royale ; `/api/multi/[id]` n'est pas touchée. Côté navigateur, la boucle de `lib/reseau/sondage.ts` sert telle quelle, numéro de génération compris : on lui ouvre seulement son délai.

**Pile :** TypeScript, Next 16.3 (App Router), Drizzle + libSQL/Turso, tests `node:test` lancés par `tsx`.

**Spec :** [`docs/superpowers/specs/2026-09-25-battle-royale-design.md`](../specs/2026-09-25-battle-royale-design.md)
**Étape 1 :** [`docs/superpowers/plans/2026-09-25-battle-royale-moteur.md`](2026-09-25-battle-royale-moteur.md) — livrée en v0.47.1.

**Ce que l'étape 2 NE fait pas :** pas d'écran, pas de route `/royale`, pas d'avatars, pas de bots instanciés, **et pas de migration** — les quatre colonnes de l'étape 1 suffisent, `partie.question_ids` est rallongée et jamais réécrite. Le crochet de sondage est écrit et exporté, mais **rien ne le monte encore** : c'est l'étape 3 qui le branchera sur l'écran de royale. D'ici là, une partie `mode_de_jeu = 'royale'` continue de se jouer par les routes du Multijoueur, ce qui la garde testable seule.

## Ce que ça change, chiffré

Compté à cinquante joueurs, sur un cycle de question de 31,5 s (balayage 12,5 s + lecture ~4 s + chrono 15 s).

| | 50 joueurs, aujourd'hui | 50 joueurs, aux charnières |
|---|---|---|
| requêtes/s | ~53 | **~3,2** |
| lignes lues/s | ~10 250 | **~175** |
| partie de 30 min | ~18,4 M lignes, ~96 000 invocations | **~315 k lignes, ~5 700 invocations** |

Le détail, parce qu'aucun des trois chiffres du spec ne tient au recomptage :

- **Aujourd'hui, un relevé coûte 4N + 5 lignes**, pas 2N + 1. `etatDePartiePourLecteur` lit la partie et les N joueurs pour sa garde (`etat.ts:178-181`), `arbitrerPartie` les relit (`jeu.ts:116-118`), puis `lireEtatDePartie` une troisième fois avec les ≤N réponses du tour (`etat.ts:79-94`). À N = 50 : 205 lignes, × 50 relevés/s ≈ 10 250 lignes/s. Le tableau du spec (5 050) et celui d'une des trois conceptions (7 750) sous-comptent tous les deux ; le gain réel est donc meilleur qu'annoncé, mais **tout chiffre repris tel quel du spec sera faux**.
- **Requêtes d'aujourd'hui :** 50 relevés/s, plus un POST de réponse et son `poll()` de confirmation (`multi-play.tsx:163`) par joueur et par question. Sur 31,5 s : 1 575 + 50 + 50 = 1 675, soit 53 req/s.
- **Aux charnières :** 1 GET de charnière + 1 POST de réponse par joueur et par cycle. Le GET d'un non-meneur coûte 2N + 3 = 103 lignes (partie 1, joueurs 50, réponses du tour ≤50, deux questions par le cache) ; celui du meneur, qui arbitre, 6N + 7 = 307 ; le POST, 3 lignes une fois `membreDe` en place (52 sans elle). Total : 49 × 103 + 307 + 50 × 3 = 5 504 lignes par cycle, soit 175/s. **÷16 en requêtes, ÷59 en lignes** — ÷41 si l'on garde `partiePourJoueur` sur le chemin d'écriture.
- **Pas de pic tardif, et c'est contre-intuitif :** à cinq survivants le cycle raccourcit à ~20 s, mais cinq POSTent — les quarante-cinq autres regardent. 50 GET + 5 POST / 20,25 s = 2,7 req/s. Le maximum est au départ.

## Ce qu'on a tranché

Trois conceptions ont rendu, et elles se contredisent sur neuf points. Les arbitrages, avec leur raison :

1. **On ouvre le délai de `demarrerSondage` plutôt que d'écrire une seconde boucle.** L'objection — « à une charnière ratée il faut retenter tout de suite, pas ralentir » — confond deux choses. Un `fetch` qui échoue veut bien le repli exponentiel : le serveur ne répond pas, le marteler n'aide personne. Une charnière ratée, elle, est une **réponse** (`pas-encore`), qui dit elle-même dans combien de temps redemander. Les deux politiques ne se croisent jamais, et la boucle existante apporte le numéro de génération — exactement ce qui empêche deux chaînes de cohabiter quand une charnière ratée et une reprise sur `visibilitychange` se croisent (`sondage.ts:52-66`).
2. **`questionCloseRoyale` est une fonction à part, pas un paramètre `graceMs` sur `questionCloseMulti`.** Mettre la grâce à zéro ne suffirait pas : `questionCloseMulti` ferme aussi **tôt** dès que tous les attendus ont une `confidence`, et les bots en écrivent une (`jeu.ts:162`). Une table de bots — c'est-à-dire tous les parcours de l'étape 3 — fermerait donc chaque question au quart du chrono, et la charnière mentirait pour tout le monde.
3. **Pas de « marge de vol » côté serveur.** Accepter une réponse jusqu'à une seconde après l'échéance chevaucherait la fenêtre d'arbitrage (échéance + 300 ms pour le meneur) : la réponse arriverait après le décompte des vies, et le joueur se verrait répondre juste **et** perdre une vie. Pire que ce qu'on répare. La règle de `repondreMulti` ne bouge pas, elle est **dite** au journal et pinée par un test, et c'est l'écran qui fermera les propositions un souffle avant l'heure (étape 3).
4. **`doitArbitrerMulti` prend des options, pas un `graceDe(mode)`.** `regles.ts` ne connaît pas les modes de jeu au-delà du plafond ; lui faire porter une table de replis y ferait entrer la royale. Un objet `{ limitMs?, repliMs? }` laisse les deux appelants actuels rigoureusement identiques.
5. **Une route `/api/royale/[id]` à part, pas un `?arbitrer=1` sur `/api/multi/[id]`.** La route du Multijoueur promet « arbitre puis lit » ; c'est son moteur. Lui ajouter un mode « ne pas arbitrer » met le classique à un changement d'appelant d'une partie qui n'avance plus.
6. **`prochainDelaiDeRoyale` ignore les échecs.** Elle vit dans `lib/multi/royale.ts`, lu par le serveur ; `delaiApres` vit dans un module `"use client"`. Importer l'un dans l'autre ferait passer une fonction de décision serveur par une référence client. La politique d'échec reste donc dans le crochet, qui connaît les deux.
7. **Une seule charnière par question, pas deux.** La charge de résolution porte la question suivante (`suite`). Les « deux rendez-vous » du spec — résolution, puis question d'après — n'en font qu'un, et c'est ce qui fait tomber le compte de quatre requêtes par question à deux.
8. **Le tampon reste propre à la royale, et `totalQuestions` ne change pas à cette étape.** Une partie classique a un nombre de questions *choisi* par l'hôte ; le rallonger serait changer sa partie sous lui. Et la barre « Question N/M » est une décision d'écran : elle part avec l'écran de royale, à l'étape 3.
9. **Le salon garde sa cadence d'une seconde.** Rien ne date l'arrivée du trente-septième joueur ni le clic « Lancer » de l'hôte : il n'y a pas de charnière à viser. C'est le mur suivant, pas celui-ci.

## Contraintes générales

- **Le métier s'écrit en français.** Les noms de `lib/` et des composants sont français ; ceux du cadriciel restent anglais.
- **Les textes affichés sont en écriture épicène.** `lib/a11y/inclusive.test.ts` relit `app/`, `components/` et `lib/` : il échoue sur un point médian (`prêt·e`, `prêt(e)`) et sur `/\bprêts?\b/i`, `/\bsûre?s? de\b/i`, `/non connecté/i`, `/deux joueurs/i`, `/\bveinards?\b/i`. `lib/changelog.ts` est exempté de la seconde règle, pas de la première.
- **Aucune migration dans cette étape**, et c'est à vérifier plutôt qu'à supposer : si une tâche vous conduit à toucher `lib/db/schema.ts`, **arrêtez-vous** — ce n'était pas le plan. Le rallongement écrit dans `partie.question_ids`, colonne existante. (Pour mémoire, si le besoin naissait : `npm run db:generate`, committer le SQL, puis `npx tsx --env-file=.env.secrets.local lib/db/migrate-duel.ts` **avant** de pousser ; le script annonce LOCALE ou DISTANTE, le lire.)
- **Tout changement visible en jouant va dans `lib/changelog.ts`**, outillage compris, avec le même numéro reporté dans `package.json`. `npm run journal` donne la date et le numéro.
- **Un correctif ne part jamais seul :** le test ne compte que si on l'a vu échouer sans le correctif. Deux tests de ce plan ne peuvent structurellement pas échouer — ils sont signalés là où ils sont, avec ce qu'ils bornent.
- **Jamais de `-c user.name` ni `-c user.email` sur `git commit`.**
- **`tsx` ne vérifie pas les types :** un test rouge l'est par une assertion, pas par une signature. `npx tsc --noEmit` est l'autre moitié, et plusieurs tâches la demandent explicitement.
- **Lancer un fichier de test seul :** `npx tsx --test lib/multi/royale.test.ts`. Toute la suite : `npm test`.
- **Ne pas lancer les parcours** pendant le déroulé : `npm run e2e` occupe le port 3210 et les bases partagées, une seule exécution à la fois.

## Points de vigilance

Cinq classes d'entrée que le spec implique sans qu'aucune tâche ne les exerce naturellement. Chacune reçoit son test dans la tâche qui possède le code.

1. **Une royale dont tout le monde a posé une certitude** — c'est-à-dire une table de bots, donc tous les parcours de l'étape 3. `questionCloseMulti` fermerait la question au premier arbitrage, plusieurs secondes avant l'échéance que le client vise : la charnière tomberait sur une question déjà dépassée, à chaque tour. *(Tâche 1)*
2. **Le meneur ferme son onglet pile à la charnière.** Personne n'arbitre, les quarante-neuf autres reçoivent `pas-encore`, et l'écran gèle quarante-cinq secondes. `meneurDe` ne le voit pas partir — il ne filtre que `abandonne` — il n'y a donc pas d'élection à écrire, seulement un repli assez court. *(Tâche 2)*
3. **Un onglet gelé qui revient après une charnière ratée**, et demande un tour que le serveur a dépassé. Seul le dernier tour fermé est reconstructible : `dernier_tour_perdu` n'en porte qu'un. Le client doit être renvoyé au direct sans balayage, pas laissé sur une grille périmée qui continue de décompter. *(Tâche 9)*
4. **Le vivier épuisé en cours de partie.** `data/e2e-contenu.db` n'a que vingt-quatre questions et une royale de bots en consomme une trentaine : la branche « plus rien à poser » est le chemin **normal** des parcours, pas un cas limite. Elle doit finir la partie sur les survivants, jamais rejouer une question déjà posée — la clé `partie_reponse_unique(partie_id, username, question_id)` rendrait le tour faux, pas répétitif. *(Tâche 7)*
5. **Une réponse cliquée avant l'échéance et arrivée après.** Le client est en retard de la latence descendante : c'est le cas courant, pas l'exception. `repondreMulti` la refuse en silence, et le silence coûte une vie. C'est le comportement, pas un défaut — il se pine et il se dit. *(Tâche 11)*

---

## Structure des fichiers

| Fichier | Responsabilité |
|---|---|
| `lib/multi/royale.ts` *(modifié)* | Toutes les décisions pures de l'étape : fermeture au chrono, durée du balayage, constantes et délai de charnière, gigue, seuil de rallongement. |
| `lib/multi/royale.test.ts` *(modifié)* | Leurs tests. |
| `lib/multi/regles.ts` *(modifié)* | `doitArbitrerMulti` accepte un chrono effectif et un repli. |
| `lib/multi/jeu.ts` *(modifié)* | Les quatre branchements d'`arbitrerPartie` : fermeture, repli, départ décalé du balayage, lot de questions. Et l'allègement de `repondreMulti` / `miserMulti`. |
| `lib/multi/resolution.ts` *(créé)* | La charge de résolution d'un tour, et ce que l'adresse demande. |
| `lib/multi/resolution.test.ts` *(créé)* | Ses tests, contre une vraie base. |
| `lib/multi/royale-tampon.test.ts` *(créé)* | Le rallongement contre un thème semé, pour éprouver le vivier à sec. |
| `lib/multi/etat.ts` *(modifié)* | `JoueurVu` porte les vies ; `EtatDePartie` dit les miennes. |
| `lib/multi/salle.ts` *(modifié)* | `membreDe` : une ligne au lieu de cinquante. |
| `app/api/royale/[id]/route.ts` *(créé)* | Le sondage de la royale. |
| `lib/reseau/sondage.ts` *(modifié)* | La boucle accepte qu'on lui dicte son prochain rendez-vous. |
| `lib/reseau/charnieres.ts` *(créé)* | Le crochet qui s'en sert. |
| `lib/duel/question-pool.ts` *(modifié)* | `lotHorsPartie` : un lot qui ne rejoue rien de la partie. |
| `lib/quiz/cache-corpus.ts` *(créé)* + `lib/quiz/queries.ts` *(modifié)* | Le corpus ne se relit pas cinquante fois par charnière. |
| `lib/test-support/db.ts` *(modifié)* | `seedThemes` vide le cache du corpus. |
| `lib/changelog.ts`, `package.json` *(modifiés)* | Le journal. |

---

### Tâche 1 : une question de royale se ferme au chrono

**Le point bloquant de l'étape.** Aujourd'hui `questionCloseMulti` (`regles.ts:89`) ferme à `limitMs + 45 s`, ou plus tôt si **tous** les attendus ont une `confidence`. La royale n'a pas de certitude à miser : la condition n'est jamais remplie par un humain, et une question de royale reste donc ouverte trois quarts de minute après son chrono. Le client qui vise sa charnière à l'échéance la trouverait ouverte, redemanderait, et le sondage aux charnières redeviendrait un sondage tout court.

Et l'inverse est tout aussi mortel : les bots, eux, écrivent une certitude (`jeu.ts:162`). Une table de bots fermerait donc chaque question **avant** l'échéance, à un instant que personne ne peut prévoir.

Il faut les deux moitiés d'un coup : **pas de grâce, et pas de fermeture anticipée**. Ce n'est pas une paresse, c'est la précondition du transport — si l'instant de résolution pouvait bouger, il faudrait le guetter, donc sonder, et il n'y aurait plus de silence à acheter. Le prix est l'air mort d'une question facile ; il est accepté au spec, et il se comble à l'écran, pas au réseau.

**Fichiers :**
- Modifier : `lib/multi/royale.ts`, `lib/multi/jeu.ts`
- Test : `lib/multi/royale.test.ts`, `lib/multi/salle-jeu.test.ts`

**Interfaces :**
- Produit : `questionCloseRoyale(elapsedMs: number, limitMs: number): boolean`.
- Consomme : rien de l'étape 2 ; `survivants` et le branchement `p.modeDeJeu === "royale"` de l'étape 1.

- [ ] **Étape 1 : écrire les tests qui échouent**

Dans `lib/multi/royale.test.ts`, compléter l'import avec `questionCloseRoyale` et ajouter :

```ts
describe("la fermeture d'une question de royale", () => {
  it("ferme à l'échéance, pas une milliseconde avant", () => {
    assert.equal(questionCloseRoyale(14_999, 15_000), false);
    assert.equal(questionCloseRoyale(15_000, 15_000), true);
    assert.equal(questionCloseRoyale(15_001, 15_000), true);
  });

  it("ne regarde ni les réponses ni les certitudes", () => {
    // Elle ne les prend même pas en paramètre, et c'est le point : l'instant
    // de résolution doit être connu d'avance pour que le client puisse le
    // viser sans rien demander.
    assert.equal(questionCloseRoyale(1_000, 15_000), false);
  });

  it("tient sur un chrono allongé — questionTimerSeconds étire les questions longues", () => {
    assert.equal(questionCloseRoyale(20_000, 37_000), false);
    assert.equal(questionCloseRoyale(37_000, 37_000), true);
  });
});
```

Puis, dans `lib/multi/salle-jeu.test.ts`, ajouter d'abord trois aides que les tâches suivantes réutiliseront, juste après `viesDe` — et compléter les imports avec `getQuestionsByIds` depuis `@/lib/duel/question-pool` et `questionTimerSeconds` depuis `@/lib/duel/scoring` :

```ts
const lirePartie = async (partieId: string) => (await db.select().from(partie).where(eq(partie.id, partieId)).get())!;

/** Recule le départ de la question en cours de `ms`, sans arbitrer. */
async function reculer(partieId: string, ms: number) {
  await db
    .update(partie)
    .set({ questionStartedAt: new Date(Date.now() - ms) })
    .where(eq(partie.id, partieId))
    .run();
}

/**
 * Le chrono EFFECTIF de la question en cours.
 *
 * Pas `timerSeconds` : questionTimerSeconds l'allonge sur les questions
 * longues, et le tirage change d'une exécution à l'autre. Un test qui
 * supposerait quinze secondes passerait ou non selon la question tombée.
 */
async function limiteDe(partieId: string) {
  const p = await lirePartie(partieId);
  const qid = p.questionIds[p.currentIndex];
  const q = (await getQuestionsByIds([qid])).get(qid) ?? null;
  return questionTimerSeconds(q, p.timerSeconds) * 1000;
}
```

Et le nouveau `describe`, à la suite de `describe("une partie royale", …)` :

```ts
describe("le chrono d'une royale est fixe", () => {
  it("ferme la question à l'échéance, sans attendre la grâce", async () => {
    // Personne n'a posé de certitude — la royale n'en mise pas. questionCloseMulti
    // attendrait donc limitMs + 45 s, et le client qui vise sa charnière à
    // l'échéance trouverait la question ouverte trois quarts de minute.
    const { id, questionId } = await royaleLancee(3);
    await db
      .insert(partieReponse)
      .values({ partieId: id, username: HOTE, questionId, correct: true, choice: "x", answeredAtMs: 500, confidence: null })
      .run();
    await reculer(id, (await limiteDe(id)) + 1_000);
    await arbitrerPartie(id, HOTE);

    assert.equal((await lirePartie(id)).currentIndex, 1, "la question n'a pas tourné à son échéance");
  });

  it("ne ferme pas avant l'échéance, même quand tout le monde a répondu et engagé", async () => {
    // Les bots posent bel et bien une certitude en écrivant : sans cette
    // règle, une table de bots fermerait chaque question au quart du chrono,
    // à un instant qu'aucun client ne peut prévoir.
    const { id, questionId } = await royaleLancee(3);
    await poserUneReponse(id, questionId, HOTE, true);
    await poserUneReponse(id, questionId, INVITE, true);
    await arbitrerPartie(id, HOTE);

    assert.equal((await lirePartie(id)).currentIndex, 0, "la question a tourné avant son chrono");
  });

  it("laisse au Multijoueur classique sa fermeture au dernier engagement", async () => {
    const { id, questionId } = await partieLancee();
    await poserUneReponse(id, questionId, HOTE, true);
    await poserUneReponse(id, questionId, INVITE, true);
    await arbitrerPartie(id, HOTE);

    assert.equal((await lirePartie(id)).currentIndex, 1, "le classique a perdu sa fermeture anticipée");
  });
});
```

Enfin, **réécrire le test existant que la nouvelle règle contredit**. Dans `describe("un éliminé ne retient plus rien", …)`, le corps de `it("ne fait pas attendre la clôture d'une question", …)` devient :

```ts
    const { id, questionId } = await royaleATrois(3);
    await db
      .update(partieJoueur)
      .set({ vies: 0 })
      .where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, TIERS)))
      .run();

    // La clôture ne dépend plus des engagements : elle est au chrono, et
    // l'éliminé n'y est pour rien dans un sens ni dans l'autre. Ce que ce
    // test garde désormais, c'est qu'il ne bloque pas le tour et qu'il ne
    // reperd pas de vie — il est sorti des survivants, il ne tombe pas deux fois.
    await poserUneReponse(id, questionId, HOTE, true);
    await poserUneReponse(id, questionId, INVITE, true);
    await reculer(id, (await limiteDe(id)) + 1_000);
    await arbitrerPartie(id, HOTE);

    assert.equal((await lirePartie(id)).currentIndex, 1, "la question n'a pas tourné au chrono");
    assert.equal((await viesDe(id)).get(TIERS), 0, "l'éliminé a reperdu une vie");
```

- [ ] **Étape 2 : les lancer pour les voir échouer**

Lancer : `npx tsx --test lib/multi/royale.test.ts lib/multi/salle-jeu.test.ts`
Attendu : ÉCHEC — `questionCloseRoyale` n'est pas exporté, et dans `salle-jeu` deux échecs d'assertion : « la question n'a pas tourné à son échéance » (`currentIndex` vaut 0) et « la question a tourné avant son chrono » (`currentIndex` vaut 1). Le test du classique, lui, passe déjà : il est là pour garder ce qui ne doit pas bouger.

- [ ] **Étape 3 : écrire le minimum**

Ajouter à `lib/multi/royale.ts` :

```ts
/**
 * Une question de royale est-elle close ?
 *
 * Au chrono, et à rien d'autre. Ni la grâce de quarante-cinq secondes — elle
 * est faite pour laisser poser une certitude, et la royale n'en mise pas — ni
 * la fermeture anticipée quand tout le monde s'est engagé, même si les
 * cinquante ont répondu en quatre secondes.
 *
 * Ce n'est pas une paresse : c'est la précondition du transport. Le client ne
 * peut viser sa charnière — et donc se taire pendant quinze secondes — que si
 * l'instant de résolution est connu d'avance. Une question qui pourrait se
 * fermer plus tôt devrait être guettée, donc sondée, et il n'y aurait plus de
 * silence à acheter.
 *
 * Le prix est l'air mort d'une question facile. Il se comble à l'écran, pas
 * au réseau.
 */
export function questionCloseRoyale(elapsedMs: number, limitMs: number): boolean {
  return elapsedMs >= limitMs;
}
```

Dans `lib/multi/jeu.ts`, compléter l'import de `@/lib/multi/royale` avec `questionCloseRoyale`, puis remplacer la ligne 173 :

```ts
  // La royale ferme au chrono ; le classique au dernier engagement, ou à la
  // grâce. Deux règles, et non un paramètre : voir questionCloseRoyale.
  const close =
    p.modeDeJeu === "royale"
      ? questionCloseRoyale(elapsedMs, limitMs)
      : questionCloseMulti(attendus, reponses, elapsedMs, limitMs);
  if (!close) return;
```

`attendus` (ligne 172) devient sans objet en royale : on le laisse se calculer plutôt que de découper le bloc — il est inoffensif, et il sert encore à faire jouer les bots juste au-dessus.

- [ ] **Étape 4 : les lancer pour les voir passer**

Lancer : `npx tsx --test lib/multi/royale.test.ts lib/multi/salle-jeu.test.ts` puis `npm test`
Attendu : tout passe. Vérifier en particulier que `lib/multi/match.test.ts` et les tests des Playoffs sont verts : ils passent tous par `arbitrerPartie`, et c'est le classique qui ne doit rien perdre.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/royale.ts lib/multi/royale.test.ts lib/multi/jeu.ts lib/multi/salle-jeu.test.ts
git commit -m "Ferme une question de royale à son chrono, jamais avant ni après"
```

---

### Tâche 2 : le repli d'arbitrage devient propre au mode

Aux charnières, **seul le meneur arbitre** : `doitArbitrerMulti` rend vrai pour lui toujours, et pour les autres seulement au-delà de `timerSeconds + 45 s` (`regles.ts:118`), or la charnière tombe à l'échéance + quelques centaines de millisecondes. C'est exactement ce qu'on veut — un arbitrage, quarante-neuf lectures.

Mais le filet des quarante-cinq secondes n'en est plus un. `meneurDe` ne filtre que `abandonne` : **un meneur qui ferme son onglet sans quitter reste meneur indéfiniment**, et quarante-neuf écrans gèlent trois quarts de minute à chaque question. Il n'y a pas d'élection à écrire, seulement un repli assez court pour ne pas se voir.

La fonction s'ouvre donc à deux valeurs que l'appelant seul connaît — le chrono effectif de la question et le temps d'attente avant le filet — mais **on ne les lui donne qu'en royale** : le classique reste au caractère près ce qu'il était. Son filet est fait pour un meneur devenu muet sur une question DÉJÀ close ; le retarder de vingt secondes n'allongerait que l'écran figé des sept autres, tandis que l'ouvrir trop tôt ne coûte rien — un arbitrage prématuré n'est qu'une lecture, `questionCloseMulti` refusant de fermer.

**Fichiers :**
- Modifier : `lib/multi/regles.ts`, `lib/multi/royale.ts`, `lib/multi/jeu.ts`
- Test : `lib/multi/regles.test.ts`, `lib/multi/salle-jeu.test.ts`

**Interfaces :**
- Produit : `REPLI_D_ARBITRAGE_ROYALE_MS = 4_000` dans `royale.ts` ; `doitArbitrerMulti(partie, joueurs, arbitre, maintenantMs, repli?: { limitMs?: number; repliMs?: number })`.
- Consomme : `questionCloseRoyale` de la tâche 1 (l'ordre des lectures d'`arbitrerPartie` change autour d'elle).

- [ ] **Étape 1 : écrire les tests qui échouent**

Dans `lib/multi/regles.test.ts` :

```ts
describe("le repli d'arbitrage", () => {
  const p = { hostUsername: "a", questionStartedAt: new Date(0), timerSeconds: 15 };
  const table = [
    { username: "a", abandonne: false },
    { username: "b", abandonne: false },
  ];

  it("garde quarante-cinq secondes quand on ne lui dit rien", () => {
    assert.equal(doitArbitrerMulti(p, table, "b", 59_000), false);
    assert.equal(doitArbitrerMulti(p, table, "b", 61_000), true);
  });

  it("accepte un repli plus court — celui de la royale", () => {
    // Quarante-cinq secondes d'écran figé dans une soirée à cinquante est
    // intenable : à la charnière, le meneur est le seul à arbitrer.
    assert.equal(doitArbitrerMulti(p, table, "b", 17_000, { repliMs: 3_000 }), false);
    assert.equal(doitArbitrerMulti(p, table, "b", 19_000, { repliMs: 3_000 }), true);
  });

  it("compte sur le chrono effectif, et non sur le réglage du salon", () => {
    // questionTimerSeconds étire le chrono d'une question longue : sans le
    // lui dire, le repli s'ouvrait avant même la fin du chrono.
    assert.equal(doitArbitrerMulti(p, table, "b", 61_000, { limitMs: 30_000 }), false);
    assert.equal(doitArbitrerMulti(p, table, "b", 76_000, { limitMs: 30_000 }), true);
  });

  it("laisse le meneur arbitrer à tout instant, quel que soit le repli", () => {
    assert.equal(doitArbitrerMulti(p, table, "a", 1, { repliMs: 3_000 }), true);
  });
});
```

Dans `lib/multi/salle-jeu.test.ts`, à la suite du `describe` de la tâche 1 :

```ts
describe("quand le meneur a fermé son onglet", () => {
  it("laisse un autre joueur reprendre l'arbitrage trois secondes après le chrono", async () => {
    // Le pire cas du mécanisme : personne n'arbitre à la charnière, et les
    // quarante-neuf autres reçoivent « pas encore ». meneurDe ne voit pas
    // partir un onglet fermé — il ne filtre que `abandonne` — donc le repli
    // est le seul filet.
    const { id } = await royaleLancee(3);
    const limite = await limiteDe(id);

    await reculer(id, limite + 1_000);
    await arbitrerPartie(id, INVITE);
    assert.equal((await lirePartie(id)).currentIndex, 0, "l'invité a arbitré avant le repli");

    await reculer(id, limite + REPLI_D_ARBITRAGE_ROYALE_MS + 1_000);
    await arbitrerPartie(id, INVITE);
    assert.equal((await lirePartie(id)).currentIndex, 1, "personne n'a repris la main après le repli");
  });
});
```

Compléter l'import de `salle-jeu.test.ts` : `REPLI_D_ARBITRAGE_ROYALE_MS` depuis `./royale`.

- [ ] **Étape 2 : les lancer pour les voir échouer**

Lancer : `npx tsx --test lib/multi/regles.test.ts lib/multi/salle-jeu.test.ts`
Attendu : ÉCHEC. Dans `regles.test.ts`, le cinquième argument est ignoré : « accepte un repli plus court » échoue sur la seconde assertion (elle rend `false` là où `true` est attendu), et « compte sur le chrono effectif » sur la sienne. Dans `salle-jeu.test.ts`, `REPLI_D_ARBITRAGE_ROYALE_MS` n'est pas exporté.

- [ ] **Étape 3 : écrire le minimum**

Ajouter à `lib/multi/royale.ts` :

```ts
/**
 * Au bout de combien de temps, en royale, n'importe qui reprend l'arbitrage.
 *
 * Quarante-cinq secondes en classique, et personne ne les voit passer : la
 * question s'y ferme au dernier engagement, donc le filet ne sert jamais. En
 * royale, le meneur est le seul à arbitrer à la charnière — c'est tout
 * l'intérêt du mécanisme — donc son onglet fermé fige la salle entière.
 *
 * Quatre secondes : assez pour qu'un arbitrage normal (lire cinquante joueurs,
 * cinquante réponses, deux écritures) ait atterri, assez peu pour qu'un écran
 * figé ne se remarque pas. Combiné à la gigue, c'est UN client qui reprend la
 * main, pas quarante-neuf.
 *
 * QUATRE ET NON TROIS, et c'est arithmétique : le non-meneur le plus
 * malchanceux demande à MARGE_DE_CHARNIERE_MS (300) + AVANCE_DU_MENEUR_MS
 * (700) + GIGUE_DE_CHARNIERE_MS (2 000) = 3 000 ms. À trois secondes il
 * tombait pile sur l'ouverture du repli et arbitrait lui aussi — exactement ce
 * que la gigue cherche à éviter. Quatre laisse une seconde pleine entre le
 * dernier demandeur normal et le premier repreneur.
 *
 * Ce n'est pas une question de justesse : depuis que le décompte des vies
 * porte sa propre garde (`dernier_tour_perdu`, étape 1), deux arbitrages
 * concurrents ne comptent qu'une fois. C'est une question de gâchis — un
 * arbitrage coûte 6N + 7 lignes lues.
 *
 * Chiffres posés au jugé : le bon repère serait la latence réelle d'un
 * arbitrage à cinquante sur Turso depuis Vercel, qui ne se mesure pas d'ici.
 */
export const REPLI_D_ARBITRAGE_ROYALE_MS = 4_000;
```

Dans `lib/multi/regles.ts`, remplacer `doitArbitrerMulti` :

```ts
/**
 * Qui fait tourner l'arbitre, sur son propre sondage.
 *
 * À huit, laisser chacun arbitrer ferait huit fois le même travail chaque
 * seconde. L'hôte suffit tant qu'il est là ; s'il a quitté la partie, c'est le
 * premier arrivé parmi ceux qui restent. Et comme en duel, passé le chrono et
 * son repli, n'importe quel joueur actif reprend la main : un hôte qui ferme
 * son onglet sans quitter ne doit pas figer la salle.
 *
 * `repli` laisse l'appelant dire deux choses que cette fonction ne peut pas
 * savoir : le chrono EFFECTIF de la question — questionTimerSeconds l'allonge
 * sur les longues, et `partie.timerSeconds` n'est que le réglage du salon — et
 * le temps d'attente avant que le filet ne s'ouvre, qui n'est pas le même
 * selon le mode. Sans rien, c'est le comportement d'hier, au caractère près.
 */
export function doitArbitrerMulti(
  partie: { hostUsername: string; questionStartedAt: Date | null; timerSeconds: number },
  joueurs: JoueurDePartie[],
  arbitre: string,
  maintenantMs: number,
  repli: { limitMs?: number; repliMs?: number } = {},
): boolean {
  if (!joueursActifs(joueurs).includes(arbitre)) return false;
  if (arbitre === meneurDe(partie.hostUsername, joueurs)) return true;
  if (!partie.questionStartedAt) return false;
  const limitMs = repli.limitMs ?? partie.timerSeconds * 1000;
  const repliMs = repli.repliMs ?? DUEL_STAKE_GRACE_SECONDS * 1000;
  return maintenantMs - partie.questionStartedAt.getTime() > limitMs + repliMs;
}
```

Dans `lib/multi/jeu.ts`, **remonter la lecture de la question au-dessus de la garde** — `doitArbitrerMulti` a maintenant besoin du chrono effectif. Remplacer les lignes 118-124 par :

```ts
  const joueurs = await joueursDe(db, partieId);
  const questionId = p.questionIds[p.currentIndex];
  const question = (await getQuestionsByIds([questionId])).get(questionId) ?? null;
  // Le chrono EFFECTIF de cette question, lu avant la garde parce qu'elle en
  // a besoin. Une lecture de plus pour qui n'arbitrera pas, mais elle passe
  // par le cache de lib/duel/cache-questions.ts : le contenu ne bouge pas.
  const limitMs = questionTimerSeconds(question, p.timerSeconds) * 1000;
  const elapsedMs = Date.now() - p.questionStartedAt.getTime();
  const royale = p.modeDeJeu === "royale";
  if (
    !doitArbitrerMulti(p, joueurs, arbitre, Date.now(), {
      // Le chrono effectif et le repli court sont propres à la royale. Le
      // classique garde les siens : son repli est fait pour un meneur devenu
      // muet sur une question DÉJÀ close, et le retarder n'allongerait que
      // l'écran figé des autres. L'ouvrir trop tôt, en revanche, ne coûte
      // rien — questionCloseMulti refuse de fermer.
      limitMs: royale ? limitMs : undefined,
      repliMs: royale ? REPLI_D_ARBITRAGE_ROYALE_MS : undefined,
    })
  ) {
    return;
  }
```

Compléter l'import de `@/lib/multi/royale` avec `REPLI_D_ARBITRAGE_ROYALE_MS`, et remplacer les occurrences suivantes de `p.modeDeJeu === "royale"` par `royale` dans le corps de la fonction.

- [ ] **Étape 4 : les lancer pour les voir passer**

Lancer : `npx tsx --test lib/multi/regles.test.ts lib/multi/salle-jeu.test.ts` puis `npm test` puis `npx tsc --noEmit`
Attendu : tout passe, et aucune erreur de typage — le cinquième paramètre étant facultatif, aucun appelant existant ne casse.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/regles.ts lib/multi/regles.test.ts lib/multi/royale.ts lib/multi/jeu.ts lib/multi/salle-jeu.test.ts
git commit -m "Raccourcit le repli d'arbitrage en royale, et le compte sur le vrai chrono"
```

---

### Tâche 3 : le balayage a une durée, et la question suivante l'attend

**Le défaut le plus silencieux de l'étape.** `arbitrerPartie` date la question suivante à `Date.now() + lectureDe(enonce)` (`jeu.ts:266`), soit 2,2 à 8,2 s. Le balayage de la grille dure 12,5 s à cinquante joueurs. Le chrono de quinze secondes de la question suivante expirerait donc **pendant que les figures tombent encore** : personne ne verrait la question, tout le monde perdrait une vie, la partie s'éteindrait en trois tours — et on chercherait le défaut dans le client.

La durée doit être une fonction pure, appelée des deux côtés sans qu'ils se parlent — exactement le motif de `lectureDe`.

**Fichiers :**
- Modifier : `lib/multi/royale.ts`, `lib/multi/jeu.ts`
- Test : `lib/multi/royale.test.ts`, `lib/multi/salle-jeu.test.ts`

**Interfaces :**
- Produit : `CADENCE_DU_BALAYAGE_MS = 250`, `dureeDuBalayage(aBalayer: number, cadenceMs?: number): number`.
- Consomme : `royale` et l'ordre des lectures posés par la tâche 2.

- [ ] **Étape 1 : écrire les tests qui échouent**

Dans `lib/multi/royale.test.ts`, compléter l'import avec `CADENCE_DU_BALAYAGE_MS, dureeDuBalayage` :

```ts
describe("la durée du balayage", () => {
  it("compte un pas par avatar", () => {
    assert.equal(dureeDuBalayage(50), 50 * CADENCE_DU_BALAYAGE_MS);
    assert.equal(dureeDuBalayage(50), 12_500, "douze secondes et demie à cinquante, comme au spec");
  });

  it("raccourcit d'elle-même à mesure que le champ se vide", () => {
    assert.ok(dureeDuBalayage(5) < dureeDuBalayage(50));
    assert.equal(dureeDuBalayage(5), 1_250);
  });

  it("ne rend jamais de durée négative", () => {
    // Le nombre vient d'une liste : une liste vide est un cas réel, pas une
    // faute d'appel — une royale peut se finir sans personne debout.
    assert.equal(dureeDuBalayage(0), 0);
    assert.equal(dureeDuBalayage(-3), 0);
  });
});
```

Dans `lib/multi/salle-jeu.test.ts` :

```ts
describe("le départ de la question suivante", () => {
  it("attend la fin du balayage, en plus du temps de lecture", async () => {
    // Sans ça, le chrono de la question suivante part pendant que la grille
    // tourne encore : personne ne la voit, tout le monde perd une vie, et on
    // cherche le défaut dans le client.
    const { id, code } = await creerPartie(HOTE, { count: 3, mode: "royale", bots: 7 });
    await rejoindrePartie(code, INVITE);
    await lancerPartie(id, HOTE);
    const enJeu = (await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all()).length;
    assert.equal(enJeu, 9, "la table n'a pas le monde attendu");

    await reculer(id, (await limiteDe(id)) + 1_000);
    const avant = Date.now();
    await arbitrerPartie(id, HOTE);

    const p = await lirePartie(id);
    const suivante = p.questionIds[1];
    const enonce = (await getQuestionsByIds([suivante])).get(suivante)?.question ?? "";
    assert.ok(
      p.questionStartedAt!.getTime() >= avant + dureeDuBalayage(enJeu) + lectureDe(enonce),
      `la question suivante part ${p.questionStartedAt!.getTime() - avant} ms après la clôture, il en faut au moins ${dureeDuBalayage(enJeu) + lectureDe(enonce)}`,
    );
  });

  it("ne décale rien en Multijoueur classique", async () => {
    // Huit à table : un balayage vaudrait deux secondes, que l'arrondi à la
    // seconde pleine ne peut pas absorber. À deux, les cinq cents
    // millisecondes du balayage se perdaient dans cet arrondi et le test ne
    // distinguait plus rien.
    const { id, code } = await creerPartie(HOTE, { count: 3, bots: 6 });
    await rejoindrePartie(code, INVITE);
    await lancerPartie(id, HOTE);
    await reculer(id, (await limiteDe(id)) + DUEL_STAKE_GRACE_SECONDS * 1_000 + 1_000);
    await arbitrerPartie(id, HOTE);
    const apres = Date.now();

    const p = await lirePartie(id);
    const suivante = p.questionIds[1];
    const enonce = (await getQuestionsByIds([suivante])).get(suivante)?.question ?? "";
    // nextWholeSecond est monotone : le départ réel, daté d'un instant
    // antérieur à `apres`, ne peut pas dépasser celui qu'on calcule ici. Deux
    // secondes de balayage, elles, le dépasseraient.
    assert.ok(
      p.questionStartedAt!.getTime() <= nextWholeSecond(apres + lectureDe(enonce)).getTime(),
      "le classique a gagné une attente qui n'est pas la sienne",
    );
  });
});
```

Compléter les imports de `salle-jeu.test.ts` : `dureeDuBalayage` depuis `./royale`, `lectureDe` depuis `@/lib/duel/lecture`, et `nextWholeSecond` depuis `@/lib/duel/chrono`, à côté de `DUEL_STAKE_GRACE_SECONDS`.

- [ ] **Étape 2 : les lancer pour les voir échouer**

Lancer : `npx tsx --test lib/multi/royale.test.ts lib/multi/salle-jeu.test.ts`
Attendu : ÉCHEC — `dureeDuBalayage` n'est pas exporté, et une fois posé, « attend la fin du balayage » échoue avec un écart d'environ `lectureDe(enonce)` seulement, là où il faut 2 250 ms de plus.

- [ ] **Étape 3 : écrire le minimum**

Ajouter à `lib/multi/royale.ts` :

```ts
/**
 * Le pas du balayage : un avatar toutes les 250 ms.
 *
 * Ici, et à un seul endroit. Le serveur s'en sert pour dater la question
 * suivante, le client pour jouer la grille : deux valeurs qui divergeraient
 * feraient partir le chrono pendant que les figures tombent encore.
 */
export const CADENCE_DU_BALAYAGE_MS = 250;

/**
 * Combien de temps la grille met à se révéler, pour ce nombre d'avatars.
 *
 * Douze secondes et demie à cinquante, et la durée raccourcit d'elle-même à
 * mesure que le champ se vide — c'est le spectacle qui s'accélère quand il ne
 * reste plus grand monde, sans rien à régler pour ça.
 *
 * Même contrat que lectureDe : pure, appelée des deux côtés, les deux
 * tombent sur le même instant sans avoir à se parler.
 */
export function dureeDuBalayage(aBalayer: number, cadenceMs: number = CADENCE_DU_BALAYAGE_MS): number {
  return Math.max(0, Math.trunc(aBalayer)) * cadenceMs;
}
```

Dans `lib/multi/jeu.ts`, compléter l'import de `@/lib/multi/royale` avec `dureeDuBalayage`, puis remplacer la branche non-`derniere` du `.set()` :

```ts
        : {
            currentIndex: suivante,
            // Le balayage de la grille se joue AVANT la question suivante, et
            // le départ doit l'attendre : sinon son chrono de quinze secondes
            // expire pendant que les figures tombent encore. `enJeu` est la
            // liste d'avant le décompte — c'est bien celle qu'on balaie.
            questionStartedAt: nextWholeSecond(
              Date.now() + (royale ? dureeDuBalayage(enJeu.length) : 0) + lectureDe(enonce),
            ),
          },
```

- [ ] **Étape 4 : les lancer pour les voir passer**

Lancer : `npx tsx --test lib/multi/royale.test.ts lib/multi/salle-jeu.test.ts` puis `npm test`
Attendu : tout passe.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/royale.ts lib/multi/royale.test.ts lib/multi/jeu.ts lib/multi/salle-jeu.test.ts
git commit -m "Fait attendre la question suivante jusqu'à la fin du balayage"
```

---

### Tâche 4 : les constantes de la charnière, et le délai qui en découle

La décision de transport, pure et sans React : **dans combien de temps ce client doit-il reparler au serveur ?** C'est le seul endroit où un test peut voir le rouge sur le mécanisme.

Deux pièges qu'elle désamorce. Le premier : les cinquante clients partagent `questionStartedAt` à la milliseconde, donc ils tirent **ensemble** — alors qu'à 1 Hz l'instant de montage de chaque onglet les étalait gratuitement sur la seconde. Le passage aux charnières supprime un étalement qu'on ne remarque que quand il n'est plus là. D'où une gigue, **déterministe** pour que deux tentatives du même client ne se déplacent pas et que les parcours restent reproductibles.

Le second : le meneur doit partir **premier**, sans quoi quarante-neuf clients arrivent avant que son écriture n'ait atterri et repartent avec `pas-encore`.

**Fichiers :**
- Modifier : `lib/multi/royale.ts`
- Test : `lib/multi/royale.test.ts`

**Interfaces :**
- Produit : `CADENCE_DU_SALON_MS`, `MARGE_DE_CHARNIERE_MS`, `GIGUE_DE_CHARNIERE_MS`, `AVANCE_DU_MENEUR_MS`, `gigueDeCharniere(partieId, tour, username, estMeneur): number`, `type PhaseDeRoyale`, `prochainDelaiDeRoyale(phase, gigueMs): number`.
- Consomme : `tirage` de `lib/reveal/rarete.ts` — déjà écrit, déjà éprouvé.

- [ ] **Étape 1 : écrire les tests qui échouent**

Dans `lib/multi/royale.test.ts`, compléter l'import et ajouter :

```ts
import { DELAI_NORMAL_MS } from "@/lib/reseau/sondage";

describe("la gigue de charnière", () => {
  it("part à zéro pour le meneur — c'est lui qui arbitre, il prend une avance", () => {
    assert.equal(gigueDeCharniere("p1", 3, "pierre", true), 0);
  });

  it("étale les autres après l'avance du meneur, sans dépasser la fenêtre", () => {
    for (const u of ["a", "b", "c", "tony", "demo:Zoe|ccc333"]) {
      const g = gigueDeCharniere("p1", 3, u, false);
      assert.ok(g >= AVANCE_DU_MENEUR_MS && g < AVANCE_DU_MENEUR_MS + GIGUE_DE_CHARNIERE_MS, `${u} tombe à ${g}`);
    }
  });

  it("rend toujours la même chose pour la même charnière", () => {
    // Deux tentatives du même client ne doivent pas se déplacer, et un
    // parcours ne doit pas devenir capricieux.
    assert.equal(gigueDeCharniere("p1", 3, "tony", false), gigueDeCharniere("p1", 3, "tony", false));
  });

  it("déplace le monde d'un tour à l'autre, et d'une personne à l'autre", () => {
    assert.notEqual(gigueDeCharniere("p1", 3, "tony", false), gigueDeCharniere("p1", 4, "tony", false));
    assert.notEqual(gigueDeCharniere("p1", 3, "tony", false), gigueDeCharniere("p1", 3, "pierre", false));
  });
});

describe("dans combien de temps reparler au serveur", () => {
  it("garde la cadence ordinaire au salon — les gens arrivent, il faut les voir", () => {
    assert.equal(prochainDelaiDeRoyale({ quoi: "salon" }, 0), CADENCE_DU_SALON_MS);
  });

  it("vise l'échéance de la question, plus la marge et la gigue", () => {
    assert.equal(
      prochainDelaiDeRoyale({ quoi: "question", elapsedMs: 5_000, limitMs: 15_000 }, 400),
      10_000 + MARGE_DE_CHARNIERE_MS + 400,
    );
  });

  it("compte aussi pendant le balayage, où le temps écoulé est négatif", () => {
    // La convention de questionElapsedMs : le départ est daté en avance, donc
    // l'écoulé est négatif tant que la grille tourne et que l'énoncé se lit.
    assert.equal(
      prochainDelaiDeRoyale({ quoi: "question", elapsedMs: -12_000, limitMs: 15_000 }, 0),
      27_000 + MARGE_DE_CHARNIERE_MS,
    );
  });

  it("ne rend jamais zéro ni de négatif, même sur une charnière déjà passée", () => {
    // Un onglet gelé revient longtemps après : un délai nul ferait marteler.
    assert.ok(prochainDelaiDeRoyale({ quoi: "question", elapsedMs: 900_000, limitMs: 15_000 }, 0) >= 1);
  });

  it("n'a plus rien d'urgent à demander une fois la partie finie", () => {
    assert.equal(prochainDelaiDeRoyale({ quoi: "fin" }, 0), CADENCE_DU_SALON_MS);
  });

  it("garde la cadence du salon d'accord avec celle du sondage ordinaire", () => {
    // Deux constantes, parce que lib/reseau/sondage.ts est un module client et
    // que ce fichier-ci est lu par le serveur. Ce test est le seul lien entre
    // elles : sans lui, elles dériveraient en silence.
    assert.equal(CADENCE_DU_SALON_MS, DELAI_NORMAL_MS);
  });
});
```

- [ ] **Étape 2 : les lancer pour les voir échouer**

Lancer : `npx tsx --test lib/multi/royale.test.ts`
Attendu : ÉCHEC — ni `gigueDeCharniere` ni `prochainDelaiDeRoyale` ne sont exportés.

- [ ] **Étape 3 : écrire le minimum**

Ajouter à `lib/multi/royale.ts`, avec `import { tirage } from "@/lib/reveal/rarete";` en tête :

```ts
/**
 * Ce qu'on attend après l'échéance avant de demander la résolution.
 *
 * Le client est en retard de la latence descendante — il ancre l'écoulé servi
 * sur son propre Date.now() à la réception — donc il demande déjà un peu trop
 * tard, ce qui est le bon côté : le serveur a fermé. Ces trois cents
 * millisecondes couvrent l'écriture du meneur, pas le voyage.
 */
export const MARGE_DE_CHARNIERE_MS = 300;

/** La fenêtre sur laquelle on étale les demandes des non-meneurs. */
export const GIGUE_DE_CHARNIERE_MS = 2_000;

/**
 * L'avance que prend le meneur sur le premier des autres.
 *
 * Sans elle, la gigue ne protège de rien : étalée sur [0, GIGUE), elle place
 * le premier des quarante-neuf à une quarantaine de millisecondes du meneur
 * (espérance du minimum de 49 tirages), quand un arbitrage à cinquante sur
 * Turso depuis Vercel en demande plusieurs centaines. Tout le monde repartait
 * donc avec « pas encore ».
 *
 * Posée au jugé, comme le repli : le bon repère est la latence réelle d'un
 * arbitrage à cinquante, qui ne se mesure pas d'ici.
 */
export const AVANCE_DU_MENEUR_MS = 700;

/**
 * La cadence du salon, où il n'y a pas de charnière à viser : rien ne date
 * l'arrivée du trente-septième joueur ni le clic « Lancer » de l'hôte.
 *
 * Même valeur que DELAI_NORMAL_MS de lib/reseau/sondage.ts, redite ici parce
 * que ce fichier est lu par le serveur et que celui-là est un module client.
 * Un test les garde d'accord.
 */
export const CADENCE_DU_SALON_MS = 1_000;

/**
 * De combien ce client décale sa demande de résolution.
 *
 * Les cinquante partagent `questionStartedAt` à la milliseconde : sans gigue,
 * ils tapent dans la même milliseconde et quarante-neuf repartent bredouilles.
 * À 1 Hz, l'instant de montage de chaque onglet les étalait gratuitement sur
 * la seconde — les charnières suppriment un étalement qu'on ne remarque que
 * quand il n'est plus là.
 *
 * Zéro pour le meneur : c'est lui qui arbitre, il part premier et prend
 * AVANCE_DU_MENEUR_MS sur le premier des autres. Déterministe pour tous les
 * autres, pour que deux tentatives du même client ne se déplacent pas et qu'un
 * test n'ait pas besoin d'horloge.
 */
export function gigueDeCharniere(partieId: string, tour: number, username: string, estMeneur: boolean): number {
  if (estMeneur) return 0;
  return AVANCE_DU_MENEUR_MS + Math.floor(tirage(`${partieId}:${tour}:${username}`) * GIGUE_DE_CHARNIERE_MS);
}

/**
 * Où en est ce client, du seul point de vue du transport.
 *
 * Le balayage n'est pas une phase à part : la charge de résolution porte déjà
 * la question suivante, dont l'écoulé est simplement négatif tant que la
 * grille tourne et que l'énoncé se lit. C'est la convention de
 * questionElapsedMs, et c'est ce qui ramène deux charnières à une.
 */
export type PhaseDeRoyale =
  | { quoi: "salon" }
  | { quoi: "question"; elapsedMs: number; limitMs: number }
  | { quoi: "fin" };

/**
 * Dans combien de temps ce client doit-il reparler au serveur ?
 *
 * Jamais zéro, jamais négatif : un onglet qui revient d'un long gel
 * martèlerait. Ne sait rien des échecs de réseau — ils relèvent du repli de
 * lib/reseau/sondage.ts, et une charnière ratée n'est pas une panne : c'est
 * une réponse qui dit elle-même quand redemander.
 */
export function prochainDelaiDeRoyale(phase: PhaseDeRoyale, gigueMs: number): number {
  if (phase.quoi !== "question") return CADENCE_DU_SALON_MS;
  return Math.max(1, phase.limitMs + MARGE_DE_CHARNIERE_MS + gigueMs - phase.elapsedMs);
}
```

- [ ] **Étape 4 : les lancer pour les voir passer**

Lancer : `npx tsx --test lib/multi/royale.test.ts` puis `npm test`
Attendu : tout passe, y compris la garde d'accord entre `CADENCE_DU_SALON_MS` et `DELAI_NORMAL_MS`.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/royale.ts lib/multi/royale.test.ts
git commit -m "Pose la gigue de charnière et le délai qui en découle"
```

---

### Tâche 5 : le corpus ne se relit pas cinquante fois

Le tampon des tâches 6 et 7 lira le corpus à chaque rallongement, et `collectQuestionIdsWithTypes` (`queries.ts:50`) ramène ~3 500 lignes. Le `cache()` de React qui l'enveloppe ne mémoïse **que dans une requête HTTP** : à la charnière, chacun des arbitres est sa propre requête. Cinquante tirages simultanés feraient 175 000 lignes lues en un instant, dans un mode dimensionné pour 175 lignes par seconde — le tampon annulerait à lui seul le gain du transport.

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

### Tâche 6 : un lot qui ne rejoue rien de la partie en cours

`pickDuelQuestions(count, mode, theme, exclure)` a l'air taillée pour rallonger. Elle ne l'est pas, à cause d'une seule ligne (`question-pool.ts:65`) :

```ts
const pool = horsMatch.length >= count ? horsMatch : tout;
```

C'est un tout-ou-rien. Demander vingt questions alors qu'il en reste quinze fraîches en rend vingt tirées dans le vivier **entier**, rejeux compris, alors que quinze fraîches existaient. C'est le bon comportement pour un duel — une manche incomplète est pire qu'une répétition d'il y a trois jours — et exactement le mauvais ici : dans une même partie, remettre un identifiant déjà posé ne donne pas « une question revue », il donne un tour cassé (voir les pièges de la tâche 7).

Et la fenêtre de non-répétition n'a rien à faire dans un rallongement : ce sont des parties **précédentes** qu'elle protège, et « lever la fenêtre » veut simplement dire ne pas la consulter. Deux balayages de table en moins au passage — ni `duel_session` ni `partie` n'ont d'index sur `created_at`.

**Fichiers :**
- Modifier : `lib/duel/question-pool.ts`
- Test : `lib/duel/question-pool.test.ts`

**Interfaces :**
- Produit : `lotHorsPartie(taille: number, mode: "qcm" | "libre", theme: string | null, dejaPosees: readonly string[]): Promise<string[]>`.
- Consomme : le corpus mémoïsé de la tâche 5.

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

### Tâche 7 : le tampon, dans l'UPDATE déjà gardé

`BORNES.questions.max = 30`, et une royale à cinquante dépasse trente questions dans la majorité des parties. Le rallongement n'est donc pas un filet de sécurité rare : **c'est le régime ordinaire du mode.**

Il se plie dans le `set` de l'`UPDATE` existant (`jeu.ts:247-269`), celui dont le `where` porte `currentIndex = celui lu AND status = 'playing'`. C'est cette garde — et elle seule — qui rend cinquante tirages concurrents inoffensifs : `melange` étant aléatoire, cinquante arbitres tirent cinquante lots **différents**, un seul atterrit, les quarante-neuf autres sont jetés avec l'écriture qui les portait. Un `UPDATE` séparé perdrait la garde et appendrait mille questions.

Et un lot **d'avance**, jamais à l'épuisement : sinon le tirage se paie dans la requête de charnière, celle que quarante-neuf personnes attendent.

**Fichiers :**
- Modifier : `lib/multi/royale.ts`, `lib/multi/jeu.ts`
- Test : `lib/multi/royale.test.ts`, `lib/multi/royale-tampon.test.ts` *(créé)*, `lib/multi/salle-jeu.test.ts`

**Interfaces :**
- Produit : `LOT_ROYALE = 20`, `MARGE_ROYALE = 5`, `fautRallonger(nbQuestions: number, suivante: number, marge?): boolean`.
- Consomme : `lotHorsPartie` (tâche 6), le corpus mémoïsé (tâche 5), `royale` et `finParElimination` (étape 1 et tâche 2).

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

### Tâche 8 : l'état dit les vies, et qui est éliminé

Le spec le demande depuis le début (« `EtatDePartie` gagne `mesVies` et `jeSuisElimine` »), et l'étape 1 ne l'a pas fait : elle n'avait pas d'écran à servir. La charge de résolution en a besoin — le chemin `trop-tard` rend un état, et c'est lui qui doit dire au revenant combien de vies il lui reste.

Tout est déjà lu : `joueursDe` ramène les colonnes. Il n'y a qu'à les servir.

**Fichiers :**
- Modifier : `lib/multi/etat.ts`
- Test : `lib/multi/salle-jeu.test.ts`

**Interfaces :**
- Produit : `JoueurVu` gagne `vies: number` et `elimine: boolean` ; `EtatDePartie` gagne `mesVies: number` et `jeSuisElimine: boolean`.
- Consomme : `estElimine` (étape 1).

- [ ] **Étape 1 : écrire les tests qui échouent**

Dans `lib/multi/salle-jeu.test.ts`, à la suite de `describe("un éliminé ne joue plus, mais reste à table", …)` :

```ts
describe("l'état dit les vies", () => {
  it("dit à l'éliminé qu'il l'est, et donne les vies de chacun", async () => {
    const { id } = await royaleLancee(2);
    await db
      .update(partieJoueur)
      .set({ vies: 0 })
      .where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, INVITE)))
      .run();

    const lu = await etatDePartiePourLecteur(id, INVITE);
    if (lu.quoi !== "etat") return assert.fail(`lecture refusée : ${lu.quoi}`);
    assert.equal(lu.etat.jeSuisElimine, true, "l'éliminé ne le sait pas");
    assert.equal(lu.etat.mesVies, 0);
    assert.equal(lu.etat.joueurs.find((j) => j.username === HOTE)?.vies, 2);
    assert.equal(lu.etat.joueurs.find((j) => j.username === HOTE)?.elimine, false);
  });

  it("ne dit éliminé de personne en Multijoueur classique", async () => {
    // La colonne `vies` existe sur toutes les parties et personne n'y touche
    // hors royale : sans la garde du mode, un joueur classique passerait pour
    // éliminé sur une valeur qui ne veut rien dire chez lui.
    const { id } = await partieLancee();
    await db
      .update(partieJoueur)
      .set({ vies: 0 })
      .where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, INVITE)))
      .run();

    const lu = await etatDePartiePourLecteur(id, INVITE);
    if (lu.quoi !== "etat") return assert.fail(`lecture refusée : ${lu.quoi}`);
    assert.equal(lu.etat.jeSuisElimine, false);
    assert.equal(lu.etat.joueurs.find((j) => j.username === INVITE)?.elimine, false);
  });
});
```

- [ ] **Étape 2 : les lancer pour les voir échouer**

Lancer : `npx tsx --test lib/multi/salle-jeu.test.ts`
Attendu : ÉCHEC — `jeSuisElimine` vaut `undefined`, et `vies` aussi.

- [ ] **Étape 3 : écrire le minimum**

Dans `lib/multi/etat.ts`, importer `estElimine` depuis `@/lib/multi/royale`, puis :

```ts
export interface JoueurVu {
  username: string;
  avatar: string | null;
  abandonne: boolean;
  /** A choisi une proposition pour la question en cours. */
  aRepondu: boolean;
  /** S'est engagé — sa question est finie. */
  aMise: boolean;
  /** Les vies qu'il lui reste. Trois hors royale, où la colonne ne sert à rien. */
  vies: number;
  /**
   * Plus de vie, mais toujours là — voir estElimine.
   *
   * Toujours faux hors royale : la colonne existe partout et personne n'y
   * touche ailleurs, donc la lire sans le mode dirait « éliminé » de quelqu'un
   * qui joue une partie sans vies.
   */
  elimine: boolean;
}
```

Dans `EtatDePartie`, juste après `myStaked` :

```ts
  /** Mes vies. Sans objet hors royale, où rien n'en retire. */
  mesVies: number;
  /**
   * À zéro vie, et toujours à table.
   *
   * À ne surtout pas confondre avec `abandonne`, qui coupe le sondage et
   * affiche « Tu as quitté cette partie. » : l'éliminé reste, et regarder est
   * la moitié du mode.
   */
  jeSuisElimine: boolean;
```

Dans `lireEtatDePartie`, au calcul de `vus` et du retour :

```ts
  const royale = p.modeDeJeu === "royale";
  const vus: JoueurVu[] = joueurs.map((j) => {
    const r = duTour.find((x) => x.username === j.username);
    return {
      username: j.username,
      avatar: j.avatar,
      abandonne: j.abandonne,
      aRepondu: !!r,
      aMise: r?.confidence != null,
      vies: j.vies,
      elimine: royale && estElimine(j),
    };
  });
```

et, dans l'objet rendu, à côté de `myStaked` :

```ts
    mesVies: joueurs.find((j) => j.username === lecteur)?.vies ?? 0,
    jeSuisElimine: moi?.elimine ?? false,
```

- [ ] **Étape 4 : les lancer pour les voir passer**

Lancer : `npx tsx --test lib/multi/salle-jeu.test.ts` puis `npm test` puis `npx tsc --noEmit`
Attendu : tout passe, aucune erreur de typage — les quatre champs sont ajoutés, jamais retirés, et `components/multi/multi-play.tsx` ne construit aucun `EtatDePartie`, il ne fait que le lire.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/etat.ts lib/multi/salle-jeu.test.ts
git commit -m "Sert les vies et l'élimination dans l'état de la partie"
```

---

### Tâche 9 : la charge de résolution

**Le cœur de l'étape.** Une seule requête par joueur et par question, qui rend à la fois la résolution du tour qui vient de se fermer **et** la question suivante. C'est cette seconde moitié qui ramène les « deux charnières » du spec à une, et qui paie douze secondes et demie de balayage sans un octet de réseau.

Trois choses qu'il faut nommer avant de lire le code :

- **`ordre` est décidé par le serveur.** Sans lui, cinquante écrans côte à côte dans une même pièce balaient chacun dans le sien et le spectacle se défait. Il vient de l'ordre d'arrivée dans la salle (`joueursDe` trie par `joinedAtMs, id`) et ne liste que ceux qui entraient en jeu sur ce tour.
- **`balayageElapsedMs` est une durée**, comme partout ailleurs : un client qui arrive au milieu du balayage le rejoint au bon avatar au lieu de le rejouer en entier et de rater la question.
- **`viesAvant` se reconstruit depuis la base** — `viesApres + (dernier_tour_perdu === tour ? 1 : 0)`. La colonne posée à l'étape 1 comme garde de concurrence devient ici porteuse de sens. Corollaire : **seul le dernier tour fermé est reconstructible**, et c'est assez — on ne rejoue pas un balayage manqué, on reprend au direct.

Ce que la charge ne porte pas, et c'est délibéré : ni score, ni certitude, ni classement — le mode n'en a pas — et **pas de pastilles « untel a répondu » en direct**. Les montrer coûterait exactement le sondage à 1 Hz qu'on supprime : en royale, la grille ne bouge qu'au balayage.

**Fichiers :**
- Créer : `lib/multi/resolution.ts`, `lib/multi/resolution.test.ts`
- Test : `lib/multi/resolution.test.ts`

**Interfaces :**
- Produit : `ResolutionDeTour`, `SortDeJoueur`, `SuiteDeRoyale`, `LectureDeResolution`, `lireResolution(partieId, lecteur, tour)`.
- Consomme : `dureeDuBalayage`, `CADENCE_DU_BALAYAGE_MS`, `MARGE_DE_CHARNIERE_MS`, `REPLI_D_ARBITRAGE_ROYALE_MS`, `gigueDeCharniere` et `AVANCE_DU_MENEUR_MS` (tâches 3 et 4) ; `doitArbitrerMulti` avec options et `meneurDe` (tâche 2 et `regles.ts`) ; `mesVies`/`elimine` (tâche 8) ; `estElimine`, `vainqueursRoyale` (étape 1).

- [ ] **Étape 1 : écrire les tests qui échouent**

Créer `lib/multi/resolution.test.ts` :

```ts
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { and, eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie, partieJoueur, partieReponse } from "@/lib/db/schema";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { questionTimerSeconds } from "@/lib/duel/scoring";
import { useTestDb } from "@/lib/test-support/db";
import { lireResolution } from "./resolution";
import {
  AVANCE_DU_MENEUR_MS,
  GIGUE_DE_CHARNIERE_MS,
  MARGE_DE_CHARNIERE_MS,
  REPLI_D_ARBITRAGE_ROYALE_MS,
} from "./royale";
import { creerPartie, lancerPartie, rejoindrePartie } from "./salle";

const HOTE = "demo:Pierre|aaa111";
const INVITE = "demo:Tony|bbb222";
const TIERS = "demo:Zoe|ccc333";

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

const lirePartie = async (id: string) => (await db.select().from(partie).where(eq(partie.id, id)).get())!;

async function limiteDe(id: string) {
  const p = await lirePartie(id);
  const qid = p.questionIds[p.currentIndex];
  return questionTimerSeconds((await getQuestionsByIds([qid])).get(qid) ?? null, p.timerSeconds) * 1000;
}

const reculer = (id: string, ms: number) =>
  db.update(partie).set({ questionStartedAt: new Date(Date.now() - ms) }).where(eq(partie.id, id)).run();

/** Une royale à trois, lancée, première question ouverte depuis une seconde. */
async function royale(vies = 3) {
  const { id, code } = await creerPartie(HOTE, { count: 6, mode: "royale", viesInitiales: vies });
  await rejoindrePartie(code, INVITE);
  await rejoindrePartie(code, TIERS);
  await lancerPartie(id, HOTE);
  await reculer(id, 1_000);
  return { id, questionId: (await lirePartie(id)).questionIds[0] };
}

const repondre = (id: string, questionId: string, username: string, correct: boolean, choice: string) =>
  db
    .insert(partieReponse)
    .values({ partieId: id, username, questionId, correct, choice, answeredAtMs: 500, confidence: null })
    .run();

describe("la résolution d'un tour", () => {
  it("rend le sort de tout le monde, l'ordre du balayage et la question suivante", async () => {
    const { id, questionId } = await royale(3);
    await repondre(id, questionId, HOTE, true, "A");
    await repondre(id, questionId, INVITE, false, "B");
    // Zoé se tait : le silence coûte la même chose qu'une erreur.
    await reculer(id, (await limiteDe(id)) + 1_000);

    const lu = await lireResolution(id, HOTE, 0);
    if (lu.quoi !== "resolution") return assert.fail(`attendu une résolution, reçu ${lu.quoi}`);
    const r = lu.resolution;

    assert.equal(r.tour, 0);
    assert.equal(r.questionId, questionId);
    assert.equal(r.meneur, HOTE, "la charge ne dit pas qui arbitrera la prochaine charnière");
    assert.ok(r.solution.length > 0, "la solution n'est pas dite");
    assert.deepEqual(r.parChoix, { A: 1, B: 1 });

    const sort = (u: string) => r.sorts.find((s) => s.username === u)!;
    assert.deepEqual(
      { aRepondu: sort(HOTE).aRepondu, juste: sort(HOTE).juste, viesAvant: sort(HOTE).viesAvant, viesApres: sort(HOTE).viesApres },
      { aRepondu: true, juste: true, viesAvant: 3, viesApres: 3 },
    );
    assert.deepEqual(
      { aRepondu: sort(INVITE).aRepondu, juste: sort(INVITE).juste, viesAvant: sort(INVITE).viesAvant, viesApres: sort(INVITE).viesApres },
      { aRepondu: true, juste: false, viesAvant: 3, viesApres: 2 },
    );
    assert.equal(sort(TIERS).aRepondu, false, "le silence doit se distinguer d'une erreur");
    assert.equal(sort(TIERS).viesApres, 2);

    assert.deepEqual(r.ordre, [HOTE, INVITE, TIERS], "l'ordre du balayage n'est pas celui de la salle");
    assert.equal(r.cadenceMs, 250);
    assert.ok(r.suite.quoi === "question" && r.suite.index === 1, "la question suivante ne voyage pas avec la résolution");
    if (r.suite.quoi === "question") {
      assert.ok(r.suite.elapsedMs < 0, "le chrono de la question suivante a déjà commencé");
      assert.ok(!("answer" in r.suite.question), "la question suivante voyage avec sa solution");
    }
    // Négatif jusqu'à une seconde, et c'est la convention : le départ de la
    // question suivante est arrondi à la seconde pleine par nextWholeSecond,
    // et l'ancre du balayage est ce départ moins la lecture et le balayage.
    // Le client attend donc ce reliquat au lieu de rattraper — mieux vaut un
    // souffle immobile qu'une grille qui démarre en cours de route.
    assert.ok(
      r.balayageElapsedMs > -1_000 && r.balayageElapsedMs < 1_000,
      `le balayage est daté à ${r.balayageElapsedMs} ms`,
    );
  });

  it("met en scène qui vient de tomber, et laisse gris qui était déjà tombé", async () => {
    const { id, questionId } = await royale(1);
    await db
      .update(partieJoueur)
      .set({ vies: 0, elimineAuTour: -1 })
      .where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, TIERS)))
      .run();
    await repondre(id, questionId, HOTE, true, "A");
    await reculer(id, (await limiteDe(id)) + 1_000);

    const lu = await lireResolution(id, HOTE, 0);
    if (lu.quoi !== "resolution") return assert.fail(`attendu une résolution, reçu ${lu.quoi}`);
    const sort = (u: string) => lu.resolution.sorts.find((s) => s.username === u)!;
    assert.equal(sort(INVITE).elimineIci, true, "celui qui vient de tomber n'est pas signalé");
    assert.equal(sort(TIERS).spectateur, true, "celui qui regardait déjà est remis en scène");
    assert.ok(!lu.resolution.ordre.includes(TIERS), "un éliminé d'avant est encore dans le balayage");
  });

  it("dit « pas encore » tant que la question n'est pas fermée, et quand redemander", async () => {
    const { id } = await royale(3);
    const lu = await lireResolution(id, HOTE, 0);
    if (lu.quoi !== "pas-encore") return assert.fail(`attendu « pas encore », reçu ${lu.quoi}`);
    assert.ok(
      lu.dansMs >= MARGE_DE_CHARNIERE_MS &&
        lu.dansMs <= REPLI_D_ARBITRAGE_ROYALE_MS + AVANCE_DU_MENEUR_MS + GIGUE_DE_CHARNIERE_MS,
      `dansMs vaut ${lu.dansMs}`,
    );
  });

  it("n'arbitre pas pour un non-meneur avant le repli", async () => {
    // Le meneur arbitre à la charnière, les quarante-neuf autres lisent :
    // c'est tout le gain du mécanisme.
    const { id } = await royale(3);
    await reculer(id, (await limiteDe(id)) + 1_000);
    const lu = await lireResolution(id, INVITE, 0);
    assert.equal(lu.quoi, "pas-encore", "un non-meneur a arbitré à la charnière");
    assert.equal((await lirePartie(id)).currentIndex, 0);
  });

  it("renvoie au direct un client trop en retard, sans balayage à rejouer", async () => {
    // dernier_tour_perdu ne porte qu'un tour : un balayage manqué ne se
    // reconstruit pas, et il ne doit pas s'essayer.
    const { id, questionId } = await royale(3);
    await repondre(id, questionId, HOTE, true, "A");
    await reculer(id, (await limiteDe(id)) + 1_000);
    await lireResolution(id, HOTE, 0);
    await reculer(id, (await limiteDe(id)) + 1_000);
    await lireResolution(id, HOTE, 1);

    const lu = await lireResolution(id, HOTE, 0);
    if (lu.quoi !== "trop-tard") return assert.fail(`attendu « trop tard », reçu ${lu.quoi}`);
    assert.equal(lu.etat.currentIndex, 2, "l'état rendu n'est pas le direct");
  });

  it("refuse qui n'est pas de la salle, et ignore une partie classique", async () => {
    const { id } = await royale(3);
    assert.equal((await lireResolution(id, "demo:Inconnu|zzz999", 0)).quoi, "interdit");

    const { id: classique, code } = await creerPartie(HOTE, { count: 3 });
    await rejoindrePartie(code, INVITE);
    await lancerPartie(classique, HOTE);
    assert.equal((await lireResolution(classique, HOTE, 0)).quoi, "introuvable", "la route de la royale sert une partie classique");
  });
});
```

- [ ] **Étape 2 : le lancer pour le voir échouer**

Lancer : `npx tsx --test lib/multi/resolution.test.ts`
Attendu : ÉCHEC — le module `./resolution` n'existe pas.

- [ ] **Étape 3 : écrire le minimum**

Créer `lib/multi/resolution.ts` :

```ts
import { and, eq } from "drizzle-orm";
import { partie, partieReponse } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { type PlayableQuestion, withoutSolution } from "@/lib/duel/etat";
import { lectureDe } from "@/lib/duel/lecture";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { questionTimerSeconds } from "@/lib/duel/scoring";
import { type EtatDePartie, lireEtatDePartie } from "@/lib/multi/etat";
import { arbitrerPartie } from "@/lib/multi/jeu";
import { DEPART_DU_REVEAL_MS, doitArbitrerMulti, meneurDe } from "@/lib/multi/regles";
import {
  CADENCE_DU_BALAYAGE_MS,
  dureeDuBalayage,
  estElimine,
  gigueDeCharniere,
  MARGE_DE_CHARNIERE_MS,
  REPLI_D_ARBITRAGE_ROYALE_MS,
  vainqueursRoyale,
} from "@/lib/multi/royale";
import { joueursDe } from "@/lib/multi/salle";

/**
 * Ce qu'un joueur de Battle Royale demande à son serveur : une fois par
 * question, à l'échéance, et rien entre-temps.
 *
 * La charge porte le balayage entier — qui a répondu, qui avait juste, les
 * vies d'avant et d'après, qui tombe, dans quel ordre les figures se
 * révèlent — ET la question suivante. C'est cette seconde moitié qui fait
 * tomber le compte de quatre requêtes par question à deux : les « deux
 * charnières » du spec n'en font qu'une.
 *
 * Ce qu'elle ne porte pas, délibérément : pas de score, pas de certitude, pas
 * de classement — le mode n'en a pas — et pas de pastilles « untel a
 * répondu » en direct. Les montrer coûterait exactement le sondage à une
 * requête par seconde qu'on est venu supprimer.
 */

export interface SortDeJoueur {
  username: string;
  avatar: string | null;
  /** Le silence n'est pas une erreur ; il coûte la même chose. La grille les distingue. */
  aRepondu: boolean;
  choix: string | null;
  juste: boolean;
  viesAvant: number;
  viesApres: number;
  /** Vient de tomber à zéro sur CE tour : c'est lui qu'on met en scène. */
  elimineIci: boolean;
  /** Était déjà éliminé en entrant dans ce tour : figure grise, aucune animation. */
  spectateur: boolean;
  /** A fermé l'onglet : ni blessé ni éliminé, absent. */
  abandonne: boolean;
}

export type SuiteDeRoyale =
  | {
      quoi: "question";
      index: number;
      /** Sans la solution — withoutSolution, comme EtatDePartie.question. */
      question: PlayableQuestion;
      /** Une durée, négative pendant le balayage puis la lecture. La convention de questionElapsedMs. */
      elapsedMs: number;
      /** Le chrono de CETTE question : questionTimerSeconds l'allonge sur les longues. */
      timerSeconds: number;
    }
  | { quoi: "fin"; vainqueurs: string[] };

export interface ResolutionDeTour {
  /** La question résolue. Le client refuse une charge qui n'est pas celle qu'il tient. */
  tour: number;
  questionId: string;
  /**
   * Qui arbitre la prochaine charnière.
   *
   * Dit ici parce qu'un client aux charnières ne relit plus l'état vivant : il
   * n'apprendrait pas qu'il vient d'hériter du rôle. Or c'est le meneur qui
   * part en tête (voir gigueDeCharniere) ; sans ce champ, un meneur qui s'en
   * va laisse une table où personne ne prend l'avance, et les cinquante
   * reçoivent « pas encore » à chaque question jusqu'à la fin.
   */
  meneur: string | null;
  /** La solution, enfin dite. L'énoncé et les propositions, le client les a déjà. */
  solution: string;
  /** Combien ont choisi quoi — le seul agrégat du mode, et il fait la moitié du spectacle. */
  parChoix: Record<string, number>;
  /** Le sort de TOUT LE MONDE : la grille montre aussi les éliminés et les partis. */
  sorts: SortDeJoueur[];
  /** L'ordre du balayage — seulement ceux qui entraient en jeu sur ce tour. */
  ordre: string[];
  /** Le pas du balayage, dit ici pour qu'il ne soit défini qu'à un seul endroit. */
  cadenceMs: number;
  /**
   * Depuis quand le balayage court, vu du serveur. Une durée, pas une date.
   *
   * **Négative jusqu'à une seconde**, et c'est voulu : nextWholeSecond arrondit
   * le départ de la question suivante à la seconde pleine, et l'ancre est ce
   * départ moins la lecture et le balayage. Le client attend ce reliquat —
   * même convention que questionElapsedMs, qui est négatif pendant le décompte.
   */
  balayageElapsedMs: number;
  suite: SuiteDeRoyale;
}

export type LectureDeResolution =
  | { quoi: "resolution"; resolution: ResolutionDeTour }
  /** Pas encore arbitré : le client redemande dans `dansMs`. */
  | { quoi: "pas-encore"; dansMs: number }
  /** Le serveur a dépassé ce tour : on saute le balayage et on reprend au direct. */
  | { quoi: "trop-tard"; etat: EtatDePartie }
  | { quoi: "introuvable" }
  | { quoi: "interdit" };

/** Le chrono effectif d'une question — questionTimerSeconds l'allonge sur les longues. */
async function limiteDe(questionId: string, baseSeconds: number): Promise<number> {
  const q = (await getQuestionsByIds([questionId])).get(questionId) ?? null;
  return questionTimerSeconds(q, baseSeconds) * 1000;
}

/**
 * Arbitre puis lit, comme etatDePartiePourLecteur — à une différence près, et
 * c'est tout le gain du mode : on ne demande l'arbitrage que si CE lecteur y a
 * droit à cet instant. Le meneur toujours, les autres passé le repli.
 * etatDePartiePourLecteur appelle arbitrerPartie pour tout le monde, ce qui
 * relirait la partie et ses cinquante joueurs une seconde fois pour
 * quarante-neuf personnes qui n'arbitreront pas.
 */
export async function lireResolution(partieId: string, lecteur: string, tour: number): Promise<LectureDeResolution> {
  const db = getDuelDb();
  let p = await db.select().from(partie).where(eq(partie.id, partieId)).get();
  // Cette adresse ne sert que la royale : donner une résolution à une partie
  // classique lui ouvrirait un second chemin d'arbitrage.
  if (!p || p.modeDeJeu !== "royale") return { quoi: "introuvable" };
  let joueurs = await joueursDe(db, partieId);
  if (!joueurs.some((j) => j.username === lecteur)) return { quoi: "interdit" };

  const limitMs = await limiteDe(p.questionIds[p.currentIndex], p.timerSeconds);
  if (
    p.status === "playing" &&
    doitArbitrerMulti(p, joueurs, lecteur, Date.now(), { limitMs, repliMs: REPLI_D_ARBITRAGE_ROYALE_MS })
  ) {
    await arbitrerPartie(partieId, lecteur);
    p = (await db.select().from(partie).where(eq(partie.id, partieId)).get()) ?? p;
    joueurs = await joueursDe(db, partieId);
  }

  if (p.status !== "playing" && p.status !== "finished") {
    const etat = await lireEtatDePartie(partieId, lecteur);
    return etat ? { quoi: "trop-tard", etat } : { quoi: "introuvable" };
  }

  // Le dernier tour fermé. Deux fins possibles, et elles ne se ressemblent
  // pas : une royale close par arbitrerPartie s'est arrêtée SUR sa question
  // courante (la liste y est même ramenée quand c'est une élimination qui
  // l'a close), tandis qu'une royale que `quitterPartie` termine — le dernier
  // debout parce que les autres sont partis — n'a fermé AUCUNE question. Ce
  // tour-là rend donc une résolution où personne ne perd de vie ; c'est
  // exact, et `suite.quoi === "fin"` est ce que l'écran doit regarder.
  const dernierFerme = p.status === "playing" ? p.currentIndex - 1 : p.currentIndex;

  if (tour > dernierFerme) {
    // Le meneur n'a pas encore écrit — ou son onglet est fermé et le repli
    // n'est pas atteint. On dit quand redemander plutôt que de laisser le
    // client deviner : sans ça, quarante-neuf replis exponentiels.
    const elapsedMs = p.questionStartedAt ? Date.now() - p.questionStartedAt.getTime() : 0;
    // La gigue du DEMANDEUR, remise ici : sans elle, « revenez dans
    // limitMs + REPLI − elapsedMs » vise un instant ABSOLU, le même pour
    // les cinquante — la gigue s'annulerait exactement au rattrapage, et le
    // repli d'arbitrage recevrait quarante-neuf demandes dans la même
    // milliseconde.
    const gigue = gigueDeCharniere(partieId, tour, lecteur, lecteur === meneurDe(p.hostUsername, joueurs));
    return {
      quoi: "pas-encore",
      dansMs: Math.min(
        REPLI_D_ARBITRAGE_ROYALE_MS + gigue,
        Math.max(MARGE_DE_CHARNIERE_MS, limitMs + REPLI_D_ARBITRAGE_ROYALE_MS + gigue - elapsedMs),
      ),
    };
  }

  if (tour < dernierFerme) {
    // Seul le DERNIER tour fermé est reconstructible : `dernier_tour_perdu`
    // n'en porte qu'un, et c'est lui qui donne les vies d'avant. Un client
    // très en retard ne rejoue pas les balayages manqués — il reprend au
    // direct, qui est la seule chose qui l'intéresse encore.
    const etat = await lireEtatDePartie(partieId, lecteur);
    return etat ? { quoi: "trop-tard", etat } : { quoi: "introuvable" };
  }

  const questionId = p.questionIds[tour];
  const idSuivante = p.status === "playing" ? p.questionIds[p.currentIndex] : null;
  const parId = await getQuestionsByIds([questionId, ...(idSuivante ? [idSuivante] : [])]);
  const question = parId.get(questionId);
  if (!question) return { quoi: "introuvable" };

  const reponses = await db
    .select({ username: partieReponse.username, choice: partieReponse.choice, correct: partieReponse.correct })
    .from(partieReponse)
    .where(and(eq(partieReponse.partieId, partieId), eq(partieReponse.questionId, questionId)))
    .all();

  const parChoix: Record<string, number> = {};
  for (const r of reponses) if (r.choice !== null) parChoix[r.choice] = (parChoix[r.choice] ?? 0) + 1;

  const sorts: SortDeJoueur[] = joueurs.map((j) => {
    const r = reponses.find((x) => x.username === j.username);
    // Les vies D'AVANT se reconstruisent : dernier_tour_perdu dit si cette
    // ligne a payé CE tour-ci. C'est ce qui rend la charge relisible à
    // l'identique — et aussi pourquoi seul le dernier tour l'est.
    const viesApres = j.vies;
    return {
      username: j.username,
      avatar: j.avatar,
      aRepondu: !!r,
      choix: r?.choice ?? null,
      juste: r?.correct ?? false,
      viesAvant: viesApres + (j.dernierTourPerdu === tour ? 1 : 0),
      viesApres,
      elimineIci: j.elimineAuTour === tour,
      spectateur: estElimine(j) && j.elimineAuTour !== null && j.elimineAuTour < tour,
      abandonne: j.abandonne,
    };
  });

  // L'ordre du balayage, décidé par le SERVEUR — celui de l'arrivée dans la
  // salle. Sans lui, cinquante écrans côte à côte balaient chacun dans le
  // sien. Ne liste que ceux qui entraient en jeu sur ce tour : c'est ce qui
  // fait raccourcir le balayage à mesure que le champ se vide.
  const ordre = sorts.filter((s) => !s.abandonne && s.viesAvant > 0).map((s) => s.username);

  const suivante = idSuivante ? parId.get(idSuivante) : null;
  const suite: SuiteDeRoyale =
    suivante && p.questionStartedAt
      ? {
          quoi: "question",
          index: p.currentIndex,
          question: withoutSolution(suivante),
          elapsedMs: Date.now() - p.questionStartedAt.getTime(),
          timerSeconds: Math.round(questionTimerSeconds(suivante, p.timerSeconds)),
        }
      : {
          quoi: "fin",
          vainqueurs: vainqueursRoyale(
            joueurs,
            new Map(joueurs.flatMap((j) => (j.elimineAuTour === null ? [] : [[j.username, j.elimineAuTour] as const]))),
          ),
        };

  // Depuis quand le balayage court. Le départ de la question suivante a été
  // daté en réservant le balayage PUIS la lecture : ce qui reste avant ce
  // départ, moins la lecture, est ce qui reste de balayage. À la fin d'une
  // partie il n'y a pas de question suivante pour servir d'ancre — mais la
  // colonne qui date le projecteur donne l'instant de clôture, ce qui évite
  // une colonne de plus.
  const balayageElapsedMs =
    suite.quoi === "question"
      ? dureeDuBalayage(ordre.length) + lectureDe(suite.question.question) + suite.elapsedMs
      : p.revealStartedAt
        ? Date.now() - (p.revealStartedAt.getTime() - DEPART_DU_REVEAL_MS)
        : 0;

  return {
    quoi: "resolution",
    resolution: {
      tour,
      questionId,
      meneur: meneurDe(p.hostUsername, joueurs),
      solution: question.answer,
      parChoix,
      sorts,
      ordre,
      cadenceMs: CADENCE_DU_BALAYAGE_MS,
      balayageElapsedMs,
      suite,
    },
  };
}
```

**Une imprécision à connaître plutôt qu'à découvrir :** `ordre` est reconstruit après coup, alors que le départ de la question suivante a été daté sur `enJeu` au moment de l'arbitrage. Quelqu'un qui quitte la partie entre les deux fait une figure de moins, donc un quart de seconde de balayage en moins — la grille finit un souffle avant que la lecture ne commence, et rien ne se voit. Ce n'est pas testable, et c'est dit ici plutôt que laissé à trouver.

- [ ] **Étape 4 : le lancer pour le voir passer**

Lancer : `npx tsx --test lib/multi/resolution.test.ts` puis `npm test` puis `npx tsc --noEmit`
Attendu : tout passe.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/resolution.ts lib/multi/resolution.test.ts
git commit -m "Compose la charge de résolution d'un tour de royale, question suivante comprise"
```

---

### Tâche 10 : la route de la royale

Une route à part de `/api/multi/[id]`, qui appelle `etatDePartiePourLecteur` à chaque coup et arbitre donc pour tout le monde : c'est précisément ce qu'on retire aux quarante-neuf non-meneurs.

La route est de la colle. Ce qu'elle **décide** — l'adresse demande-t-elle un tour, et lequel — vit dans une fonction pure, testée : une route est une adresse qu'on appelle à la main, et `?tour=-1` indexerait `questionIds` n'importe où.

**Fichiers :**
- Modifier : `lib/multi/resolution.ts`
- Créer : `app/api/royale/[id]/route.ts`
- Test : `lib/multi/resolution.test.ts`

**Interfaces :**
- Produit : `type DemandeDeRoyale`, `tourDemande(brut: string | null): DemandeDeRoyale` ; la route `GET /api/royale/[id]`.
- Consomme : `lireResolution` (tâche 9), `etatDePartiePourLecteur` (existant).

- [ ] **Étape 1 : écrire le test qui échoue**

Dans `lib/multi/resolution.test.ts`, compléter l'import avec `tourDemande` et ajouter :

```ts
describe("ce que l'adresse demande", () => {
  it("sans `tour`, c'est l'état vivant — le salon, une reconnexion", () => {
    assert.deepEqual(tourDemande(null), { quoi: "etat" });
  });

  it("avec un tour, c'est la résolution de ce tour", () => {
    assert.deepEqual(tourDemande("0"), { quoi: "tour", tour: 0 });
    assert.deepEqual(tourDemande("17"), { quoi: "tour", tour: 17 });
  });

  it("refuse ce qui n'est pas un index de question", () => {
    // Une route est une adresse qu'on peut appeler à la main : ces quatre-là
    // indexeraient questionIds n'importe où, ou pas du tout.
    for (const brut of ["", " ", "-1", "1.5", "abc", "1e9"]) {
      assert.deepEqual(tourDemande(brut), { quoi: "invalide" }, `« ${brut} » est passé`);
    }
  });
});
```

- [ ] **Étape 2 : le lancer pour le voir échouer**

Lancer : `npx tsx --test lib/multi/resolution.test.ts`
Attendu : ÉCHEC — `tourDemande` n'est pas exporté.

- [ ] **Étape 3 : écrire le minimum**

Ajouter à `lib/multi/resolution.ts` :

```ts
/** Ce que l'adresse demande : l'état vivant, ou la résolution d'un tour. */
export type DemandeDeRoyale = { quoi: "etat" } | { quoi: "tour"; tour: number } | { quoi: "invalide" };

/**
 * Lit le paramètre `tour` d'une adresse de royale.
 *
 * Pur, donc testable sans monter de serveur — et il faut le tester : une
 * route est une adresse qu'on peut appeler à la main, et un tour négatif, à
 * virgule ou démesuré indexerait `questionIds` n'importe où.
 */
export function tourDemande(brut: string | null): DemandeDeRoyale {
  if (brut === null) return { quoi: "etat" };
  if (brut.trim() === "") return { quoi: "invalide" };
  const tour = Number(brut);
  if (!Number.isInteger(tour) || tour < 0 || tour > 10_000) return { quoi: "invalide" };
  return { quoi: "tour", tour };
}
```

Créer `app/api/royale/[id]/route.ts` :

```ts
import { NextResponse } from "next/server";
import { getSessionUsername } from "@/lib/auth/session";
import { etatDePartiePourLecteur } from "@/lib/multi/etat";
import { lireResolution, tourDemande } from "@/lib/multi/resolution";

/**
 * Le sondage d'un Battle Royale — aux charnières, pas chaque seconde.
 *
 * `?tour=n` demande la résolution du tour n : ce qui s'est passé, et la
 * question suivante avec. Sans `tour`, l'état vivant — le salon, une
 * reconnexion, le retour d'un onglet gelé.
 *
 * Une route à part de /api/multi/[id], qui appelle etatDePartiePourLecteur à
 * chaque coup et arbitre donc pour tout le monde : c'est exactement ce qu'on
 * retire aux quarante-neuf non-meneurs. Ici, seul qui y a droit arbitre — voir
 * lireResolution.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const username = await getSessionUsername();
  if (!username) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const demande = tourDemande(new URL(request.url).searchParams.get("tour"));
  if (demande.quoi === "invalide") return NextResponse.json({ error: "bad_request" }, { status: 400 });

  if (demande.quoi === "etat") {
    const lu = await etatDePartiePourLecteur(id, username);
    if (lu.quoi === "introuvable") return NextResponse.json({ error: "not_found" }, { status: 404 });
    if (lu.quoi === "interdit") return NextResponse.json({ error: "forbidden" }, { status: 403 });
    return NextResponse.json({ quoi: "etat", etat: lu.etat });
  }

  const lu = await lireResolution(id, username, demande.tour);
  if (lu.quoi === "introuvable") return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (lu.quoi === "interdit") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return NextResponse.json(lu);
}
```

**La route elle-même n'a pas de test**, et il faut le dire : cette suite n'a aucun test de route (`npm test` en ramasserait pourtant sous `app/`). Ce qu'elle décide est rouge dans `tourDemande`, ce qu'elle sert est rouge dans `lireResolution` ; ce qui reste — lire la session, traduire trois cas en trois codes HTTP — se vérifie par `npx tsc --noEmit`, `npm run lint` et la construction, et se verra pour de bon à l'étape 3, quand un écran s'y branchera.

- [ ] **Étape 4 : le lancer pour le voir passer**

Lancer : `npx tsx --test lib/multi/resolution.test.ts` puis `npm test`, `npx tsc --noEmit` et `npm run lint`
Attendu : tout passe, aucune erreur, aucun avertissement.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/resolution.ts lib/multi/resolution.test.ts app/api/royale/
git commit -m "Ouvre la route de sondage du Battle Royale"
```

---

### Tâche 11 : une appartenance ne coûte plus cinquante lignes

`partiePourJoueur` (`salle.ts:55`) lit les cinquante lignes de joueurs pour vérifier une appartenance — sur le chemin d'écriture le plus chaud du mode : cinquante réponses postées dans la dernière seconde du chrono, soit deux mille six cents lignes lues en rafale pour une question à laquelle une seule ligne répond. C'est la différence entre 249 et 175 lignes par seconde.

Et c'est la tâche qui possède la vigilance n° 5 : `repondreMulti` refuse en silence ce qui arrive après l'échéance, et en royale ce refus coûte une vie. On ne la répare pas ici — toute marge de vol côté serveur chevaucherait la fenêtre d'arbitrage et ferait perdre une vie à quelqu'un qui se verrait répondre juste. On la **pine**, et on la dira au journal.

**Fichiers :**
- Modifier : `lib/multi/salle.ts`, `lib/multi/jeu.ts`
- Test : `lib/multi/salle-jeu.test.ts`

**Interfaces :**
- Produit : `membreDe(db, partieId, username): Promise<typeof partieJoueur.$inferSelect | null>`.
- Consomme : `estElimine` (étape 1).

- [ ] **Étape 1 : écrire les tests qui échouent**

Dans `lib/multi/salle-jeu.test.ts`, compléter l'import de `./salle` avec `membreDe` et ajouter :

```ts
describe("l'appartenance à une partie", () => {
  it("rend la ligne du joueur, avec ses vies et son départ", async () => {
    const { id } = await royaleLancee(2);
    const ligne = await membreDe(db, id, INVITE);
    assert.equal(ligne?.username, INVITE);
    assert.equal(ligne?.vies, 2, "la ligne ne porte pas les vies, dont repondreMulti a besoin");
    assert.equal(ligne?.abandonne, false);
  });

  it("ne rend rien pour qui n'est pas de la salle", async () => {
    const { id } = await royaleLancee(2);
    assert.equal(await membreDe(db, id, "demo:Inconnu|zzz999"), null);
  });
});

describe("une réponse arrivée après l'échéance", () => {
  it("est refusée, et cette vie-là est perdue", async () => {
    // Ce test ne va pas au rouge : il décrit ce que le serveur fait déjà. Il
    // est là parce que la royale en change le PRIX — le silence et l'erreur
    // coûtent la même chose, donc une réponse perdue en route coûte une vie.
    //
    // Le client est en retard de la latence descendante : il ancre l'écoulé
    // servi sur son Date.now() à la réception, donc il croit toujours avoir
    // un peu plus de temps qu'il n'en reste. Le cas est courant, pas
    // marginal. On ne l'élargit pas côté serveur : toute marge accordée
    // chevaucherait la fenêtre d'arbitrage, et la réponse arriverait après le
    // décompte — le joueur se verrait répondre juste ET perdre une vie.
    // C'est l'écran qui fermera les propositions un souffle avant l'heure.
    const { id, questionId } = await royaleLancee(3);
    await reculer(id, (await limiteDe(id)) + 500);

    await repondreMulti(id, HOTE, questionId, "peu importe");
    assert.equal(await reponseDe(id, HOTE), undefined, "une réponse en retard a été écrite");

    await arbitrerPartie(id, HOTE);
    assert.equal((await viesDe(id)).get(HOTE), 2, "le retard n'a pas coûté sa vie — ou en a coûté deux");
  });
});
```

- [ ] **Étape 2 : les lancer pour les voir échouer**

Lancer : `npx tsx --test lib/multi/salle-jeu.test.ts`
Attendu : ÉCHEC sur les deux premiers — `membreDe` n'est pas exporté. Le troisième passe déjà, et c'est dit dans son propre commentaire : il décrit un comportement qui existe, dont la royale change le prix.

- [ ] **Étape 3 : écrire le minimum**

Ajouter à `lib/multi/salle.ts`, juste après `partiePourJoueur` :

```ts
/**
 * La ligne de ce joueur dans cette partie, et rien d'autre.
 *
 * `partiePourJoueur` lit les N lignes de joueurs pour vérifier une
 * appartenance. C'était sans conséquence à huit ; à cinquante, c'est le chemin
 * d'écriture le plus chaud du Battle Royale — cinquante réponses postées dans
 * la dernière seconde du chrono, deux mille six cents lignes lues en rafale —
 * pour une question à laquelle une seule ligne répond. `abandonne` et `vies`
 * y sont, c'est tout ce que regardent repondreMulti et miserMulti.
 */
export async function membreDe(db: DrizzleDb, partieId: string, username: string) {
  return (
    (await db
      .select()
      .from(partieJoueur)
      .where(and(eq(partieJoueur.partieId, partieId), eq(partieJoueur.username, username)))
      .get()) ?? null
  );
}
```

Dans `lib/multi/jeu.ts`, remplacer le début de `repondreMulti` (lignes 36-46) :

```ts
  const db = getDuelDb();
  const p = await db.select().from(partie).where(eq(partie.id, partieId)).get();
  if (!p) return;
  if (p.status !== "playing" || !p.questionStartedAt) return;
  if (p.questionIds[p.currentIndex] !== questionId) return;
  // Une ligne, pas cinquante : voir membreDe. L'ordre compte — les gardes qui
  // ne coûtent rien passent avant celle qui lit la base.
  const moi = await membreDe(db, partieId, username);
  // Parti ou éliminé : dans les deux cas on ne joue plus. La différence est
  // ailleurs — l'éliminé, lui, continue de recevoir l'état et de regarder.
  if (!moi || moi.abandonne) return;
  if (p.modeDeJeu === "royale" && estElimine(moi)) return;
```

et, de la même façon, le début de `miserMulti` (lignes 78-89) :

```ts
  const db = getDuelDb();
  const p = await db.select().from(partie).where(eq(partie.id, partieId)).get();
  if (!p) return;
  if (p.status !== "playing") return;
  if (p.questionIds[p.currentIndex] !== questionId) return;
  const moi = await membreDe(db, partieId, username);
  // Parti ou éliminé : dans les deux cas on ne joue plus.
  if (!moi || moi.abandonne) return;
  if (p.modeDeJeu === "royale" && estElimine(moi)) return;
```

Remplacer l'import de `partiePourJoueur` par `{ joueursDe, membreDe, partiePourJoueur }` — `avancerReveal` s'en sert encore, elle a besoin de la liste pour `peutMenerLeReveal`.

- [ ] **Étape 4 : les lancer pour les voir passer**

Lancer : `npx tsx --test lib/multi/salle-jeu.test.ts` puis `npm test`
Attendu : tout passe, et en particulier les tests de l'étape 1 qui gardent ces deux gardes (« refuse la réponse d'un joueur éliminé, sans lever », « laisse un éliminé lire l'état de la partie ») : c'est le chemin qu'on vient de réécrire.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/salle.ts lib/multi/jeu.ts lib/multi/salle-jeu.test.ts
git commit -m "Vérifie une appartenance sur une ligne au lieu de cinquante"
```

---

### Tâche 12 : la boucle ouvre son délai, et le crochet des charnières

`lib/reseau/sondage.ts` est déjà la bonne boucle : elle porte le numéro de génération — ce qui empêche deux chaînes de cohabiter quand une charnière ratée et une reprise sur `visibilitychange` se croisent —, la reprise sur `online`, et le repli qui ne rejette jamais. Le délai est la seule chose en dur dedans, et c'est le seul point à ouvrir.

Par-dessus, un crochet voisin qui ne connaît rien à la royale : il demande seulement à son appelant, après chaque réponse, dans combien de temps reparler. **Un seul crochet pour le salon et la partie** — deux qu'on démonterait au passage `waiting → playing` recréeraient exactement la course que le numéro de génération a été écrit pour tuer.

**Fichiers :**
- Modifier : `lib/reseau/sondage.ts`, `lib/reseau/sondage.test.ts`
- Créer : `lib/reseau/charnieres.ts`

**Interfaces :**
- Produit : `demarrerSondage(…, prochainDelai?)` ; `useSondageAuxCharnieres<T>(url, appliquer, prochainDelaiMs, actif)`.
- Consomme : `prochainDelaiDeRoyale` et `gigueDeCharniere` (tâche 4) — que l'écran de l'étape 3 lui passera.

- [ ] **Étape 1 : écrire les tests qui échouent**

Dans `lib/reseau/sondage.test.ts`, faire d'abord noter ses délais à l'horloge factice. **Remplacer** la fonction `horlogeFactice` existante (lignes 47-70) par celle-ci — elle garde `enAttente` et `declencher`, que les quatre tests du fichier utilisent, et ajoute `delais`. En coller une seconde à la suite donnerait `SyntaxError: Identifier 'horlogeFactice' has already been declared`, et tout le fichier échouerait — y compris les quatre tests d'avant, ce qui n'est pas le rouge qu'on vient chercher à l'étape 2 :

```ts
/** Un jeu de rendez-vous qu'on déclenche à la main, au lieu d'attendre. */
function horlogeFactice() {
  const rdv = new Map<number, () => void>();
  const delais: number[] = [];
  let suivant = 1;
  const horloge: Horloge = {
    planifier(action, delaiMs) {
      delais.push(delaiMs);
      const id = suivant++;
      rdv.set(id, action);
      return id;
    },
    annuler(id) {
      rdv.delete(id);
    },
  };
  return {
    horloge,
    delais,
    enAttente: () => rdv.size,
    declencher() {
      const [id, action] = [...rdv][0]!;
      rdv.delete(id);
      action();
    },
  };
}
```

Puis ajouter :

```ts
describe("le rendez-vous suivant", () => {
  it("garde le rythme ordinaire quand on ne lui dit rien", async () => {
    const { horloge, delais } = horlogeFactice();
    const sonde = sondeFactice();
    const boucle = demarrerSondage(sonde.sonder, () => {}, horloge);
    await sonde.repondre(true);
    assert.deepEqual(delais, [DELAI_NORMAL_MS]);
    boucle.arreter();
  });

  it("suit le délai qu'on lui dicte — c'est ce qui fait une charnière", async () => {
    const { horloge, delais } = horlogeFactice();
    const sonde = sondeFactice();
    const boucle = demarrerSondage(sonde.sonder, () => {}, horloge, () => 12_345);
    await sonde.repondre(true);
    assert.deepEqual(delais, [12_345], "le délai dicté a été ignoré");
    boucle.arreter();
  });

  it("lui passe le nombre d'échecs, pour qu'il décide du repli lui-même", async () => {
    const vus: number[] = [];
    const { horloge, declencher } = horlogeFactice();
    const sonde = sondeFactice();
    const boucle = demarrerSondage(
      sonde.sonder,
      () => {},
      horloge,
      (n) => {
        vus.push(n);
        return 100;
      },
    );
    await sonde.repondre(false);
    declencher();
    await sonde.repondre(true);
    assert.deepEqual(vus, [1, 0], "le compte d'échecs n'arrive pas au décideur de délai");
    boucle.arreter();
  });
});
```

- [ ] **Étape 2 : les lancer pour les voir échouer**

Lancer : `npx tsx --test lib/reseau/sondage.test.ts`
Attendu : ÉCHEC sur les deux derniers — le quatrième argument est ignoré : le délai rendu vaut `1000` au lieu de `12345`, et `vus` reste vide.

- [ ] **Étape 3 : écrire le minimum**

Dans `lib/reseau/sondage.ts`, ajouter le paramètre :

```ts
export function demarrerSondage(
  sonder: () => Promise<boolean>,
  surEchecs: (echecs: number) => void,
  horloge: Horloge,
  /**
   * Le temps jusqu'au prochain tour. Par défaut `delaiApres` : la période fixe
   * d'hier, et aucun des quatre appelants à toucher.
   *
   * Le Battle Royale le remplace par le temps qui le sépare de sa charnière.
   * Tout le reste de la boucle lui sert tel quel, et surtout le numéro de
   * génération : une charnière ratée et un retour d'onglet se croisent
   * exactement comme le faisaient deux sondages, et c'est lui qui empêche la
   * chaîne de se dédoubler.
   */
  prochainDelai: (echecs: number) => number = delaiApres,
): { reprendre: () => void; arreter: () => void } {
```

et remplacer la ligne 84 :

```ts
    minuteur = horloge.planifier(() => void tour(), prochainDelai(echecs));
```

Créer `lib/reseau/charnieres.ts` :

```ts
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { delaiApres, demarrerSondage, estHorsLigne, type Horloge } from "@/lib/reseau/sondage";

/**
 * Le sondage du Battle Royale : on ne parle au serveur qu'aux charnières.
 *
 * Voisin de useSondage, et non un second mode de celui-ci. Ce qui change
 * n'est pas la boucle — elle sert telle quelle — mais QUI décide du prochain
 * rendez-vous : ici l'appelant, à partir de ce qu'il vient de recevoir. Le
 * chrono d'une question étant fixe, le client connaît l'heure de sa fin dès
 * qu'il la reçoit ; il n'a donc rien à demander entre-temps.
 *
 * **Un seul crochet pour le salon et la partie.** Deux qu'on démonterait au
 * passage waiting → playing recréeraient exactement la course que le numéro
 * de génération a été écrit pour tuer (voir sondage.ts). Le salon rend
 * simplement la cadence ordinaire : rien ne date l'arrivée du trente-septième
 * joueur ni le clic « Lancer » de l'hôte, il n'y a pas de charnière à viser.
 *
 * `url` est une fonction de deux raisons : la charnière demande `?tour=n`, et
 * n change à chaque question ; et après quelques échecs, un écran peut
 * préférer redemander l'état vivant plutôt qu'un tour qui n'existe peut-être
 * plus.
 */
export function useSondageAuxCharnieres<T>(
  url: (echecs: number) => string,
  appliquer: (recu: T) => void,
  /** Relu après chaque réponse. Jamais négatif, jamais nul. */
  prochainDelaiMs: (recu: T | null, echecs: number) => number,
  actif: boolean,
): { horsLigne: boolean; rafraichir: () => void } {
  const [echecs, setEchecs] = useState(0);
  // Ces trois-là sont des flèches recréées à chaque rendu : les garder dans
  // une référence évite de redémarrer le sondage à chaque fois — et un
  // sondage qui redémarre à chaque rendu rate toutes ses charnières.
  const dernier = useRef({ url, appliquer, prochainDelaiMs });
  useEffect(() => {
    dernier.current = { url, appliquer, prochainDelaiMs };
  });

  const recu = useRef<T | null>(null);
  const reprendre = useRef<() => void>(() => {});

  useEffect(() => {
    if (!actif) return;
    let echecsCourants = 0;
    const horloge: Horloge = {
      planifier: (action, delaiMs) => window.setTimeout(action, delaiMs),
      annuler: (id) => window.clearTimeout(id),
    };

    const sonder = async (): Promise<boolean> => {
      try {
        const res = await fetch(dernier.current.url(echecsCourants), { cache: "no-store" });
        if (!res.ok) return false;
        const data = (await res.json()) as T;
        recu.current = data;
        dernier.current.appliquer(data);
        return true;
      } catch {
        // Hors ligne, serveur injoignable, réponse illisible : trois façons de
        // ne pas savoir, une seule conduite à tenir.
        return false;
      }
    };

    const boucle = demarrerSondage(
      sonder,
      (n) => {
        echecsCourants = n;
        setEchecs(n);
      },
      horloge,
      (n) =>
        // Un échec de réseau et une charnière ratée ne sont pas la même
        // chose, et c'est ce qui permet de garder cette boucle. Le premier
        // veut le repli exponentiel : le serveur ne répond pas, le marteler
        // n'aide personne. La seconde est une RÉPONSE — « pas encore » — qui
        // dit elle-même dans combien de temps redemander.
        n > 0 ? delaiApres(n) : Math.max(1, dernier.current.prochainDelaiMs(recu.current, n)),
    );
    reprendre.current = () => boucle.reprendre();

    // Le navigateur sait avant nous que la connexion est revenue, et le
    // retour sur l'onglet est le moment où l'on regarde. « Reprendre », ici,
    // veut dire recalculer : la boucle refait un tour, et le délai suivant
    // sera celui de la charnière vue d'aujourd'hui, pas de celle d'avant le gel.
    const auRetour = () => {
      if (document.visibilityState === "hidden") return;
      boucle.reprendre();
    };
    window.addEventListener("online", auRetour);
    document.addEventListener("visibilitychange", auRetour);

    return () => {
      boucle.arreter();
      reprendre.current = () => {};
      window.removeEventListener("online", auRetour);
      document.removeEventListener("visibilitychange", auRetour);
    };
  }, [actif]);

  const rafraichir = useCallback(() => reprendre.current(), []);
  return { horsLigne: estHorsLigne(echecs), rafraichir };
}
```

**Le crochet n'a pas de test, et il faut le dire :** cette suite n'a aucun rendu React. Ce qu'il décide est rouge ailleurs — la boucle dans `sondage.test.ts`, le délai dans `royale.test.ts` — et le reste (les deux écouteurs, le démontage) est celui de `useSondage`, recopié ligne pour ligne. Il ne sera éprouvé pour de bon qu'à l'étape 3, quand un écran le montera.

Il faut dire aussi ce que `estHorsLigne` devient : elle compte les échecs d'une boucle continue, et à une requête par question deux échecs prennent une question entière. **La bannière hors ligne arrivera donc tard en royale**, et c'est à l'écran de dire autrement la coupure — une grille figée se montre figée, elle ne continue pas de décompter sur des données périmées.

- [ ] **Étape 4 : les lancer pour les voir passer**

Lancer : `npx tsx --test lib/reseau/sondage.test.ts` puis `npm test`, `npx tsc --noEmit`, `npm run lint`
Attendu : tout passe. Les quatre appelants de `demarrerSondage` et de `useSondage` — le duel, le match du duel, le Multijoueur, le match du Multijoueur — ne sont pas touchés : le paramètre est facultatif et son défaut est l'ancien comportement.

- [ ] **Étape 5 : committer**

```bash
git add lib/reseau/sondage.ts lib/reseau/sondage.test.ts lib/reseau/charnieres.ts
git commit -m "Ouvre le délai de la boucle de sondage, et pose le crochet des charnières"
```

---

### Tâche 13 : le journal, et la mise en production

Pas de migration à cette étape : les quatre colonnes de l'étape 1 suffisent, et `partie.question_ids` est rallongée sans changer de forme. **Si le déroulé vous a fait produire un fichier sous `lib/db/duel-migrations/`, arrêtez-vous et cherchez pourquoi** — ce n'était pas le plan.

**Fichiers :**
- Modifier : `lib/changelog.ts`, `package.json`

- [ ] **Étape 1 : prendre la date et le numéro**

Lancer : `npm run journal`
Attendu : la date du jour et la dernière livraison. Deux cas, et la commande dit lequel :

- **si la dernière livraison est datée d'aujourd'hui**, compléter ses `entries` sans toucher au numéro ;
- **sinon**, ouvrir une livraison neuve avec le **deuxième chiffre** — pas le dernier. L'étape 2 n'est pas une journée de corrections : le chrono d'une question de royale devient fixe, la question suivante attend la fin du balayage, et une royale n'est plus bornée à trente questions. C'est une mécanique.

À l'heure où ce plan s'écrit, c'est le **premier** cas : `v0.47.1` est datée d'aujourd'hui, et la commande répondra de la compléter. La branche « deuxième chiffre » ne servira que si l'exécution traverse minuit — ne pas la prendre par principe.

Reporter le même numéro dans `package.json`.

- [ ] **Étape 2 : écrire les entrées**

Si la commande demande une livraison neuve, l'écrire en tête du tableau — le squelette entier, pas seulement les `entries` :

```ts
  {
    version: "0.48.0",        // le numéro que npm run journal donne pour « une mécanique »
    date: "AAAA-MM-JJ",       // celui que la commande affiche
    heure: "HH:MM",           // facultative, mais dans le fuseau d'où l'on pousse
    pousseur: "Pierre",       // ou "Tony" — LIEUX donne le fuseau
    title: "Le Battle Royale ne parle plus qu'aux charnières",
    entries: [ /* les deux entrées ci-dessous */ ],
  },
```

Le titre doit n'appartenir qu'à cette livraison (`changelog.test.ts` le vérifie), et la même version se reporte dans `package.json`. Si la commande dit au contraire de compléter la livraison du jour, n'ajouter que les deux `entries` et ne toucher ni au numéro, ni au titre, ni à `package.json`.

Chaque entrée doit porter **au moins un passage en `**gras**`** — `lib/changelog-texte.test.ts` échoue sinon. Deux entrées, parce que la seconde est une règle que les joueurs doivent connaître :

```ts
{
  kind: "changement",
  text: "Outillage&nbsp;: **le Battle Royale ne parle au serveur qu'aux charnières** — une fois par question au lieu d'une fois par seconde. Le chrono d'une question de royale est désormais fixe (elle se ferme à l'échéance, jamais avant, même si tout le monde a déjà répondu), le balayage de la grille se joue dans le navigateur à partir d'une seule charge, et la question suivante attend la fin du balayage pour démarrer. À cinquante, le mode passe de 53 à 3,2 requêtes par seconde et de 10 250 à 175 lignes lues par seconde. La liste des questions se rallonge d'elle-même par lots de vingt&nbsp;: une royale n'est plus bornée à trente questions, et ne s'arrête que faute de vivier. Rien n'est encore jouable&nbsp;: l'écran suit. Rien à migrer, cette étape ne touche pas au schéma.",
},
{
  kind: "changement",
  text: "En Battle Royale, **une réponse partie trop tard coûte une vie**, comme un silence&nbsp;: le serveur refuse ce qui arrive après l'échéance, et le silence comme l'erreur valent une vie. On l'écrit ici plutôt que de le laisser trouver en pleine partie&nbsp;; l'écran fermera les propositions un souffle avant l'heure pour que la latence ne prenne la vie de personne.",
},
```

- [ ] **Étape 3 : vérifier la suite entière**

Lancer : `npm test` puis `npx tsc --noEmit` puis `npm run lint`
Attendu : tout passe, y compris `lib/changelog.test.ts` (numéro unique, décroissant, `package.json` d'accord), `lib/changelog-texte.test.ts` (le gras) et `lib/a11y/inclusive.test.ts` (pas de point médian ; le journal est exempté des tournures genrées, pas de celui-là).

- [ ] **Étape 4 : pousser**

```bash
git add lib/changelog.ts package.json
git commit -m "Ouvre le journal sur le transport du Battle Royale"
git push
```

Le hook joue, du moins cher au plus cher : l'identité des commits, le lint, les tests unitaires, la construction, puis les parcours sur deux moteurs. **Ne pas utiliser `--no-verify`** sans le dire. C'est la seule porte : il n'y a plus d'intégration continue derrière.

Deux points à surveiller dans les parcours, parce que l'étape y touche indirectement :
- `e2e/multijoueur.spec.ts` attend « Question N/5 » en vingt secondes, avec le commentaire « Bien avant la grâce ». Le classique garde sa fermeture au dernier engagement — la tâche 1 le vérifie — donc ces attentes tiennent. Si elles devenaient limites, c'est que le branchement a débordé sur le mode classique.
- Le tirage passe maintenant par un corpus mémoïsé une minute. Un parcours qui sèmerait du contenu en cours de route ne le verrait pas ; `seedThemes` vide le cache, mais `scripts/semer-e2e.ts` tourne dans un autre processus, donc rien à faire de ce côté.

- [ ] **Étape 5 : déployer, et lire la version servie**

La porte franchie, la version part : `npm run deployer`.

Deux rappels qui ont coûté des heures et qui sont dans `AGENTS.md` : le déploiement lit les métadonnées git du dossier, donc **le commit de tête doit être de Pierre** — un `git pull` qui ramène du travail de Tony bloque la construction en silence, et le refus ne s'affiche que sur le tableau de bord de Vercel. Et **le vert du déploiement ne prouve pas que les joueurs l'ont** : lire la version sur la page servie avant d'annoncer qu'elle est en ligne.

---

## Ce qui suit

- **Étape 3 — l'écran.** Les colonnes latérales d'avatars, l'avatar blessé, la grille balayée un par un, les cinquante figures, la route `/royale`, la troisième tuile de Jouer, et les bots instanciés (`bot:bip#12`) sans lesquels aucun parcours ne peut jouer une vraie royale à cinquante — donc sans lesquels le mécanisme des charnières n'aura jamais été mesuré en vrai.

  Elle hérite de sept choses que le transport a décidées pour elle, et qu'il vaut mieux lire avant d'écrire :

  1. **La grille se joue sur l'horloge, pas sur des battements.** `balayageElapsedMs` plus les écarts de `Date.now()`, jamais un compteur d'intervalles : au retour d'un onglet gelé, le premier claque sur le bon avatar, le second rejoue douze secondes et demie en accéléré. Même raison que `useHorlogePartagee`, appliquée à un autre écran.
  2. **Les pastilles « untel a répondu » disparaissent en royale**, et c'est le transport qui le décide : il n'y a plus de relevé pendant la question. Les redemander, c'est redemander les cinquante requêtes par seconde qu'on vient de supprimer.
  3. **`idle` (`multi-play.tsx:107`) se calcule sur `abandonne`, et il ne faut pas y toucher.** Recoller éliminé et parti — « les deux ne jouent plus » — couperait le sondage de quarante-cinq spectateurs et leur afficherait « Tu as quitté cette partie. » au moment précis où le mode devient un spectacle.
  4. **Le `.then(poll)` de `multi-play.tsx:163` ne doit pas suivre en royale.** Après avoir répondu, le client n'a rien à redemander : il se marque répondu localement, le serveur lui dira au tour d'après ce que ça valait. C'est la moitié du trafic.
  5. **Fermer les propositions un souffle avant l'échéance**, pour que la latence ne coûte pas une vie — la vigilance n° 5, et la seule réparation possible sans rouvrir une course d'arbitrage.
  6. **La barre « Question N/M » n'a plus de M.** Avec le tampon, `totalQuestions` saute de trente à cinquante au milieu d'une partie et la barre reculerait sous les yeux du joueur. La jauge du mode, c'est le champ qui se vide — « 7 en lice » — et `TourDeQuestion` a déjà la prop `statut` rendue juste à côté du compteur.
  7. **Un éliminé peut être meneur**, et c'est souhaitable : un spectateur a un onglet ouvert et arbitre très bien. `meneurDe` ne filtre que `abandonne`. Quelqu'un « corrigera » ça un jour en excluant les éliminés, ce qui confierait la partie à personne dans une fin à un seul survivant.

- **Ce qui reste ouvert, et qui se tranche avec Pierre :**
  - **L'air mort** quand tout le monde a répondu vite — onze secondes d'écran immobile sur une question facile, puisque la fermeture anticipée est interdite. Se comble-t-il à l'écran, ou faut-il une charnière anticipée que le meneur seul pourrait demander ? Ce serait une requête de plus par question et un cas de concurrence en plus ; à ne pas prendre avant d'avoir vu l'air mort en vrai.
  - **La cadence du balayage** est constante en secondes : douze secondes et demie à cinquante, une et quart à cinq. Le spectacle change de nature entre le début et la fin. Un plancher — jamais plus court que quatre secondes — donnerait un rythme stable, au prix d'une cadence qui accélère.
  - **Le salon à cinquante**, qui reste à une requête par seconde pendant un remplissage qui peut durer plus longtemps que la partie. C'est le mur suivant.
  - **`REPLI_D_ARBITRAGE_ROYALE_MS = 4 000`** et **`AVANCE_DU_MENEUR_MS = 700`**, posés au jugé tous les deux : le bon repère est la latence réelle d'un arbitrage à cinquante sur Turso depuis Vercel. Le repli a été porté de 3 000 à 4 000 avant même d'écrire la première ligne, parce que marge (300) + avance (700) + gigue (jusqu'à 2 000) faisait exactement 3 000 : le non-meneur le plus malchanceux demandait à l'instant précis où le repli s'ouvre. La seconde de marge est arbitraire ; c'est la latence mesurée qui dira si elle suffit, ou si c'est la gigue qu'il faut rétrécir.
  - **`BORNES.bots.max = 7`** empêche de remplir une royale de bots, et `BORNES.questions.max = 30` force le rallongement dans la plupart des parties. Les deux bornes n'ont pas suivi l'étape 1.
  - **La rafale de charnière** concentre cinquante requêtes dans une fenêtre de deux secondes toutes les trente et une : un démarrage à froid tient-il dans les trois cents millisecondes de marge, ou faut-il l'élargir ? À mesurer avant de figer la constante.

- **Ce qui ne se testera jamais**, et qui se vérifie à deux navigateurs côte à côte : la synchronie des écrans pendant le balayage — la même figure qui tombe au même instant sur les deux. Aucun test ne la montrera, et c'est pourtant elle qui fait le spectacle.
