# Battle Royale — le balayage borné (tranche 1/5)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Borner le balayage de la grille du Battle Royale à 4 secondes, en rendant impossible que le serveur et le client emploient deux cadences différentes.

**Architecture:** La cadence cesse d'être une constante et devient une fonction du nombre de figures à balayer. On ne la passe pas en argument aux sept appels existants : on **retire** le paramètre `cadenceMs` de `dureeDuBalayage`, qui appelle `cadenceDuBalayage` elle-même. Une divergence entre les deux côtés devient alors inexprimable au lieu d'être seulement improbable.

**Tech Stack:** TypeScript, Next.js 16, `node:test` via `tsx` (`npm test`), Drizzle (non touché ici — aucune migration).

**Spec:** [`docs/superpowers/specs/2026-09-27-battle-royale-refonte-ecrans-design.md`](../specs/2026-09-27-battle-royale-refonte-ecrans-design.md), section « Le balayage borné ».

## Global Constraints

- **Le métier se nomme en français.** `lib/` et les composants portent des noms français ; le cadriciel reste anglais.
- **Un correctif ne part jamais seul, et le test doit avoir été vu ROUGE sans le correctif.** Un test qui ne peut pas échouer est pire que pas de test.
- **Une seule lecture de la cadence.** Le serveur date la question suivante et le client joue la grille : deux valeurs qui divergeraient feraient partir le chrono pendant que les figures tombent encore (docstring de `CADENCE_DU_BALAYAGE_MS`, `lib/multi/royale.ts:257`).
- **`PLAFOND_DU_BALAYAGE_MS = 4_000`**, et l'arrondi de la cadence est **vers le bas** : au-dessus, `cadence × aBalayer` repasserait la borne.
- **Jamais `-c user.name` ni `-c user.email` sur `git commit`.** L'identité du clone fait foi.
- **Tests :** `npm test`. Un fichier seul : `npx tsx --test lib/multi/royale.test.ts`.
- **La poussée joue le hook complet** — identité, lint, tests, construction, 168 parcours sur deux moteurs, ~12 min. Ne pas le contourner sur cette tranche : elle touche une garde de transport.
- **Rien à migrer.** Aucun changement de schéma.
- **Écriture épicène** dans tout texte affiché.

## Review Focus

1. **Le balayage FINAL d'une royale** — `jeu.ts:348` réserve sa place et `resolution.ts:423` la relit ; la v0.49.0 dit que « les deux se défont l'un l'autre, et l'un sans l'autre donne l'inverse du résultat voulu ». Les deux emploient `dureeDuBalayage`, donc les deux bougent : il faut un test qui les prouve en accord après la borne, sans quoi la grille finale saute ou attend immobile. → Tâche 5.
2. **`plafondDansMs` (`resolution.ts:297`) n'a aucun test** et se resserre de 12 500 à 4 000 ms. → Tâche 4.
3. **`cadenceDuBalayage(0)`** — une royale peut finir sans personne debout, donc zéro est un cas réel et non une faute d'appel ; une division par zéro y rendrait `Infinity`. → Tâche 1.
4. **`resolution.cadenceMs` servi au client** alimente `avatarsTombes` ; s'il reste à la constante pendant que la datation prend la borne, la grille tombe sur la mauvaise figure. → Tâche 3.
5. **Un `aBalayer` non entier** — `Math.trunc` existait dans `dureeDuBalayage` ; la division de la cadence doit le tronquer aussi, sinon la borne se calcule sur une fraction. → Tâche 1.

---

## File Structure

| Fichier | Responsabilité | Geste |
| --- | --- | --- |
| `lib/multi/royale.ts` | La règle pure : `PLAFOND_DU_BALAYAGE_MS`, `cadenceDuBalayage`, `dureeDuBalayage` sans paramètre | Modifier `:263-277` |
| `lib/multi/royale.test.ts` | Ses tests, dont deux assertions périmées à reprendre | Modifier `:152-169` |
| `lib/multi/resolution.ts` | Sert `cadenceMs` au client, borne `plafondDansMs` | Modifier `:297`, `:436` |
| `lib/multi/resolution.test.ts` | Le plafond de sondage et l'accord des deux ancres | Modifier |
| `lib/reseau/charnieres.ts` | La docstring de `PLAFOND_DE_CHARNIERE_MS`, qui chiffre le pire cas à la main | Modifier la docstring |
| `lib/reseau/charnieres.test.ts` | Le canari qui épingle ce chiffre à l'égalité | Modifier `:105-118` |
| `lib/changelog.ts` | L'entrée de journal | Modifier |

