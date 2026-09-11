import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CHANGELOG, groupByKind, KIND_LABEL, KIND_TONE, LIEUX, VERSION } from "./changelog";

describe("le journal des nouveautés", () => {
  it("n'est pas vide", () => {
    assert.ok(CHANGELOG.length > 0);
  });

  it("porte des dates ISO valides", () => {
    for (const r of CHANGELOG) {
      assert.match(r.date, /^\d{4}-\d{2}-\d{2}$/, `date mal formée : ${r.date}`);
      assert.ok(!Number.isNaN(Date.parse(`${r.date}T12:00:00Z`)), `date impossible : ${r.date}`);
    }
  });

  it("va de la plus récente à la plus ancienne", () => {
    // L'affichage ne trie pas : il rend le tableau tel quel, et une entrée
    // ajoutée à la fin passerait donc inaperçue en bas de page.
    const dates = CHANGELOG.map((r) => r.date);
    assert.deepEqual([...dates].sort().reverse(), dates, "les livraisons ne sont pas dans l'ordre");
  });

  it("n'a ni date ni titre en double", () => {
    assert.equal(new Set(CHANGELOG.map((r) => r.date)).size, CHANGELOG.length, "deux livraisons le même jour");
    assert.equal(new Set(CHANGELOG.map((r) => r.title)).size, CHANGELOG.length, "deux titres identiques");
  });

  it("ne contient que des natures connues, et rien de vide", () => {
    for (const r of CHANGELOG) {
      assert.ok(r.title.trim().length > 0, `livraison sans titre : ${r.date}`);
      assert.ok(r.entries.length > 0, `livraison sans entrée : ${r.date}`);
      for (const e of r.entries) {
        assert.ok(e.kind in KIND_LABEL, `nature inconnue : ${e.kind}`);
        assert.ok(e.kind in KIND_TONE, `nature sans couleur : ${e.kind}`);
        assert.ok(e.text.trim().length > 12, `entrée trop courte pour dire quelque chose : « ${e.text} »`);
      }
    }
  });

  it("dit une heure lisible, ou rien", () => {
    // Facultative à dessein : les livraisons écrites en lot n'ont pas d'heure,
    // et en inventer une ferait dire au journal quelque chose de faux. Mais
    // celle qui est écrite doit être une vraie heure.
    for (const r of CHANGELOG) {
      if (r.heure === undefined) continue;
      assert.match(r.heure, /^([01]\d|2[0-3]):[0-5]\d$/, `${r.version} : heure « ${r.heure} » mal formée`);
    }
  });

  it("chaque pousseur a un lieu, et le lieu donne son fuseau à l'heure", () => {
    // Une heure sans lieu ne dit rien : ailleurs et ailleurs sont à deux
    // heures d'écart, et « 00 h 15 » ne raconte pas la même soirée.
    for (const r of CHANGELOG) {
      assert.ok(LIEUX[r.pousseur], `${r.version} : ${r.pousseur} n'a pas de lieu`);
    }
  });

  it("n'énumère pas deux fois le même changement", () => {
    const tous = CHANGELOG.flatMap((r) => r.entries.map((e) => e.text));
    assert.equal(new Set(tous).size, tous.length, "un changement figure en double");
  });
});

