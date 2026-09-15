import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CHAMPS_DU_BLOC, tempsDuBloc } from "@/lib/reveal/reglages-du-bloc";
import { BLOCS_REGLABLES, NOMS_DANIMATION, REGLAGE_DEFAUT } from "@/lib/reveal/reglage";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { CleDeTemps } from "@/lib/duel/reveal-script";

/**
 * Ce que le panneau d'un bloc va proposer.
 *
 * La correspondance est écrite à la main — c'est une décision, pas un calcul —
 * donc elle dérive : on ajoute une teinte à l'apparence et personne ne pense à
 * la rattacher au bloc qu'elle peint. Le symptôme est muet : un réglage
 * simplement absent du panneau, qu'on cherche sans le trouver.
 */
describe("les réglages d'un bloc", () => {
  it("couvrent tous les blocs de la scène", () => {
    assert.deepEqual(Object.keys(CHAMPS_DU_BLOC).sort(), [...BLOCS_REGLABLES].sort());
  });

  it("ne nomment que des réglages qui existent", () => {
    for (const [bloc, champs] of Object.entries(CHAMPS_DU_BLOC)) {
      for (const cle of [...champs.tailles, ...champs.couleurs]) {
        assert.ok(cle in REGLAGE_DEFAUT.apparence, `${bloc} : apparence.${cle} n'existe pas`);
      }
      for (const cle of champs.stickers) {
        assert.ok(cle in REGLAGE_DEFAUT.stickers, `${bloc} : stickers.${cle} n'existe pas`);
      }
      for (const cle of champs.rythmes) {
        assert.ok(cle in REGLAGE_DEFAUT.rythmes, `${bloc} : rythmes.${cle} n'existe pas`);
      }
      for (const nom of champs.animations) {
        assert.ok(NOMS_DANIMATION.includes(nom), `${bloc} : l'animation « ${nom} » n'existe pas`);
      }
    }
  });

  it("séparent les tailles des couleurs", () => {
    // Les deux se règlent autrement — un curseur, un champ libre — et une
    // teinte glissée dans les tailles donnerait un curseur sur du texte.
    for (const [bloc, champs] of Object.entries(CHAMPS_DU_BLOC)) {
      for (const cle of champs.tailles) {
        assert.equal(typeof REGLAGE_DEFAUT.apparence[cle], "number", `${bloc} : ${cle} n'est pas un nombre`);
      }
      for (const cle of champs.couleurs) {
        assert.equal(typeof REGLAGE_DEFAUT.apparence[cle], "string", `${bloc} : ${cle} n'est pas une couleur`);
      }
    }
  });

  it("donnent une phrase et un nom à chaque bloc", () => {
    for (const [bloc, champs] of Object.entries(CHAMPS_DU_BLOC)) {
      assert.ok(champs.nom.trim().length > 0, `${bloc} sans nom`);
      assert.ok(champs.quoi.trim().length > 8, `${bloc} sans description`);
    }
  });
});

describe("les animations d'un bloc", () => {
  /**
   * Chaque animation listée est-elle employée là où le bloc se dessine ?
   *
   * Trois erreurs s'étaient glissées dans la correspondance avant ce test :
   * « la foulée » rangée sous le tableau alors qu'elle appartient à la course
   * des temps, « la chute » sous les stickers, « le claquement » sous les
   * colonnes. Aucune ne se voyait : le curseur s'affichait, se tournait, et
   * ne bougeait rien — la pire chose qu'un banc puisse faire.
   *
   * La vérification est PLUS GROSSIÈRE pour les blocs rendus dans
   * duel-reveal.tsx — l'énoncé et la courbe — puisque ce fichier dessine tout
   * le projecteur : elle y prouve seulement que la classe existe dans le
   * voisinage. Pour les quatre autres, qui ont leur propre composant, elle
   * est exacte.
   */
  const RACINE = join(import.meta.dirname, "..", "..");

  it("sont employées par le composant qui dessine le bloc", () => {
    for (const [bloc, champs] of Object.entries(CHAMPS_DU_BLOC)) {
      const sources = champs.sources.map((f) => readFileSync(join(RACINE, f), "utf8")).join("\n");
      for (const nom of champs.animations) {
        assert.ok(
          sources.includes(`duel-${nom}`),
          `${bloc} annonce « ${nom} », que ${champs.sources.join(" ni ")} n'emploie pas`,
        );
      }
    }
  });

  it("nomme des fichiers qui existent", () => {
    for (const [bloc, champs] of Object.entries(CHAMPS_DU_BLOC)) {
      assert.ok(champs.sources.length > 0, `${bloc} ne dit pas où il se dessine`);
      for (const f of champs.sources) {
        assert.doesNotThrow(() => readFileSync(join(RACINE, f), "utf8"), `${bloc} : ${f} est introuvable`);
      }
    }
  });
});

describe("les rythmes internes", () => {
  it("sont tous rattachés à un bloc, et à un seul", () => {
    // Un rythme sans bloc est un réglage qu'aucun clic n'atteint ; un rythme
    // sur deux blocs se règle deux fois et diverge dans la tête de qui règle.
    const vus = Object.values(CHAMPS_DU_BLOC).flatMap((c) => [...c.rythmes]);
    assert.deepEqual([...vus].sort(), Object.keys(REGLAGE_DEFAUT.rythmes).sort());
    assert.equal(new Set(vus).size, vus.length, "un rythme est rattaché à deux blocs");
  });
});

describe("les temps d'un bloc", () => {
  const cles = (...c: CleDeTemps[]) => c;

  it("ne retiennent du scénario que ce qui touche le bloc", () => {
    const scenario = cles("question", "revelation", "points", "frise");
    assert.deepEqual(tempsDuBloc("enonce", scenario), ["question"]);
    assert.deepEqual(tempsDuBloc("colonnes", scenario), ["revelation"]);
    // Le décompte porte le temps, le tableau le suit.
    assert.deepEqual(tempsDuBloc("decompte", scenario), ["points"]);
    assert.deepEqual(tempsDuBloc("tableau", scenario), []);
    // La frise n'a pas de bloc sur cette scène : elle ne suit personne.
    assert.deepEqual(tempsDuBloc("stickers", scenario), []);
    // La frise et la courbe ont désormais leur bloc, elles aussi.
    assert.deepEqual(tempsDuBloc("frise", scenario), ["frise"]);
  });

  it("suivent le scénario affiché, et non une liste générique", () => {
    // « Le pari perdu » a son propre décompte : c'est celui-là qu'il faut
    // proposer, sinon on tourne un curseur sans que rien ne bouge.
    const pariPerdu = cles("question", "pariPerdu.miseDuHardi", "pariPerdu.verdict", "pariPerdu.points");
    assert.deepEqual(tempsDuBloc("decompte", pariPerdu), ["pariPerdu.points"]);
    assert.deepEqual(tempsDuBloc("colonnes", pariPerdu), ["pariPerdu.miseDuHardi", "pariPerdu.verdict"]);
  });

  it("ne rendent jamais deux fois le même temps", () => {
    const repete = cles("revelation", "revelation", "revelation");
    assert.deepEqual(tempsDuBloc("colonnes", repete), ["revelation"]);
  });
});