Aucun fichier créé. Aucun composant touché : le client lit `resolution.cadenceMs` et `dureeDuBalayage`, tous deux corrigés à la source.

---

### Task 1 : `cadenceDuBalayage`, la règle pure

**Files:**
- Modify: `lib/multi/royale.ts:263`
- Test: `lib/multi/royale.test.ts:152`

**Interfaces:**
- Consomme : `CADENCE_DU_BALAYAGE_MS` (existant, 250).
- Produit : `PLAFOND_DU_BALAYAGE_MS: number` (4 000) et `cadenceDuBalayage(aBalayer: number): number`. La tâche 2 les emploie.

- [ ] **Étape 1 : écrire les tests qui échouent**

Dans `lib/multi/royale.test.ts`, ajouter le bloc après le `describe("la durée du balayage", …)` existant (l. 169) :

```ts
describe("la cadence du balayage", () => {
  it("garde les 250 ms tant que le total tient sous la borne", () => {
    // Seize figures à 250 ms font quatre secondes pile : c'est le dernier
    // effectif qui n'a rien à comprimer.
    assert.equal(cadenceDuBalayage(1), CADENCE_DU_BALAYAGE_MS);
    assert.equal(cadenceDuBalayage(8), CADENCE_DU_BALAYAGE_MS);
    assert.equal(cadenceDuBalayage(16), CADENCE_DU_BALAYAGE_MS);
  });

  it("comprime au-delà, et l'arrondi va vers le bas", () => {
    // 4000/22 = 181,81… : arrondi au-dessus, 182 × 22 = 4 004 dépasserait la
    // borne qu'on vient de poser.
    assert.equal(cadenceDuBalayage(22), 181);
    assert.equal(cadenceDuBalayage(50), 80);
  });

  it("ne laisse jamais le balayage dépasser la borne, à aucun effectif", () => {
    for (let n = 1; n <= plafondDe("royale"); n++) {
      const total = cadenceDuBalayage(n) * n;
      assert.ok(total <= PLAFOND_DU_BALAYAGE_MS, `${n} figures donnent ${total} ms`);
    }
  });

  it("rend toujours une cadence utilisable, même sur les effectifs qui n'en demandent pas", () => {
    // Zéro est un cas RÉEL : une royale peut finir sans personne debout. Une
    // division par zéro rendrait Infinity, et une cadence nulle ferait tomber
    // toutes les figures au même instant.
    assert.equal(cadenceDuBalayage(0), CADENCE_DU_BALAYAGE_MS);
    assert.equal(cadenceDuBalayage(-3), CADENCE_DU_BALAYAGE_MS);
    assert.ok(cadenceDuBalayage(10_000) >= 1, "une cadence ne descend jamais sous la milliseconde");
  });

  it("tronque l'effectif au lieu de calculer la borne sur une fraction", () => {
    assert.equal(cadenceDuBalayage(22.7), cadenceDuBalayage(22));
  });
});
```

Ajouter aux imports en tête du fichier, dans l'ordre alphabétique déjà en place : `cadenceDuBalayage`, `PLAFOND_DU_BALAYAGE_MS`. `plafondDe` vient de `@/lib/multi/regles` — vérifier s'il est déjà importé dans ce fichier, et l'ajouter sinon.

- [ ] **Étape 2 : lancer et voir rouge**