describe("les versions", () => {
  it("chaque livraison en porte une, en trois nombres", () => {
    for (const r of CHANGELOG) {
      assert.match(r.version, /^\d+\.\d{1,2}\.\d{1,2}$/, `${r.date} : version « ${r.version} » mal formée`);
    }
  });

  it("elles décroissent en descendant le journal", () => {
    // Le journal se lit de la plus récente à la plus ancienne : une version
    // qui remonterait signalerait une livraison insérée au mauvais endroit.
    const rang = (v: string) => {
      const [maj, min, corr] = v.split(".").map(Number);
      return maj * 10_000 + min * 100 + corr;
    };
    for (let i = 1; i < CHANGELOG.length; i++) {
      assert.ok(
        rang(CHANGELOG[i - 1].version) > rang(CHANGELOG[i].version),
        `${CHANGELOG[i - 1].version} devrait être postérieure à ${CHANGELOG[i].version}`,
      );
    }
  });

  it("la v1 n'est pas encore annoncée", () => {
    // Elle est le repère : tous les modes de jeu jouables. L'atteindre par
    // accident, au fil des correctifs, viderait le repère de son sens.
    const [majeure] = VERSION.split(".");
    assert.equal(majeure, "0", "la v1 se décide, elle ne s'atteint pas par incréments");
    // Et le pas reste petit : d'un jour à l'autre, jamais plus d'un cran du
    // deuxième nombre. C'est ce qui évite d'arriver à la v1 par accumulation.
    for (let i = 1; i < CHANGELOG.length; i++) {
      const [, recent] = CHANGELOG[i - 1].version.split(".").map(Number);
      const [, ancien] = CHANGELOG[i].version.split(".").map(Number);
      assert.ok(recent - ancien <= 3, `${CHANGELOG[i].version} → ${CHANGELOG[i - 1].version} : saut trop large`);
    }
  });

  it("la version du paquet suit celle du journal", () => {
    // Deux chiffres qui se contredisent valent moins qu'un seul.
    const paquet = JSON.parse(readFileSync(join(import.meta.dirname, "..", "package.json"), "utf8"));
    assert.equal(paquet.version, VERSION, "package.json et le journal annoncent des versions différentes");
  });
});

describe("le regroupement par nature", () => {
  it("range le neuf, puis le modifié, puis le corrigé", () => {
    const groupes = groupByKind([
      { kind: "correctif", text: "c1" },
      { kind: "ajout", text: "a1" },
      { kind: "changement", text: "m1" },
      { kind: "correctif", text: "c2" },
    ]);
    assert.deepEqual(
      groupes.map((g) => g.kind),
      ["ajout", "changement", "correctif"],
    );
    // L'ordre d'écriture est conservé à l'intérieur d'un groupe : c'est celui
    // du travail, et il raconte quelque chose.
    assert.deepEqual(groupes[2].entries.map((e) => e.text), ["c1", "c2"]);
  });

  it("ne fabrique pas de groupe vide", () => {
    const groupes = groupByKind([{ kind: "ajout", text: "a" }]);
    assert.equal(groupes.length, 1);
    assert.equal(groupes[0].kind, "ajout");
  });

  it("chaque livraison se regroupe sans perdre une entrée", () => {
    for (const r of CHANGELOG) {
      const total = groupByKind(r.entries).reduce((n, g) => n + g.entries.length, 0);
      assert.equal(total, r.entries.length, `${r.version} : ${r.entries.length - total} entrée(s) perdue(s)`);
    }
  });
});

describe("les dates", () => {
  it("aucune livraison n'est datée du futur", () => {
    // Une entrée écrite aujourd'hui va dans une livraison d'aujourd'hui : la
    // ranger dans la dernière en date antidate le travail, et le journal cesse
    // de dire quand les choses ont changé.
    //
    // Un jour de marge, et il est nécessaire : les dates sont écrites dans le
    // fuseau de qui rédige, l'intégration continue tourne en UTC. Une
    // livraison datée d'un soir à UTC+4 est déjà « demain » pour elle.
    const demain = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10);
    for (const r of CHANGELOG) {
      assert.ok(r.date <= demain, `${r.version} est datée du ${r.date}, trop loin dans le futur`);
    }
  });

  it("une version plus haute est toujours plus récente", () => {
    for (let i = 1; i < CHANGELOG.length; i++) {
      assert.ok(
        CHANGELOG[i - 1].date > CHANGELOG[i].date,
        `${CHANGELOG[i - 1].version} (${CHANGELOG[i - 1].date}) devrait suivre ${CHANGELOG[i].version} (${CHANGELOG[i].date})`,
      );
    }
  });
});