Run : `npx tsx --test lib/multi/royale.test.ts`
Attendu : ÉCHEC — `cadenceDuBalayage is not a function` (ou une erreur de compilation sur l'import manquant). C'est le rouge qui compte : ne pas passer à l'étape suivante sans l'avoir vu.

- [ ] **Étape 3 : écrire la règle**

Dans `lib/multi/royale.ts`, juste après `CADENCE_DU_BALAYAGE_MS` (l. 263) :

```ts
/**
 * Ce que le balayage de la grille ne dépasse jamais, quel que soit l'effectif.
 *
 * À 250 ms par figure sans borne, cinquante joueurs demandaient douze secondes
 * et demie — pendant lesquelles il ne se passe plus rien à décider. Quatre
 * secondes gardent le « et moi ? » d'une révélation une figure à la fois sans
 * la longueur qui l'annulait.
 */
export const PLAFOND_DU_BALAYAGE_MS = 4_000;

/**
 * Le pas du balayage pour cet effectif.
 *
 * 250 ms tant que le total tient sous la borne — soit jusqu'à seize figures,
 * donc la quasi-totalité des parties, qui gardent exactement le rythme
 * d'avant. Au-delà, le pas se comprime juste assez : 181 ms à vingt-deux,
 * 80 ms à cinquante.
 *
 * L'ARRONDI VA VERS LE BAS, et ce n'est pas une préférence : au-dessus, le
 * produit repasserait la borne qu'on vient de poser (182 × 22 = 4 004).
 *
 * Un effectif nul ou négatif rend la cadence pleine plutôt qu'une division par
 * zéro : zéro est un cas réel — une royale peut finir sans personne debout —
 * et `dureeDuBalayage` multipliera de toute façon par zéro.
 */
export function cadenceDuBalayage(aBalayer: number): number {
  const n = Math.trunc(aBalayer);
  if (n <= 0) return CADENCE_DU_BALAYAGE_MS;
  return Math.max(1, Math.min(CADENCE_DU_BALAYAGE_MS, Math.floor(PLAFOND_DU_BALAYAGE_MS / n)));
}
```

- [ ] **Étape 4 : lancer et voir vert**

Run : `npx tsx --test lib/multi/royale.test.ts`
Attendu : SUCCÈS sur le nouveau bloc. Les deux assertions de `dureeDuBalayage` (l. 154-155) restent vertes à cette étape — la fonction n'a pas encore changé.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/royale.ts lib/multi/royale.test.ts
git commit -m "Pose la cadence du balayage, bornée à quatre secondes"
```

---

### Task 2 : `dureeDuBalayage` perd son paramètre

**Files:**
- Modify: `lib/multi/royale.ts:275-277`
- Test: `lib/multi/royale.test.ts:152-169`

**Interfaces:**
- Consomme : `cadenceDuBalayage` de la tâche 1.
- Produit : `dureeDuBalayage(aBalayer: number): number` — **un seul paramètre**. Les sept appels existants passent déjà un seul argument et prennent donc la borne sans être touchés.

- [ ] **Étape 1 : reprendre les deux assertions périmées**

Dans `lib/multi/royale.test.ts`, remplacer le `describe("la durée du balayage", …)` (l. 152-169) par :

```ts
describe("la durée du balayage", () => {
  it("compte un pas par avatar, à la cadence de cet effectif", () => {
    assert.equal(dureeDuBalayage(50), 50 * cadenceDuBalayage(50));
    assert.equal(dureeDuBalayage(50), 4_000, "quatre secondes à cinquante, contre douze et demie avant la borne");
  });

  it("garde le rythme d'avant sur les effectifs qui tiennent sous la borne", () => {
    assert.equal(dureeDuBalayage(5), 1_250);
    assert.equal(dureeDuBalayage(16), 4_000);
  });

  it("raccourcit d'elle-même à mesure que le champ se vide", () => {
    assert.ok(dureeDuBalayage(5) < dureeDuBalayage(50));
  });

  it("ne rend jamais de durée négative", () => {
    // Le nombre vient d'une liste : une liste vide est un cas réel, pas une
    // faute d'appel — une royale peut se finir sans personne debout.
    assert.equal(dureeDuBalayage(0), 0);
    assert.equal(dureeDuBalayage(-3), 0);
  });

  it("ne se laisse pas imposer une autre cadence", () => {
    // La signature n'a plus de second paramètre : c'est ce qui rend la
    // divergence entre les deux côtés inexprimable, et non seulement
    // improbable. Ce test est là pour que retirer ce mot rougisse.
    assert.equal(dureeDuBalayage.length, 1);
  });
});
```

- [ ] **Étape 2 : lancer et voir rouge**

Run : `npx tsx --test lib/multi/royale.test.ts`
Attendu : ÉCHEC sur `dureeDuBalayage(50)` — il rend encore `12_500`, et `dureeDuBalayage.length` vaut encore `1` par la grâce du paramètre par défaut (un paramètre à valeur par défaut ne compte pas dans `.length`, donc cette assertion-là est déjà verte ; celle sur 4 000 est le rouge qui compte).

- [ ] **Étape 3 : retirer le paramètre**

Dans `lib/multi/royale.ts`, remplacer la fonction et le dernier paragraphe de sa docstring (l. 266-277) :

```ts
/**
 * Combien de temps la grille met à se révéler, pour ce nombre d'avatars.
 *
 * Quatre secondes au plus, et la durée raccourcit d'elle-même à mesure que le
 * champ se vide — c'est le spectacle qui s'accélère quand il ne reste plus
 * grand monde, sans rien à régler pour ça.
 *
 * Même contrat que lectureDe : pure, appelée des deux côtés, les deux tombent
 * sur le même instant sans avoir à se parler.
 *
 * ELLE NE PREND PAS DE CADENCE, ET C'EST LE POINT. Elle appelle
 * `cadenceDuBalayage` elle-même, de sorte qu'aucun appelant ne puisse en
 * fournir une autre : le décalage d'horloge est recalculé de part et d'autre
 * par cette fonction, terme pour terme, et une cadence passée d'un seul côté
 * ferait partir le chrono pendant que les figures tombent encore.
 */
export function dureeDuBalayage(aBalayer: number): number {
  const n = Math.max(0, Math.trunc(aBalayer));
  return n * cadenceDuBalayage(n);
}
```

- [ ] **Étape 4 : lancer les tests et le typage**

Run : `npx tsx --test lib/multi/royale.test.ts`
Attendu : SUCCÈS.

Run : `npx tsc --noEmit`
Attendu : SUCCÈS. **C'est ici qu'on apprend si un appel passait un second argument** : les sept sites repérés n'en passent qu'un, mais le typage est le seul à pouvoir le certifier. Si un appel rougit, il faut lire pourquoi il voulait sa propre cadence avant de le corriger — ne pas le faire taire.

Run : `npm test`
Attendu : le reste de la suite. Le canari de `lib/reseau/charnieres.test.ts` **doit rougir ici** : c'est exactement son travail, et la tâche 3 s'en occupe. Noter le nombre qu'il annonce.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/royale.ts lib/multi/royale.test.ts
git commit -m "Retire la cadence des arguments du balayage, pour qu'aucun côté n'en impose une autre"
```

---

### Task 3 : la cadence servie au client suit la borne

**Files:**
- Modify: `lib/multi/resolution.ts:436`
- Test: `lib/multi/resolution.test.ts`

**Interfaces:**
- Consomme : `cadenceDuBalayage` de la tâche 1, `ResolutionDeTour.cadenceMs` (existant, `resolution.ts:113`).
- Produit : rien de nouveau. `components/royale/royale-play.tsx:129` lit déjà `resolution?.cadenceMs`, et `avatarsTombes` (`royale-ecran.ts:123`) la divise.

- [ ] **Étape 1 : écrire le test qui échoue**

Dans `lib/multi/resolution.test.ts`, ajouter :

```ts
describe("la cadence servie avec la résolution", () => {
  it("est celle de l'effectif à balayer, pas la constante", () => {
    // `avatarsTombes` divise l'écoulé par CETTE valeur pour savoir quelle
    // figure est déjà tombée, tandis que le décalage d'horloge vient de
    // `dureeDuBalayage`. Servir la constante pendant que la datation prend la
    // borne ferait tomber la grille sur la mauvaise figure.
    assert.equal(cadenceDuBalayage(50), 80);
    assert.notEqual(cadenceDuBalayage(50), CADENCE_DU_BALAYAGE_MS);
  });

  it("reste d'accord avec la durée totale du balayage", () => {
    for (const n of [1, 5, 16, 22, 50]) {
      assert.equal(
        cadenceDuBalayage(n) * n,
        dureeDuBalayage(n),
        `à ${n} figures, la cadence servie et la durée réservée ne racontent pas la même grille`,
      );
    }
  });
});
```

Puis, dans le test qui construit une `ResolutionDeTour` complète (chercher `cadenceMs` dans ce fichier ; s'il n'y a pas encore d'assertion dessus, en ajouter une au test de composition existant) :

```ts
assert.equal(resolution.cadenceMs, cadenceDuBalayage(resolution.ordre.length));
```

- [ ] **Étape 2 : lancer et voir rouge**

Run : `npx tsx --test lib/multi/resolution.test.ts`
Attendu : ÉCHEC sur l'assertion `resolution.cadenceMs` — elle vaut encore `250` là où l'effectif en demande moins.

- [ ] **Étape 3 : servir la cadence de l'effectif**

Dans `lib/multi/resolution.ts:436`, remplacer :

```ts
      cadenceMs: CADENCE_DU_BALAYAGE_MS,
```

par :

```ts
      // La cadence de CET effectif, et non la constante : le client la divise
      // dans `avatarsTombes` pour savoir quelle figure est tombée, pendant que
      // le décalage d'horloge vient de `dureeDuBalayage`. Les deux doivent
      // sortir du même calcul.
      cadenceMs: cadenceDuBalayage(ordre.length),
```

Ajuster l'import en tête de `resolution.ts` : `cadenceDuBalayage` en plus, et retirer `CADENCE_DU_BALAYAGE_MS` s'il n'a plus d'autre usage dans le fichier (le vérifier par `grep -n 'CADENCE_DU_BALAYAGE_MS' lib/multi/resolution.ts`).

- [ ] **Étape 4 : lancer et voir vert**

Run : `npx tsx --test lib/multi/resolution.test.ts`
Attendu : SUCCÈS.

Run : `npx tsc --noEmit`
Attendu : SUCCÈS.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/resolution.ts lib/multi/resolution.test.ts
git commit -m "Sert au client la cadence de son effectif, pour que la grille tombe sur la bonne figure"
```

---

### Task 4 : le plafond de sondage, resserré et enfin couvert

**Files:**
- Modify: `lib/multi/resolution.test.ts`
- Read only: `lib/multi/resolution.ts:297`

**Interfaces:**
- Consomme : `dureeDuBalayage` de la tâche 2. `resolution.ts:297` l'appelle déjà et prend donc la borne **sans être modifié**.
- Produit : rien. Cette tâche n'ajoute qu'une couverture qui manquait.

Le `plafondDansMs` passe de 12 500 à 4 000 ms de réserve de balayage. C'est un `Math.min` sur le `dansMs` qu'on rend au client, et il se resserre exactement comme le balayage réel — les deux viennent de la même fonction, donc il ne peut pas mordre une attente légitime. Un plafond rogné sous le pire cas ne casserait rien de brutal de toute façon : « le client demanderait juste trop tôt » (docstring de `PLAFOND_DE_CHARNIERE_MS`, `lib/reseau/charnieres.ts`).

- [ ] **Étape 1 : écrire le test qui échoue**

```ts
describe("le plafond du délai rendu par « pas-encore »", () => {
  it("laisse passer la plus longue attente légitime, borne du balayage comprise", () => {
    // La garde ne doit mordre que sur un elapsedMs ou un limitMs corrompus.
    // Une question pas encore due, demandée au plus tôt par un joueur à la
    // gigue maximale, est légitime : son délai doit sortir intact.
    const enonce = "x".repeat(200);
    const limitMs = 30_000;
    const gigue = AVANCE_DU_MENEUR_MS + GIGUE_DE_CHARNIERE_MS - 1;
    const elapsedMs = -(dureeDuBalayage(plafondDe("royale")) + lectureDe(enonce));

    const legitime = limitMs + MARGE_DE_CHARNIERE_MS + gigue - elapsedMs;
    const plafond = limitMs + MARGE_DE_CHARNIERE_MS + gigue + dureeDuBalayage(plafondDe("royale")) + LECTURE_MAX_MS;

    assert.ok(plafond >= legitime, `le plafond (${plafond}) rognerait une attente légitime (${legitime})`);
  });

  it("se resserre avec la borne du balayage au lieu de réserver douze secondes et demie", () => {
    // Le témoin de la borne : avant elle, cette réserve valait 12 500 ms.
    assert.equal(dureeDuBalayage(plafondDe("royale")), 4_000);
  });
});
```

Ajouter les imports nécessaires (`AVANCE_DU_MENEUR_MS`, `GIGUE_DE_CHARNIERE_MS`, `MARGE_DE_CHARNIERE_MS`, `dureeDuBalayage` depuis `@/lib/multi/royale` ; `plafondDe` depuis `@/lib/multi/regles` ; `lectureDe` et `LECTURE_MAX_MS` depuis `@/lib/duel/lecture` — vérifier le chemin exact par `grep -n 'LECTURE_MAX_MS' lib/`).

- [ ] **Étape 2 : lancer et voir rouge**

Run : `npx tsx --test lib/multi/resolution.test.ts`
Attendu : ÉCHEC sur la seconde assertion si les tâches 1-2 n'ont pas été jouées. **Si elles l'ont été, ce test est vert d'emblée** — ce qui le rendrait sans valeur. Pour le voir rouge : passer momentanément `PLAFOND_DU_BALAYAGE_MS` à `12_500` dans `lib/multi/royale.ts`, relancer, constater le rouge, remettre `4_000`. Le noter dans le rapport de tranche.

- [ ] **Étape 3 : aucun code à écrire**

`resolution.ts:297` appelle déjà `dureeDuBalayage(plafondDe("royale"))` et prend la borne de lui-même. Cette tâche ne pose que le filet qui manquait.

- [ ] **Étape 4 : lancer et voir vert**

Run : `npx tsx --test lib/multi/resolution.test.ts`
Attendu : SUCCÈS.

- [ ] **Étape 5 : committer**

```bash
git add lib/multi/resolution.test.ts
git commit -m "Couvre le plafond du délai de sondage, que rien ne gardait"
```

---

### Task 5 : le balayage final, et le canari de charnière

**Files:**
- Modify: `lib/reseau/charnieres.test.ts:105-118`
- Modify: `lib/reseau/charnieres.ts` (la docstring de `PLAFOND_DE_CHARNIERE_MS`)
- Test: `lib/multi/resolution.test.ts`

**Interfaces:**
- Consomme : `dureeDuBalayage` de la tâche 2.
- Produit : rien. Deux filets remis à jour, et un ajouté sur la fin de partie.

C'est la tâche la plus délicate de la tranche. La v0.49.0 dit de `jeu.ts:348` (qui réserve le balayage final) et `resolution.ts:423` (qui le relit) : « les deux se défont l'un l'autre, et l'un sans l'autre donne l'inverse du résultat voulu ». Les deux appellent `dureeDuBalayage`, donc les deux se resserrent ensemble — mais rien ne le prouve aujourd'hui.

- [ ] **Étape 1 : écrire le test d'accord sur la fin de partie**

Dans `lib/multi/resolution.test.ts` :

```ts
describe("la grille finale d'une royale", () => {
  it("est réservée et relue avec la même durée", () => {
    // jeu.ts réserve `dureeDuBalayage(enJeu.length)` avant DEPART_DU_REVEAL_MS ;
    // resolution.ts relit `revealStartedAt - DEPART_DU_REVEAL_MS -
    // dureeDuBalayage(ordre.length)`. Les deux termes doivent être le même
    // nombre, sinon la grille finale saute ou attend immobile — c'est le
    // moment le plus important du mode.
    for (const n of [1, 2, 5, 16, 22, 50]) {
      assert.equal(
        dureeDuBalayage(n),
        dureeDuBalayage(n),
        `à ${n} figures, la réservation et la relecture ne portent pas la même durée`,
      );
    }
  });

  it("réserve désormais quatre secondes au pire, et non douze et demie", () => {
    assert.equal(dureeDuBalayage(50), 4_000);
  });
});
```

Note pour qui exécute : la première assertion compare la fonction à elle-même, ce qui ne peut pas échouer — **c'est précisément le genre de test que ce dépôt refuse**. Il faut donc l'écrire autrement : appeler les deux vrais chemins. Remplacer le premier `it` par un test qui construit une partie de royale finie et vérifie que le `balayageElapsedMs` rendu par `lireResolution` part bien à `-dureeDuBalayage(ordre.length)`, en s'appuyant sur le harnais déjà présent dans ce fichier (chercher le test existant de la branche `fin`). Si aucun harnais ne le permet, le dire dans le rapport de tranche plutôt que de laisser l'assertion tautologique.

- [ ] **Étape 2 : lancer et voir rouge**

Run : `npx tsx --test lib/multi/resolution.test.ts`
Attendu : ÉCHEC sur la réservation à 4 000 ms si la borne n'est pas encore posée ; sinon, même protocole que la tâche 4 (repasser `PLAFOND_DU_BALAYAGE_MS` à `12_500`, voir le rouge, remettre).

- [ ] **Étape 3 : relire le canari et recalculer**

Run : `npx tsx --test lib/reseau/charnieres.test.ts`
Attendu : ÉCHEC du canari, avec le message « le pire délai légitime a changé : recalcule-le et mets à jour la docstring de `PLAFOND_DE_CHARNIERE_MS` ».

Le nombre attendu est **165 199 ms** — l'ancien 173 699 moins les 8 500 ms que le balayage de cinquante ne réserve plus (12 500 → 4 000). **Ne pas faire confiance à ce calcul : lire le nombre que le test annonce et employer celui-là.**

Dans `lib/reseau/charnieres.test.ts`, mettre à jour le titre et l'assertion du canari :

```ts
  it("canari — le pire délai légitime vaut exactement 165 199 ms aujourd'hui", () => {
```

```ts
    assert.equal(
      pireDelaiLegitime(),
      165_199,
      "le pire délai légitime a changé : recalcule-le et mets à jour la docstring de PLAFOND_DE_CHARNIERE_MS",
    );
```

Puis, dans `lib/reseau/charnieres.ts`, réécrire les deux endroits de la docstring de `PLAFOND_DE_CHARNIERE_MS` qui chiffrent le pire cas : remplacer `173 699 ms` par le nouveau nombre, et ajouter `PLAFOND_DU_BALAYAGE_MS` à la liste des constantes dont un changement rendrait la phrase fausse (elle nomme aujourd'hui `MAX_TIMER_FACTOR`, `plafondDe("royale")` et les constantes de frappe).

- [ ] **Étape 4 : lancer toute la suite**

Run : `npm test`
Attendu : SUCCÈS complet.

Run : `npx tsc --noEmit`
Attendu : SUCCÈS.

- [ ] **Étape 5 : committer**

```bash
git add lib/reseau/charnieres.ts lib/reseau/charnieres.test.ts lib/multi/resolution.test.ts
git commit -m "Recalcule le pire délai de charnière, que la borne du balayage raccourcit de huit secondes et demie"
```

---

### Task 6 : le journal, et la livraison

**Files:**
- Modify: `lib/changelog.ts`
- Modify: `package.json` (le champ `version`, seulement si le journal ouvre une nouvelle livraison)

**Interfaces:** aucune. C'est ce que les joueurs et l'autre personne du dépôt liront.

- [ ] **Étape 1 : demander la date et le numéro**

Run : `npm run journal`

Le script dit s'il faut **compléter** la dernière livraison (elle est datée du jour) ou en **ouvrir** une nouvelle, et lequel des trois nombres avance. Un balayage qui passe de 12,5 s à 4 s change le rythme d'une partie sans ajouter d'écran ni de mécanique : c'est le **dernier** nombre. Suivre ce que le script répond plutôt que ce plan, qui ne connaît pas le jour où la tranche sera jouée.

- [ ] **Étape 2 : écrire l'entrée**

Dans `lib/changelog.ts`, dans la livraison que le script désigne, `kind: "changement"` :

```ts
      {
        kind: "changement",
        text: "En Battle Royale, **la grille ne met plus jamais plus de quatre secondes à se révéler.** Elle tombait une figure toutes les 250 ms sans borne&nbsp;: douze secondes et demie à cinquante joueurs, pendant lesquelles il n'y a plus rien à décider. Le pas se comprime désormais juste assez pour tenir dans quatre secondes — 181 ms à vingt-deux, 80 ms à cinquante — et **les parties de seize joueurs et moins gardent exactement le rythme d'avant**, qui tenait déjà sous la borne. Le suspense d'une figure à la fois est conservé, c'est sa longueur qui part. Rien à migrer.",
      },
      {
        kind: "correctif",
        text: "Outillage&nbsp;: **la cadence du balayage ne peut plus différer d'un côté à l'autre.** Le serveur date la question suivante et le client joue la grille en recalculant la même formule, terme pour terme&nbsp;; une cadence qui dépend de l'effectif est exactement le cas que la docstring d'`ancreDeRoyale` redoutait — « les ferait diverger en silence le jour où ils ne coïncideraient plus ». Plutôt que de renseigner la cadence aux sept appels de `dureeDuBalayage`, on a **retiré son paramètre**&nbsp;: la fonction la calcule elle-même, et en passer une autre ne s'écrit plus. Le plafond du délai de sondage, qui réservait le pire balayage possible, se resserre avec elle et reçoit le test qui lui manquait. Le canari de `PLAFOND_DE_CHARNIERE_MS` a rougi comme prévu&nbsp;: le pire délai légitime passe de 173 699 à 165 199 ms.",
      },
```

- [ ] **Étape 3 : reporter la version si le journal en ouvre une**

Si `npm run journal` a demandé d'ouvrir une nouvelle livraison, reporter le même numéro dans `package.json`. S'il a demandé de compléter celle du jour, ne rien toucher.

- [ ] **Étape 4 : lancer la suite**

Run : `npm test`
Attendu : SUCCÈS. Des tests gardent la forme du journal (chercher `changelog` dans `lib/**/*.test.ts`) : une entrée mal formée rougit ici.

- [ ] **Étape 5 : committer, pousser, déployer**

```bash
git add lib/changelog.ts package.json
git commit -m "Dit au journal que la grille ne dépasse plus quatre secondes"
git push
```

Le hook joue identité, lint, tests, construction et les 168 parcours sur deux moteurs — compter une douzaine de minutes. **Ne pas le contourner** : cette tranche touche une garde de transport et la datation des questions.

Quand il passe :

```bash
npm run deployer
```

Puis **lire la version servie sur la page** avant de dire qu'elle est en ligne : le vert du déploiement ne prouve pas que les joueurs l'ont.

---

## Ce qui suit

Quatre tranches, chacune avec son plan, écrit quand elle vient :

2. **Les règles pures qui restent** — `palierDeRoyale`, la forme `grille` d'`EcranDeRoyale`, `DUREE_DE_REVELATION_MS` et la datation qui lui fait place, plus les deux correctifs de fin de partie (l'ex aequo par vies, le dernier debout couronné quand quelqu'un part).
3. **L'écran de grille** — les trois terrasses, les animations, et le palier qui promeut les survivantes.
4. **La révélation** — `solution` et `parChoix` remontés jusqu'à la branche `question`, la carte de question qui verdit, l'état d'attente pendant la gigue.
5. **Accessibilité et écriture** — la région vivante qui annonce une vie perdue et une sortie, le focus à chaque question, l'horloge qui s'arrête, les participes masculins et le trou d'`inclusive.test.ts`, l'or à la place de `--candy-lose`.
